// Worker-only scratch space for grouped photos. No page storage, sync, network
// or normal batch checkpoint ever receives these records.
const batchPreviewStore = (() => {
  const lifetime = 24 * 60 * 60 * 1000;
  const alarm = "autolister-expire-batch-previews";
  const sessionKey = "autolisterBatchPreviewSession";
  const checkoutKey = "autolisterGuestCheckout";
  const jpeg = "data:image/jpeg;base64,";
  const fail = error => ({ ok: false, error });

  function valid(groups) {
    if (!Array.isArray(groups) || !groups.length || groups.length > 20) return false;
    let count = 0, size = 0;
    for (const group of groups) {
      if (!Array.isArray(group) || !group.length || (count += group.length) > 20) return false;
      for (const photo of group) {
        if (typeof photo?.name !== "string" || !photo.name.trim() || photo.name.length > 255 ||
            typeof photo.dataUrl !== "string" || photo.dataUrl.length > 2000000 ||
            (size += photo.dataUrl.length) > 30000000 || !photo.dataUrl.startsWith(jpeg) ||
            !firstDraftPhoto(photo.dataUrl.slice(jpeg.length))) return false;
      }
    }
    return true;
  }

  function update(message, ownerId, record, now, put, remove, reserved = false) {
    if (record && record.expires <= now) {
      remove();
      record = null;
    }
    const empty = { ok: true, ownerId, revision: null, groups: null };
    const load = message.type === "BATCH_PREVIEW_LOAD";
    if (reserved && !record?.ownerId)
      return load ? empty : fail("checkout_pending");
    if (record?.ownerId && record.ownerId !== ownerId)
      return load ? empty : fail("account_changed");
    if (message.ownerId !== undefined && message.ownerId !== ownerId)
      return fail("account_changed");
    if (message.revision !== undefined && message.revision !== (record?.revision ?? null))
      return fail("preview_changed");
    if (load) {
      if (!record) return empty;
      if (!record.ownerId && ownerId) put({ ...record, ownerId });
      return { ok: true, ownerId, revision: record.revision, groups: record.groups, firstCompleted: record.firstCompleted === true };
    }
    const save = message.type === "BATCH_PREVIEW_SAVE";
    if (save && message.ownerId !== ownerId) return fail("account_changed");
    if (message.type === "BATCH_PREVIEW_CLEAR") {
      remove();
      return { ok: true };
    }
    if (!save && (!record || message.type !== "BATCH_PREVIEW_ADVANCE")) return fail("preview_changed");
    const groups = save
      ? message.groups.map(group => group.map(({ name, dataUrl }) => ({ name, dataUrl })))
      : record.groups.slice(1);
    const revision = groups.length ? crypto.randomUUID() : null;
    if (groups.length) put({ ownerId, revision, groups, firstCompleted: !save, expires: save ? now + lifetime : record.expires });
    else remove();
    return { ok: true, ownerId, revision, remaining: groups.length };
  }

  let connection;
  async function transaction(action) {
    const db = await (connection ||= new Promise((resolve, reject) => {
      const open = indexedDB.open("AutoListerBatchPreview", 1);
      open.onupgradeneeded = () => {
        const store = open.result.createObjectStore("previews");
        store.createIndex("expires", "expires");
      };
      open.onsuccess = () => {
        open.result.onclose = () => { connection = null; };
        resolve(open.result);
      };
      open.onerror = () => { connection = null; reject(open.error); };
    }));
    return new Promise((resolve, reject) => {
      const tx = db.transaction("previews", "readwrite");
      let result;
      tx.oncomplete = () => resolve(result);
      tx.onabort = () => reject(tx.error);
      action(tx.objectStore("previews"), value => { result = value; });
    });
  }

  // Serialize sign-in events with tab requests, including when a second
  // account is selected before the first account's transaction finishes.
  let tail = Promise.resolve(), accountRevision = 0;
  function run(action) {
    const next = tail.then(action);
    tail = next.catch(() => {});
    return next;
  }
  const session = async () => (await chrome.storage.session.get(sessionKey))[sessionKey];
  const checkout = async () => (await chrome.storage.session.get(checkoutKey))[checkoutKey];
  const reserved = (record, tabId, origin) => Boolean(record?.tabId === tabId &&
    record.origin === origin && (record.sessionId || record.starting));
  const owner = async () => {
    const auth = await getStoredSession();
    if (auth?.access_token && !auth.user?.id) throw Error("account_changed");
    return auth?.access_token ? auth.user.id : null;
  };
  function handle(message, tabId, origin) {
    const revision = accountRevision;
    return run(async () => {
      if (revision !== accountRevision) return fail("account_changed");
      const save = message.type === "BATCH_PREVIEW_SAVE";
      if (save && !valid(message.groups)) return fail("invalid_preview");
      const ownerId = await owner();
      let scope = await session();
      if (!scope) {
        if (!save) return update(message, ownerId, null, Date.now(), null, () => {});
        // Chrome may reuse numerical tab IDs after a browser restart.
        scope = crypto.randomUUID();
        await chrome.storage.session.set({ [sessionKey]: scope });
      }
      if (save && !await chrome.alarms.get(alarm))
        await chrome.alarms.create(alarm, { periodInMinutes: 15 });
      const key = [scope, tabId, origin];
      const held = reserved(await checkout(), tabId, origin);
      const result = await transaction((store, reply) => {
        const read = store.get(key);
        read.onsuccess = () => {
          // A delayed LOAD must not claim a guest record for account B
          // ahead of a queued first-login event for account A.
          if (revision !== accountRevision) return reply(fail("account_changed"));
          reply(update(message, ownerId, read.result, Date.now(),
            value => store.put(value, key), () => store.delete(key), held));
        };
      });
      return ownerId === await owner() && revision === accountRevision ? result : fail("account_changed");
    });
  }

  function bind(ownerId) {
    return run(async () => {
      const scope = await session();
      if (!scope) return;
      const pending = await checkout();
      await transaction(store => {
        const read = store.openCursor(IDBKeyRange.bound([scope], [scope, []]));
        read.onsuccess = () => {
          const row = read.result;
          if (!row) return;
          if (row.value.expires <= Date.now()) row.delete();
          else if (!row.value.ownerId && !reserved(pending, row.key[1], row.key[2]))
            row.update({ ...row.value, ownerId });
          row.continue();
        };
      });
    });
  }
  // Use the same queue as account switches. A purchase can release only
  // the exact originating tab's photos after a verified claim.
  function reserveCheckout(record) {
    const revision = accountRevision;
    return run(async () => {
      const scope = await session();
      if (scope) {
        record.previewRevision = await transaction((store, reply) => {
          const read = store.get([scope, record.tabId, record.origin]);
          read.onsuccess = () => {
            const row = read.result;
            if (record.continuation === "batch" && row?.firstCompleted && !row.ownerId && row.expires > Date.now())
              record.remaining = row.groups.length;
            reply(row && !row.ownerId && row.expires > Date.now() ? row.revision : null);
          };
        });
      }
      if (await owner() || revision !== accountRevision) throw Error("account_changed");
      await chrome.storage.session.set({ [checkoutKey]: { ...record, starting: true } });
    });
  }
  function finishCheckout(record, ownerId, targetTabId = record.tabId) {
    return run(async () => {
      const pending = await checkout();
      if (!pending || pending.sessionId !== record.sessionId || pending.requestId !== record.requestId ||
          !reserved(pending, record.tabId, record.origin)) throw Error("checkout_changed");
      const scope = await session();
      if (scope && pending.previewRevision) {
        const key = [scope, record.tabId, record.origin];
        const destination = [scope, targetTabId, record.origin];
        const move = targetTabId !== record.tabId;
        const closed = move || (!ownerId && !await getTabIfPresent(record.tabId));
        const blocked = await transaction((store, reply) => {
          const read = store.get(key);
          read.onsuccess = () => {
            const row = read.result;
            if (!row || row.ownerId || row.revision !== pending.previewRevision) return;
            if (row.expires <= Date.now() || (!ownerId && closed)) return store.delete(key);
            if (!ownerId) return;
            if (!move) return store.put({ ...row, ownerId }, key);
            const other = store.get(destination);
            other.onsuccess = () => {
              // Never replace a separate draft somebody prepared in this tab.
              if (other.result?.expires > Date.now()) return reply(true);
              store.put({ ...row, ownerId }, destination);
              store.delete(key);
            };
          };
        });
        if (blocked) throw Error("preview_conflict");
      }
      await chrome.storage.session.remove(checkoutKey);
    });
  }
  if (typeof chrome !== "undefined") {
    chrome.storage.onChanged.addListener((changes, area) => {
      const auth = changes.supabaseSession;
      if (area !== "local" || !auth) return;
      const id = auth.newValue?.access_token && auth.newValue.user?.id;
      const prior = auth.oldValue?.access_token && auth.oldValue.user?.id;
      if (id === prior) return;
      accountRevision++;
      if (id) void bind(id);
    });
    chrome.tabs.onRemoved.addListener(tabId => void run(async () => {
      const scope = await session();
      if (!scope) return;
      const pending = await checkout();
      await transaction(store => {
        const range = IDBKeyRange.bound([scope, tabId], [scope, tabId, []]);
        if (pending?.tabId !== tabId || !pending.previewRevision) return store.delete(range);
        const read = store.openCursor(range);
        read.onsuccess = () => {
          const row = read.result;
          if (!row) return;
          if (!reserved(pending, tabId, row.key[2]) || row.value.revision !== pending.previewRevision ||
              row.value.expires <= Date.now()) row.delete();
          row.continue();
        };
      });
    }));
    chrome.alarms.onAlarm.addListener(event => {
      if (event.name !== alarm) return;
      void run(async () => {
        const left = await transaction((store, reply) => {
          const read = store.index("expires").openKeyCursor(IDBKeyRange.upperBound(Date.now()));
          read.onsuccess = () => {
            if (read.result) {
              store.delete(read.result.primaryKey);
              read.result.continue();
            } else {
              const count = store.count();
              count.onsuccess = () => reply(count.result);
            }
          };
        });
        if (!left) await chrome.alarms.clear(alarm);
      });
    });
    chrome.runtime.onStartup.addListener(() => void run(async () => {
      if (!await session()) await transaction(store => store.clear());
    }));
  }
  return { handle, valid, update, checkoutKey, reserveCheckout, finishCheckout };
})();
