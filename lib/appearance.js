(() => {
  // A change listener is registered first so an old asynchronous read cannot
  // override a newer website assignment in an already-open popup or tab.
  let changed = false;
  function apply(enabled) {
    const root = document.documentElement;
    if (enabled === true) {
      root.style.setProperty("--autolister-arch-mark", `url("${chrome.runtime.getURL("icons/arch48.png")}")`);
    } else {
      root.style.removeProperty("--autolister-arch-mark");
    }
    root.toggleAttribute("data-autolister-arch-controls", enabled === true);
  }
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && changes.archAppearance) {
      changed = true;
      apply(changes.archAppearance.newValue);
    }
  });
  chrome.storage.local.get("archAppearance", value => {
    if (!chrome.runtime.lastError && !changed) apply(value.archAppearance);
  });
})();
