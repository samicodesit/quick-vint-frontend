// Page world. No extension APIs. Observe only a tagged batch on a new listing.
(() => {
"use strict";
function uploadProof(files, origin) {
  const expected = [...files];
  const host = new URL(origin);
  if (!expected.length || new Set(expected).size !== expected.length ||
      host.protocol !== "https:" || !host.hostname.startsWith("www.vinted.")) {
    throw new Error("Ambiguous upload");
  }
  const core = origin.replace("https://www.", "https://core.");
  const receipts = new Map();
  const rejected = new Set();
  const latest = new Map();
  let invalidated = false;
  return {
    invalidate() { invalidated = true; receipts.clear(); latest.clear(); rejected.clear(); },
    count() { return invalidated ? 0 : receipts.size; },
    rejected() { return !invalidated && rejected.size > 0; },
    begin(method, target, parts) {
      const url = new URL(target, origin);
      if (invalidated || method !== "POST" || ![origin, core].includes(url.origin) ||
          url.pathname !== "/api/v2/photos") return;
      const [file] = parts;
      if (parts.length !== 1 || !expected.includes(file)) {
        invalidated = true;
        return;
      }
      const attempt = Symbol();
      latest.set(file, attempt);
      receipts.delete(file);
      rejected.delete(file);
      return (status, data) => {
        if (invalidated || latest.get(file) !== attempt) return;
        latest.delete(file);
        if (status === 403 || status === 413 || status === 415 || status === 422 ||
            (status === 200 && Number.isInteger(data?.code) && data.code !== 0)) rejected.add(file);
        if (status !== 200 || data?.code !== 0 ||
            !/^[1-9]\d*$/.test(String(data.id)) ||
            !(typeof data.id === "string" || Number.isSafeInteger(data.id))) return;
        try {
          const image = new URL(data.url);
          if (image.protocol !== "https:" || !/(^|\.)vinted\.(net|com)$/.test(image.hostname)) return;
          receipts.set(file, { id: String(data.id), image: image.origin + image.pathname });
        } catch { /* Missing or malformed photo URL. */ }
      };
    },
    images() {
      return this.accepted() ? expected.map(file => receipts.get(file).image) : null;
    },
    accepted() {
      const records = [...receipts.values()];
      return !invalidated && !latest.size && records.length === expected.length &&
        new Set(records.map(r => r.id)).size === expected.length &&
        new Set(records.map(r => r.image)).size === expected.length;
    },
  };
}

if (typeof window === "undefined") {
  module.exports = { uploadProof };
  return;
}
let stop;
window.addEventListener("autolister:watch-batch", event => {
  const input = event.target;
  const token = event.detail;
  if (location.pathname !== "/items/new" || !(input instanceof HTMLInputElement) ||
      !input.matches('input[type="file"][data-testid="add-photos-input"],input[type="file"][name="photos"]') ||
      !input.files?.length || input.files.length > 20 || typeof token !== "string" || token.length !== 36) return;
  stop?.();
  const files = Array.from(input.files);
  const proof = uploadProof(files, location.origin);
  const createObjectURL = URL.createObjectURL;
  const fetch = window.fetch;
  const prototype = XMLHttpRequest.prototype;
  const { open, send } = prototype;
  const requests = new WeakMap();
  const controller = new AbortController();
  const { signal } = controller;
  const timer = setTimeout(dispose, 120000);
  function dispose() {
    clearTimeout(timer);
    controller.abort();
    proof.invalidate();
    if (prototype.open === observeOpen) prototype.open = open;
    if (prototype.send === observeSend) prototype.send = send;
    if (URL.createObjectURL === observePreview) URL.createObjectURL = createObjectURL;
    if (window.fetch === observeFetch) window.fetch = fetch;
    stop = null;
  }
  // A page may revoke a blob URL immediately after the image loads. Tie it
  // to the very same File used in the multipart POST while it is created.
  function observePreview(file) {
    const src = createObjectURL.apply(this, arguments);
    if (!signal.aborted) {
      const index = files.indexOf(file);
      if (index >= 0) input.dispatchEvent(new CustomEvent("autolister:preview:" + token,
        { detail: JSON.stringify([index, src]) }));
    }
    return src;
  }
  function report() {
    if (!signal.aborted) input.dispatchEvent(new CustomEvent("autolister:receipts:" + token,
      { detail: JSON.stringify({ rejected: proof.rejected(), urls: proof.images(), count: proof.count() }) }));
  }
  function photoTarget(method, target) {
    if (signal.aborted || typeof method !== "string" || method.toUpperCase() !== "POST") return;
    try {
      const url = new URL(target, location.href);
      if (url.pathname === "/api/v2/photos" &&
          [location.origin, location.origin.replace("://www.", "://core.")].includes(url.origin)) return url;
    } catch { /* Leave all requests untouched. */ }
  }
  function begin(target, body) {
    if (signal.aborted || !target || !(body instanceof FormData)) return;
    const finish = proof.begin("POST", target.href, [...body.values()].filter(part => part instanceof File));
    report();
    return finish;
  }
  function observeFetch(resource, init) {
    let finish, target;
    try {
      if (init?.body instanceof FormData) {
        target = photoTarget(init.method || resource?.method, resource instanceof Request ? resource.url : resource);
        finish = begin(target, init.body);
      }
    } catch { proof.invalidate(); report(); }
    const result = fetch.apply(this, arguments);
    if (finish) result.then(async response => {
      if (signal.aborted) return;
      let data;
      try {
        const url = new URL(response.url);
        if (url.origin === target.origin && url.pathname === target.pathname && response.status === 200)
          data = await response.clone().json();
      } catch { /* An unreadable response is not a receipt. */ }
      finish(response.status, data);
      report();
    }).catch(() => { finish(0); report(); });
    return result;
  }
  function observeOpen(method, target) {
    const result = open.apply(this, arguments);
    requests.delete(this);
    const url = photoTarget(method, target);
    if (url) requests.set(this, url);
    return result;
  }
  function observeSend(body) {
    try {
      const target = requests.get(this);
      if (target) {
        const finish = begin(target, body);
        if (finish) this.addEventListener("loadend", () => {
          let data;
          try {
            const url = new URL(this.responseURL);
            if (url.origin === target.origin && url.pathname === target.pathname)
              data = this.responseType === "json" ? this.response : JSON.parse(this.responseText);
          } catch { /* Invalid, aborted or redirected upload. */ }
          finish(this.status, data);
          report();
        }, { once: true, signal });
      }
    } catch { proof.invalidate(); report(); }
    return send.apply(this, arguments);
  }
  stop = dispose;
  input.addEventListener("autolister:stop:" + token, dispose, { signal });
  window.addEventListener("pagehide", dispose, { signal });
  try {
    prototype.open = observeOpen;
    prototype.send = observeSend;
    try { URL.createObjectURL = observePreview; } catch { /* Optional fast path. */ }
    try { window.fetch = observeFetch; } catch { /* XHR remains available. */ }
    report();
  } catch { dispose(); }
}, true);
})();
