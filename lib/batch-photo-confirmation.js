// Isolated world. A successful response proves acceptance, but the original
// must also still be on this form. Never use page messages to fetch remote URLs.
(() => {
  "use strict";
  function hosted(value) {
    try {
      const u = new URL(value);
      if (u.protocol === "https:" && /(^|\.)vinted\.(net|com)$/.test(u.hostname))
        return u.origin + u.pathname;
    } catch { /* Local or invalid image. */ }
    return null;
  }
  async function digest(blob) {
    const bytes = await crypto.subtle.digest("SHA-256", await blob.arrayBuffer());
    return new Uint8Array(bytes).join(",");
  }
  function watch(input, files) {
    const token = crypto.randomUUID();
    const eventName = "autolister:receipts:" + token;
    const previewEvent = "autolister:preview:" + token;
    const previews = new Map();
    const linked = new Set();
    const hashes = new Map();
    let accepted = null;
    let stage = "host_receipts_incomplete";
    let rejected = false;
    let count = null;
    let closed = false;
    function rememberPreview(event) {
      try {
        if (typeof event.detail !== "string" || event.detail.length > 1024) return;
        const [index, src] = JSON.parse(event.detail);
        if (!Number.isInteger(index) || index < 0 || index >= files.length ||
            typeof src !== "string" || !src.startsWith("blob:" + location.origin + "/") ||
            previews.size >= files.length * 4) return;
        previews.set(src, index);
        linked.add(index);
      } catch { /* Optional page observation. */ }
    }
    function receive(event) {
      accepted = null;
      rejected = false;
      try {
        if (typeof event.detail !== "string" || event.detail.length > 65536) return;
        const result = JSON.parse(event.detail);
        if (["host_observer_invalid", "host_identifying_file", "host_upload_pending", "host_rate_limited", "host_access_denied",
          "host_no_post_observed", "host_duplicate_receipt", "host_receipts_incomplete",
          "host_multipart_unrecognized", "host_file_unmatched", "host_file_unreadable"].includes(result.stage)) {
          stage = result.stage;
        }
        const urls = result.urls;
        rejected = result.rejected === true;
        if (Number.isInteger(result.count) && result.count >= 0 && result.count <= files.length) count = result.count;
        if (Array.isArray(urls) && urls.length === files.length &&
            urls.every(value => typeof value === "string" && (hosted(value) === value ||
              /^vinted-image:[0-9]{2}_[a-zA-Z0-9]{5}_[a-zA-Z0-9]{24}$/.test(value))) &&
            new Set(urls).size === files.length) {
          accepted = urls;
          console.debug("[AutoLister] Matched all batch upload receipts");
        }
      } catch { /* Unknown receipts leave the normal URL path in charge. */ }
    }
    input.addEventListener(eventName, receive);
    input.addEventListener(previewEvent, rememberPreview);
    input.dispatchEvent(new CustomEvent("autolister:watch-batch", { detail: token }));
    return {
      get rejected() { return rejected; },
      get count() { return count; },
      get stage() {
        if (count === null) return "host_observer_unavailable";
        if (rejected) return ["host_rate_limited", "host_access_denied"].includes(stage) ? stage : "host_upload_rejected";
        if (!accepted) return stage;
        return linked.size === files.length ? "host_receipts_complete" : "host_preview_unlinked";
      },
      close() {
        closed = true;
        input.removeEventListener(eventName, receive);
        input.removeEventListener(previewEvent, rememberPreview);
        input.dispatchEvent(new Event("autolister:stop:" + token));
        hashes.clear();
        previews.clear();
        linked.clear();
      },
      async match(images) {
        const urls = accepted;
        if (!urls || closed || images.length !== files.length ||
            images.some(img => !img.complete || !img.naturalWidth)) return;
        const sources = images.map(img => img.currentSrc || img.src);
        if (new Set(sources).size !== files.length) return;
        const unmatched = new Set(urls);
        const aliases = new Map();
        for (const src of sources) {
          const key = hosted(src);
          if (key && !unmatched.delete(key)) return;
        }
        if (!unmatched.size) return;
        // The page created this URL from the exact File in the accepted POST.
        // Never fetch it again. It may have been revoked as soon as it loaded.
        for (const src of sources) {
          if (!previews.has(src)) continue;
          const key = urls[previews.get(src)];
          if (!unmatched.delete(key)) return;
          aliases.set(src, key);
        }
        // Compatibility for inline data or browsers without an observed URL
        // creation. A replacement must never inherit an already linked slot.
        for (const src of sources) {
          if (hosted(src) || aliases.has(src)) continue;
          if (linked.size === files.length) return;
          if (!(src.startsWith("blob:" + location.origin + "/") ||
                (/^data:image\/(jpeg|png|webp);base64,/i.test(src) && src.length <= 8 * 1024 * 1024))) return;
          if (!hashes.has(src)) {
            if (hashes.size >= files.length * 2) return;
            const blob = await (await fetch(src, { signal: AbortSignal.timeout(2500) })).blob();
            if (!files.some(f => f.size === blob.size)) return;
            hashes.set(src, await digest(blob));
          }
          let found;
          for (const url of unmatched) {
            const index = urls.indexOf(url);
            if (linked.has(index)) continue;
            const file = files[index];
            if (!hashes.has(file)) hashes.set(file, await digest(file));
            if (hashes.get(src) === hashes.get(file)) { found = url; break; }
          }
          if (!found) return;
          aliases.set(src, found);
          unmatched.delete(found);
        }
        if (!unmatched.size && !closed && accepted === urls && images.every((img, i) =>
          img.isConnected && (img.currentSrc || img.src) === sources[i])) return aliases;
      },
    };
  }
  globalThis.AutoListerBatchPhotos = { watch };
})();
