// Page world. No extension APIs. Observe only a tagged photo selection on a new listing.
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
  const api = origin.replace("https://www.", "https://api.");
  function route(url) {
    if (url.origin === api && url.pathname === "/images/public/api/v2/images") return "image";
    if ([origin, core].includes(url.origin) && url.pathname === "/api/v2/photos") return "photo";
  }
  const receipts = new Map();
  const rejected = new Map();
  const latest = new Map();
  const hashes = new WeakMap();
  const serials = new Map();
  let serial = 0, identifying = 0;
  let failure = "";
  let invalidated = false;
  // FormData.append(name, file, filename) creates a new File, even when
  // filename is unchanged. Only hash on an identity miss, in this item.
  function digest(file) {
    if (!hashes.has(file)) hashes.set(file, file.arrayBuffer()
      .then(bytes => crypto.subtle.digest("SHA-256", bytes))
      .then(bytes => new Uint8Array(bytes).join(",")));
    return hashes.get(file);
  }
  async function identify(file) {
    if (!(file instanceof Blob) || !file.size) return;
    const candidates = expected.filter(f => f.size === file.size);
    if (!candidates.length) return;
    const [actual, ...values] = await Promise.all([file, ...candidates].map(digest));
    const index = values.indexOf(actual);
    if (index >= 0 && values.lastIndexOf(actual) === index) return candidates[index];
  }
  return {
    route,
    identify,
    invalidate(reason = "host_observer_invalid") {
      invalidated = true; failure = reason;
      receipts.clear(); latest.clear(); rejected.clear();
    },
    stage() {
      if (invalidated) return failure;
      if (identifying) return "host_identifying_file";
      if ([...rejected.values()].includes(429)) return "host_rate_limited";
      if ([...rejected.values()].includes(403)) return "host_access_denied";
      if (latest.size) return "host_upload_pending";
      if (!serial) return "host_no_post_observed";
      return receipts.size === expected.length ? "host_duplicate_receipt" : "host_receipts_incomplete";
    },
    count() { return invalidated ? 0 : receipts.size; },
    rejected() { return !invalidated && !identifying && rejected.size > 0; },
    begin(method, target, parts, notify = () => {}) {
      const url = new URL(target, origin);
      const format = route(url);
      if (invalidated || method !== "POST" || !format) return;
      const deferred = parts instanceof Promise;
      if (!deferred && parts.length !== 1) {
        this.invalidate("host_multipart_unrecognized");
        return;
      }
      const order = ++serial;
      if (!deferred && expected.includes(parts[0])) return this.bind(parts[0], order, format);
      if (!deferred && !(parts[0] instanceof Blob)) {
        this.invalidate("host_file_unmatched");
        return;
      }
      // Do not delay the request. Either the response or the digest can
      // finish first. A superseded or disposed attempt cannot earn a receipt.
      identifying++;
      const ready = Promise.resolve(parts).then(values => {
        if (!invalidated && values.length === 1) return identify(values[0]);
      }).then(original => {
        if (invalidated) return;
        if (original) return this.bind(original, order, format);
        this.invalidate("host_file_unmatched");
      }).catch(() => this.invalidate("host_file_unreadable")).finally(() => {
        identifying--;
        notify();
      });
      return (status, data) => ready.then(finish => { finish?.(status, data); notify(); });
    },
    bind(file, order, format) {
      if (invalidated || serials.get(file) > order) return;
      serials.set(file, order);
      const attempt = Symbol();
      latest.set(file, attempt);
      receipts.delete(file);
      rejected.delete(file);
      return (status, data) => {
        if (invalidated || latest.get(file) !== attempt) return;
        latest.delete(file);
        if ([403, 413, 415, 422, 429].includes(status) ||
            (status === 200 && Number.isInteger(data?.code) && data.code !== 0)) rejected.set(file, status);
        if (format === "image") {
          // The image service returns an opaque identifier, without a CDN URL.
          // This key is only used to match the accepted File to its preview.
          if (status !== 200 || data?.result !== "success" || data.type !== "item" ||
              (data.code !== undefined && data.code !== 0) ||
              typeof data.id !== "string" || !/^[0-9]{2}_[a-zA-Z0-9]{5}_[a-zA-Z0-9]{24}$/.test(data.id)) return;
          receipts.set(file, { id: data.id, image: "vinted-image:" + data.id });
          return;
        }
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
      return !invalidated && !identifying && !latest.size && records.length === expected.length &&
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
  // An image can remain visible after its blob URL has been revoked. Keep
  // the initial association. Never give a replacement an existing slot.
  const linked = new Set();
  let previewChecks = 0;
  function linkPreview(index, src) {
    if (signal.aborted || index < 0) return;
    linked.add(index);
    input.dispatchEvent(new CustomEvent("autolister:preview:" + token,
      { detail: JSON.stringify([index, src]) }));
  }
  function observePreview(file) {
    const src = createObjectURL.apply(this, arguments);
    if (!signal.aborted) {
      const index = files.indexOf(file);
      if (index >= 0) linkPreview(index, src);
      else if (linked.size < files.length && file instanceof Blob &&
          files.some(f => f.size === file.size) && ++previewChecks <= files.length * 2) {
        proof.identify(file).then(original => {
          const slot = files.indexOf(original);
          if (!linked.has(slot)) linkPreview(slot, src);
        }).catch(() => { /* Hosted URLs can still confirm this preview. */ });
      }
    }
    return src;
  }
  function report() {
    if (!signal.aborted) input.dispatchEvent(new CustomEvent("autolister:receipts:" + token,
      { detail: JSON.stringify({ rejected: proof.rejected(), urls: proof.images(), count: proof.count(), stage: proof.stage() }) }));
  }
  function photoTarget(method, target) {
    if (signal.aborted || typeof method !== "string" || method.toUpperCase() !== "POST") return;
    try {
      const url = new URL(target, location.href);
      if (proof.route(url)) return url;
    } catch { /* Leave all requests untouched. */ }
  }
  const fileParts = body => [...body.values()].filter(part => part instanceof File);
  function begin(target, body) {
    if (signal.aborted || !target) return;
    let parts;
    if (body instanceof FormData) parts = fileParts(body);
    else if (body instanceof Request && /^multipart\/form-data\b/i.test(body.headers.get("content-type"))) {
      // Read the copy only. Do not consume the upload or delay fetch.
      parts = body.clone().formData().then(fileParts).catch(() => []);
    } else {
      proof.invalidate("host_multipart_unrecognized");
      report();
      return;
    }
    const finish = proof.begin("POST", target.href, parts, report);
    report();
    return finish;
  }
  function observeFetch(resource, init) {
    let finish, target;
    try {
      target = photoTarget(init?.method || resource?.method, resource instanceof Request ? resource.url : resource);
      if (target) finish = begin(target, init?.body ?? resource);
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
