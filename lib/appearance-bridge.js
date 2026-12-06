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
  sync();
})();
