// Chrome's toolbar icon is per installation. The manifest remains the control default.
if (chrome.action?.setIcon && chrome.storage?.onChanged) {
  const updateAppearanceIcon = enabled => {
    const path = {};
    for (const size of [16, 32, 48, 128]) {
      path[size] = "icons/" + (enabled === true ? "arch" : "icon") + size + ".png";
    }
    chrome.action.setIcon({ path }).catch(() => {});
  };
  let changed = false;
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && changes.archAppearance) {
      changed = true;
      updateAppearanceIcon(changes.archAppearance.newValue);
    }
  });
  chrome.storage.local.get("archAppearance", value => {
    if (!chrome.runtime.lastError && !changed && value.archAppearance) updateAppearanceIcon(true);
  });
}
