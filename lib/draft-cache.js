// Private to the extension worker. Never put seller photos in page storage,
// telemetry, the batch checkpoint or the syncable preferences.
const draftCache = (() => {
  const expiry = "autolister-expire-drafts";
  let connection;
  function database() {
    return connection ||= new Promise((resolve, reject) => {
      const open = indexedDB.open("AutoListerLocalDraftCache", 1);
      open.onupgradeneeded = () => {
        const store = open.result.createObjectStore("items", { keyPath: "key" });
        store.createIndex("expires", "expires");
      };
      open.onsuccess = () => resolve(open.result);
      open.onerror = () => { connection = null; reject(open.error); };
    });
  }
  async function transaction(mode, action) {
    const db = await database();
    return new Promise((resolve, reject) => {
      const tx = db.transaction("items", mode);
      const request = action(tx.objectStore("items"));
      tx.oncomplete = () => resolve(request?.result);
      tx.onabort = () => reject(tx.error);
    });
  }
  function purge(range, index) {
    return transaction("readwrite", store => {
      const cursor = (index ? store.index(index) : store).openKeyCursor(range);
      cursor.onsuccess = () => {
        const row = cursor.result;
        if (row) { store.delete(row.primaryKey); row.continue(); }
      };
    });
  }
  chrome.alarms?.onAlarm?.addListener(alarm => {
    if (alarm.name === expiry) void purge(IDBKeyRange.upperBound(Date.now()), "expires").catch(() => {});
  });
  chrome.runtime.onStartup?.addListener(() => {
    void purge(IDBKeyRange.upperBound(Date.now()), "expires").catch(() => {});
  });
  async function read(key) {
    const draft = await transaction("readonly", store => store.get(key));
    return draft?.expires > Date.now() ? draft : null;
  }
  async function save(key, draft) {
    if (!await chrome.alarms.get(expiry)) await chrome.alarms.create(expiry, { periodInMinutes: 30 });
    await transaction("readwrite", store => store.put({ ...draft, key, expires: Date.now() + 6 * 3600000 }));
  }
  function discard(owner, origin, batchId) {
    const prefix = [owner, origin, batchId];
    return purge(IDBKeyRange.bound(prefix, [...prefix, []]));
  }
  return { read, save, discard };
})();
