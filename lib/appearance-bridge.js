// This script runs on the existing first-party website permission only.
(() => {
  if (location.origin !== "https://autolister.app" || window !== window.top) return;
  const root = document.documentElement;
  function sync() {
    const enabled = root.dataset.autolisterAppearance === "b";
    chrome.storage.local.set({ archAppearance: enabled });
  }
  new MutationObserver(sync).observe(root, {
    attributes: true, attributeFilter: ["data-autolister-appearance"],
  });
  const visitKey = "autolister.landing-redesign.v1";
  const clientKey = "autolister.web-client.v1";
  const exposureKey = visitKey + ".exposed";
  let lastSnapshot;
  function syncHomepageVisit() {
    try {
      const exposure = JSON.parse(localStorage.getItem(visitKey) || "null");
      const clientId = localStorage.getItem(clientKey);
      const age = Date.now() - exposure?.enrolledAt;
      const homepageVisit =
        exposure?.id === "landing-redesign-v1" &&
        ["a", "b"].includes(exposure.variant) &&
        Number.isFinite(exposure.enrolledAt) && age >= 0 && age < 7 * 86400000 &&
        localStorage.getItem(exposureKey) === "1" &&
        /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(clientId || "")
          ? { clientId, enrolledAt: exposure.enrolledAt }
          : null;
      const snapshot = JSON.stringify(homepageVisit);
      if (snapshot === lastSnapshot) return;
      lastSnapshot = snapshot;
      void chrome.storage.local.set({ homepageVisit }).catch(() => {
        if (lastSnapshot === snapshot) lastSnapshot = undefined;
      });
    } catch { /* Analytics storage is optional. */ }
  }
  document.addEventListener("autolister:homepage-exposure", syncHomepageVisit);
  window.addEventListener("pageshow", syncHomepageVisit);
  window.addEventListener("storage", event => {
    if (!event.key || [visitKey, clientKey, exposureKey].includes(event.key)) syncHomepageVisit();
  });
  syncHomepageVisit();
  sync();
})();
