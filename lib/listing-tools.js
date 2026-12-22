/* Contextual listing tools. Reuses existing controls and their event handlers. */
(function (root) {
  "use strict";
  const $ = (s, scope = document) => scope.querySelector(s);
  const t = (key) => root.AutoListerListingCopy?.text(key) || key;
  let tools,
    primary,
    styleDialog,
    moreDialog,
    tour,
    tourPath,
    tourEntryPoint,
    tourStartedAt,
    tourOwner,
    owner,
    checkedOwner,
    renderedLocale,
    photoLayout,
    photoHeading;
  let activeStep = 0,
    steps = [],
    previousFocus,
    canGuide = () => true,
    hasPhotos = () => false,
    pendingHint,
    timer,
    busy = false,
    automaticSuppressed = false,
    uploadStarted = false,
    listingInteracted = false,
    accountRevision = 0;
  const tourOwnerFor = session => session?.user?.id || (/^\/items\/new\/?$/.test(location.pathname) ? "guest" : undefined);
  const key = (id) => "listingTourV1:" + id;
  function track(event, context = {}, expectedOwner = owner) {
    if (expectedOwner === "guest") expectedOwner = undefined;
    try { Promise.resolve(root.AutoListerTelemetry?.track(event, { mode: "v1", ...context }, "extension_content", false, expectedOwner)).catch(() => {}); } catch {}
  }
  const icons = root.AutoListerListingIcons || {};
  function brandMark(className, alt = "") {
    const mark = document.createElement("img");
    mark.className = className;
    mark.src = chrome.runtime.getURL("icons/arch48.png");
    mark.alt = alt;
    mark.draggable = false;
    return mark;
  }
  function button(label, icon, className = "al-tool-button") {
    const b = document.createElement("button");
    b.type = "button";
    b.className = className;
    b.innerHTML = (icons[icon] || "") + "<span></span>";
    b.lastElementChild.textContent = t(label);
    b.lastElementChild.dataset.alCopy = label;
    return b;
  }
  function closePanel(panel) {
    if (!panel?.open) return;
    panel.close();
    panel.__trigger?.setAttribute("aria-expanded", "false");
  }
  function panel(label, trigger) {
    const d = document.createElement("dialog");
    d.className = "al-tools-panel";
    d.setAttribute("aria-label", t(label));
    const header = document.createElement("header"),
      title = document.createElement("strong");
    title.textContent = t(label);
    title.dataset.alCopy = label;
    const close = button("Close", "x", "al-icon-button");
    close.setAttribute("aria-label", t("Close"));
    close.lastElementChild.hidden = true;
    header.append(title, close);
    d.append(header);
    tools.append(d);
    d.__trigger = trigger;
    close.onclick = () => closePanel(d);
    d.addEventListener("close", () => {
      trigger.setAttribute("aria-expanded", "false");
      if (!tour && trigger.isConnected) trigger.focus({ preventScroll: true });
    });
    d.addEventListener("keydown", (e) => {
      if (e.key !== "Tab") return;
      const focusable = [
        ...d.querySelectorAll(
          "button:not(:disabled),input:not(:disabled),textarea:not(:disabled),select:not(:disabled),[tabindex='0']",
        ),
      ].filter(visible);
      const first = focusable[0],
        last = focusable.at(-1);
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last?.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first?.focus();
      }
    });
    d.addEventListener("click", (e) => {
      if (e.target !== d) return;
      const r = d.getBoundingClientRect();
      if (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      )
        closePanel(d);
    });
    trigger.setAttribute("aria-haspopup", "dialog");
    trigger.setAttribute("aria-expanded", "false");
    trigger.onclick = () => {
      finishTour(false, "panel_opened");
      closePanel(styleDialog);
      closePanel(moreDialog);
      d.showModal();
      trigger.setAttribute("aria-expanded", "true");
      positionPanel(d);
    };
    return d;
  }
  function positionPanel(d) {
    if (!d?.open) return;
    if (innerWidth <= 600 && d !== moreDialog) {
      d.style.left = "12px";
      d.style.top = "auto";
      return;
    }
    const a = d.__trigger.getBoundingClientRect();
    d.style.left =
      Math.max(
        12,
        Math.min(a.right - d.offsetWidth, innerWidth - d.offsetWidth - 12),
      ) + "px";
    const row = primary.getBoundingClientRect();
    const below = row.bottom + 8;
    const above = row.top - d.offsetHeight - 8;
    const limit = innerHeight - d.offsetHeight - 12;
    const top = below <= limit ? below : above >= 12 ? above : limit;
    d.style.top = Math.max(12, top) + "px";
  }
  function arrangeToolbar() {
    if (!primary) return;
    const style = $("#quickvint-style-btn"),
      generate = $("#quickvint-gen-btn"),
      menu = $("#quickvint-more-btn");
    if (!style || !generate || !menu) return;
    tools.classList.remove("al-narrow-actions");
    const previous = style.getAttribute("style");
    style.style.width = "max-content";
    style.style.maxWidth = "none";
    const styleWidth = style.getBoundingClientRect().width;
    if (previous === null) style.removeAttribute("style");
    else style.setAttribute("style", previous);
    const actionWidth =
      generate.getBoundingClientRect().width +
      styleWidth +
      menu.getBoundingClientRect().width +
      16;
    tools.classList.toggle("al-narrow-actions", actionWidth > primary.clientWidth);
  }
  function placePhotoButton() {
    const upload = $("#quickvint-phone-btn");
    if (!upload) return;
    const grid = $(
      '[data-testid="media-upload-grid"],[data-testid="media-select-grid"]',
    );
    if (!grid) return;
    let bar = $("#quickvint-photo-tools");
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "quickvint-photo-tools";
      bar.className = "al-photo-tools";
    }
    const batch = $("#quickvint-batch-btn");
    if (upload.parentElement !== bar) bar.append(upload);
    if (batch && batch.parentElement !== bar) bar.append(batch);
    const actionsWidth = upload.offsetWidth + (batch ? batch.offsetWidth + 8 : 0);
    const dropzone = grid.closest('[data-testid="dropzone"]') || grid;
    const box = dropzone.getBoundingClientRect();
    const field =
      $('[data-testid="title"]') || $('[data-testid="title--input"]');
    // Find the photo section by structure, independent of the site's language.
    // Vinted can mount or replace the grid after the title has rendered.
    const row = tools?.parentElement;
    if (row && field && !grid.contains(field)) {
      let section = grid;
      while (section.parentElement && !section.parentElement.contains(field))
        section = section.parentElement;
      if (section.parentElement && section.compareDocumentPosition(field) & Node.DOCUMENT_POSITION_FOLLOWING) {
        if (section.nextElementSibling !== row) section.after(row);
        row.classList.add("al-section-tools");
      }
    }
    const edge = field?.getBoundingClientRect() || box;
    const layout = [
      grid,
      box.top + scrollY,
      box.left + scrollX,
      edge.width,
      upload.offsetHeight,
      actionsWidth,
    ];
    if (
      bar.isConnected &&
      photoLayout &&
      layout.every((v, i) => v === photoLayout[i])
    )
      return;
    photoLayout = layout;
    // Our progress row and an in-flow fallback button can increase the gap
    // without moving the native heading. Do not count our UI as host spacing.
    const ownedSpace = [bar, $("[data-autolister-photo-progress]")].reduce(
      (height, element) => {
        if (!element || element.parentElement !== dropzone.parentElement || !visible(element)) return height;
        const style = getComputedStyle(element);
        const rect = element.getBoundingClientRect();
        if (style.position === "absolute" || rect.bottom > box.top + 1) return height;
        return height + rect.height + (parseFloat(style.marginTop) || 0) + (parseFloat(style.marginBottom) || 0);
      },
      0,
    );
    // Search only visible text immediately above the photo area. Hidden
    // "Drop files here" overlays are not headings and must never be anchors.
    const heading = [...document.querySelectorAll("h2,h3,label,p,span")]
      .filter((e) => {
        if (
          dropzone.contains(e) ||
          bar.contains(e) ||
          tools?.contains(e) ||
          tour?.contains(e) ||
          e.closest("[data-autolister-photo-progress]") ||
          e.querySelector("input,textarea,button") ||
          !visible(e)
        )
          return false;
        const s = getComputedStyle(e),
          r = e.getBoundingClientRect();
        return (
          s.visibility !== "hidden" &&
          s.opacity !== "0" &&
          r.width > 0 &&
          r.height > 0 &&
          e.textContent.trim().length > 0 &&
          e.textContent.trim().length < 60 &&
          r.bottom <= box.top + 1 &&
          r.bottom >= box.top - 100 - ownedSpace &&
          Math.abs(r.left - edge.left) < 40
        );
      })
      .sort(
        (a, b) =>
          b.getBoundingClientRect().bottom - a.getBoundingClientRect().bottom,
      )[0];
    upload.style.position = "";
    upload.style.top = "";
    upload.style.right = "";
    const headingText = document.createRange();
    if (heading) headingText.selectNodeContents(heading);
    photoHeading = heading ? headingText : null;
    if (heading && headingText.getBoundingClientRect().right + actionsWidth + 12 <= edge.right) {
      if (bar.parentElement !== document.body) document.body.append(bar);
      const rect = heading.getBoundingClientRect();
      bar.classList.add("al-with-heading");
      bar.style.cssText =
        "position:absolute;margin:0;height:auto;left:" +
        Math.round(edge.right + scrollX - actionsWidth) +
        "px;top:" +
        Math.round(
          rect.top + scrollY + (rect.height - (upload.offsetHeight || 40)) / 2,
        ) +
        "px";
    } else {
      // Safe fallback for a host variation with no recognizable heading.
      bar.classList.remove("al-with-heading");
      bar.style.cssText = "margin-inline-start:auto;margin-bottom:12px";
      if (bar.nextElementSibling !== dropzone) dropzone.before(bar);
    }
  }
  function enhance(wrapper, options = {}) {
    if (options.canGuide) canGuide = options.canGuide;
    if (options.hasPhotos) hasPhotos = options.hasPhotos;
    if (!wrapper) return;
    if (tools !== wrapper) {
      finishTour(false, "tools_replaced");
      tools = wrapper;
      primary = $(".quickvint-primary-tools", tools);
      if (!primary) return;
      tools.classList.add("al-listing-tools");
      primary.prepend(brandMark("al-toolbar-mark", "AutoLister"));
      const style = button("Writing style", "settings-2");
      style.id = "quickvint-style-btn";
      const more = button("Help", "circle-help");
      more.id = "quickvint-more-btn";
      more.setAttribute("aria-label", t("Help"));
      primary.append(style, more);
      styleDialog = panel("Writing style", style);
      moreDialog = panel("Help", more);
      moreDialog.classList.add("al-help-panel");
      const signIn = $("#quickvint-signin-btn", tools.parentElement);
      if (signIn && /^\/items\/new\/?$/.test(location.pathname)) {
        signIn.classList.add("al-tool-button");
        moreDialog.append(signIn);
        signIn.addEventListener("click", () => closePanel(moreDialog));
      }
      const preferences = $(".quickvint-tool-options", tools);
      if (preferences) styleDialog.append(preferences);
      const report = $("#quickvint-report-btn"),
        collapse = $(".quickvint-tools-collapse", tools);
      if (report) {
        report.classList.add("al-tool-button");
        report.innerHTML =
          (icons["message-square"] || "") +
          '<span data-al-copy="Send feedback"></span>';
        report.lastElementChild.textContent = t("Send feedback");
        moreDialog.append(report);
        report.addEventListener("click", () => closePanel(moreDialog));
      }
      const replay = button("Quick tour", "circle-play");
      replay.id = "quickvint-tour-replay";
      moreDialog.insertBefore(replay, report || null);
      replay.onclick = () => {
        closePanel(moreDialog);
        startTour();
      };
      const tips = button("Show tips", "wand-sparkles");
      replay.after(tips);
      tips.onclick = () => {
        closePanel(moreDialog);
        startTour("help", false, true);
      };
      if (collapse) {
        collapse.innerHTML = '<span data-al-copy="Hide controls"></span>';
        const divider = document.createElement("hr");
        moreDialog.append(divider);
        collapse.firstElementChild.textContent = t("Hide controls");
        moreDialog.append(collapse);
        collapse.addEventListener("click", () => closePanel(moreDialog));
      }
      const gen = $("#quickvint-gen-btn .icon");
      if (gen) gen.innerHTML = icons["wand-sparkles"] || gen.innerHTML;
      const upload = $("#quickvint-phone-btn");
      // Replace the old format drawings with the exact web-app icon set.
      for (const [format, icon, label] of [
        ["paragraphs", "align-left", "Paragraphs"],
        ["bullets", "list", "Bullet points"],
      ]) {
        const b = $('[data-format="' + format + '"]', tools);
        if (b) {
          b.innerHTML = (icons[icon] || "") + "<span></span>";
          b.lastElementChild.textContent = t(label);
          b.lastElementChild.dataset.alCopy = label;
        }
      }
      // Opening the existing note editor must not leave it behind a modal dialog.
      for (const [id, icon, label] of [
        ["hashtags", "hash", "Hashtags"],
        ["emoji", "smile", "Emojis"],
        ["description-footer", "sticky-note", "Seller note"],
      ]) {
        const b = $(
            "#quickvint-" +
              id +
              (id === "description-footer" ? "-btn" : "-toggle"),
            tools,
          ),
          labelEl = b?.querySelector(".quickvint-toggle-label");
        if (labelEl) {
          labelEl.innerHTML = (icons[icon] || "") + "<span></span>";
          labelEl.lastElementChild.dataset.alCopy = label;
          labelEl.lastElementChild.textContent = t(label);
        }
      }
      for (const [length, label] of [
        ["short", "Short"],
        ["long", "Long"],
      ]) {
        const b = $('[data-length="' + length + '"]', tools);
        if (b) {
          b.dataset.alCopy = label;
          b.textContent = t(label);
        }
      }
      styleDialog.addEventListener("click", (e) => {
        if (
          e.target.closest(
            "#quickvint-description-footer-btn,#quickvint-description-footer-edit-btn",
          )
        )
          closePanel(styleDialog);
      });
      primary.addEventListener("click", (e) => {
        if (
          e.target.closest(
            "#quickvint-gen-btn,#quickvint-model-btn,#quickvint-model-toggle",
          )
        )
          finishTour(false, e.target.closest("#quickvint-gen-btn") ? "generate_clicked" : "model_clicked");
      });
      $("#quickvint-batch-btn")?.addEventListener("click", () => finishTour(false, "upload_clicked"));
      upload?.addEventListener("click", () => finishTour(false, "upload_clicked"));
      if (!timer) {
        timer = setInterval(tick, 1000);
        void tick(false);
      }
    }
    const model = $("#quickvint-model-control");
    const styleButton = $("#quickvint-style-btn", primary);
    if (model && styleButton && model.nextElementSibling !== styleButton && !model.closest("#quickvint-phone-model"))
      primary.insertBefore(model, styleButton);
    placePhotoButton();
    refreshCopy(true);
  }
  function visible(e) {
    return e?.isConnected && e.getClientRects().length > 0;
  }
  function obstructionReason() {
    if (!canGuide()) return "flow_busy";
    if (document.hidden) return "document_hidden";
    return [
        ...document.querySelectorAll(
          'dialog[open],[aria-modal="true"],[id^="quickvint-"][id$="-modal"]',
        ),
      ].some((e) => e !== tour && visible(e)) ? "other_dialog" : null;
  }
  function obstructed() {
    return Boolean(obstructionReason());
  }
  function clearHighlight() {
    document
      .querySelectorAll(".al-tour-target,.al-cued")
      .forEach((e) => e.classList.remove("al-tour-target","al-cued"));
  }
  let spotlight;
  const tourResize = new ResizeObserver(() => positionTour());
  function finishTour(restore = true, reason = "interrupted") {
    const existed = Boolean(tour);
    if (existed && !["skipped", "completed", "replay"].includes(reason)) {
      track("listing_tour_closed", {
        count: activeStep + 1, reason, entryPoint: tourEntryPoint,
        durationMs: Math.max(0, Math.round(performance.now() - tourStartedAt)),
      }, tourOwner);
    }
    clearHighlight();
    tourResize.disconnect();
    spotlight?.remove();
    spotlight = null;
    tour?.remove();
    tour = null;
    steps = [];
    if (existed && restore)
      (visible(previousFocus)
        ? previousFocus
        : $("#quickvint-more-btn")
      )?.focus({ preventScroll: true });
  }
  function dismiss(reason = "skipped") {
    pendingHint = null;
    const expected = owner;
    if (tour) {
      track(reason === "completed" ? "listing_tour_completed" : "listing_tour_skipped", { count: activeStep + 1 });
    }
    if (expected)
      void chrome.storage.local.set({ [key(expected)]: true }).catch(() => {});
    checkedOwner = expected;
    finishTour(Boolean(tour?.contains(document.activeElement)), reason);
  }
  function photoPicker(grid) {
    // On an empty Vinted form the native button is a sibling of the zero-height grid.
    const zone = grid?.closest('[data-testid="dropzone"]') || grid;
    const empty = zone?.querySelector('[data-testid="media-upload-empty-state"] button');
    if (visible(empty)) return empty;
    return grid?.querySelector('input[type="file"]')?.labels?.[0] ||
      grid?.querySelector('[data-testid="add-photos-icon-button"], button:not([disabled]),[role="button"]');
  }
  function positionTour() {
    if (!tour) return;
    const target = steps[activeStep]?.target;
    if (!visible(target)) {
      finishTour(true, "target_unavailable");
      return;
    }
    const rect = target.getBoundingClientRect();
    if (tour.classList.contains("al-action-hint")) return positionHint(rect);
    Object.assign(spotlight.style, {
      left: rect.left - 6 + "px", top: rect.top - 6 + "px",
      width: rect.width + 12 + "px", height: rect.height + 12 + "px",
    });
    if (target.id === "quickvint-photo-tools") {
      const gap = 12;
      const width = innerWidth <= 600 ? innerWidth - 2 * gap : 300;
      const height = tour.offsetHeight;
      const fitsRight = rect.right + gap + width <= innerWidth - gap;
      const fitsLeft = rect.left - gap - width >= gap;
      let left = fitsRight ? rect.right + gap
        : fitsLeft ? rect.left - gap - width
        : Math.max(gap, Math.min(rect.right - width, innerWidth - width - gap));
      let top = fitsRight || fitsLeft ? rect.top
        : rect.bottom + gap + height <= innerHeight - gap ? rect.bottom + gap
        : rect.top - gap - height;
      // Some grids put the native picker in the next photo slot, others
      // center it. Keep the picker reachable even with photos already added.
      const grid = $('[data-testid="media-upload-grid"],[data-testid="media-select-grid"]');
      const native = photoPicker(grid)?.getBoundingClientRect();
      let available = width;
      if (native?.width && native.height && left < native.right + gap &&
          left + width > native.left - gap && top < native.bottom && top + height > native.top - gap) {
        const besidePicker = rect.right - native.right - gap;
        if (besidePicker >= (innerWidth <= 600 ? 172 : width) &&
            rect.bottom + gap + height <= innerHeight - gap) {
          available = Math.min(width, besidePicker);
          left = rect.right - available;
          top = rect.bottom + gap;
        } else if (fitsRight || fitsLeft) top = native.top - gap - height;
        else if (rect.top >= height + gap * 2) top = rect.top - gap - height;
        else if (native.right + width + gap * 2 <= innerWidth) left = native.right + gap;
        else top = native.bottom + gap;
      }
      tour.style.width = available + "px";
      tour.classList.toggle("al-tour-tight", available < 280);
      tour.style.left = left + "px";
      tour.style.bottom = "auto";
      tour.style.top = Math.max(gap, Math.min(top, innerHeight - height - gap)) + "px";
      return;
    }
    tour.style.bottom = "auto";
    const field =
      $('[data-testid="title"]') || $('[data-testid="title--input"]');
    const bounds = field?.getBoundingClientRect();
    const left = bounds
      ? Math.max(
          bounds.left,
          Math.min(rect.left, bounds.right - tour.offsetWidth),
        )
      : rect.left;
    tour.style.left = innerWidth <= 600 ? "12px" :
      Math.max(12, Math.min(left, innerWidth - tour.offsetWidth - 12)) + "px";
    const below = rect.bottom + 12;
    tour.style.top =
      Math.max(
        12,
        below + tour.offsetHeight <= innerHeight - 12
          ? below
          : rect.top - tour.offsetHeight - 12,
      ) + "px";
  }
  // Curves use viewport coordinates. The SVG never intercepts host clicks.
  function cueArrow(x, y, cx, cy, endX, endY) {
    const path = document.createElementNS(spotlight.namespaceURI, "path");
    const angle = Math.atan2(endY - cy, endX - cx);
    const wing = a => [endX - 9 * Math.cos(a), endY - 9 * Math.sin(a)].join(" ");
    path.setAttribute("d", `M${x} ${y} Q${cx} ${cy} ${endX} ${endY} M${wing(angle - .65)} L${endX} ${endY} ${wing(angle + .65)}`);
    spotlight.append(path);
  }
  function headerBottom() {
    const header = $(".js-header") || $('[data-testid="nav-tabs"]');
    return Math.max(0, header?.getBoundingClientRect().bottom || 0);
  }
  function positionHint(rect) {
    spotlight.replaceChildren();
    const topEdge = headerBottom();
    if (activeStep) {
      const dock = rect.bottom > innerHeight || rect.top < topEdge;
      tour.classList.toggle("al-hint-docked", dock);
      tour.toggleAttribute("data-above", rect.top < topEdge);
      if (dock) return;
      const next = $("#quickvint-gen-btn")?.nextElementSibling?.getBoundingClientRect();
      const gap = (next?.left || innerWidth) - rect.right;
      const y = rect.top + rect.height / 2;
      if (gap < 40 && visible($(".al-toolbar-mark"))) {
        const x = rect.left + rect.width / 2;
        if (rect.top >= topEdge + 42)
          cueArrow(x+40, rect.top-33, x+7, rect.top-33, x, rect.top-6);
        else cueArrow(x+40, rect.bottom+33, x+7, rect.bottom+33, x, rect.bottom+6);
      } else if (gap >= 40) cueArrow(rect.right + Math.min(60,gap - 6), y - 10, rect.right + 32, y + 2, rect.right + 8, y);
      else if (rect.left > 40) cueArrow(rect.left - 38,y - 8,rect.left - 27,y,rect.left - 7,y);
      else if (rect.left >= 14) cueArrow(2,y-14,2,y,rect.left-2,y);
      return;
    }
    const grid = $('[data-testid="media-upload-grid"],[data-testid="media-select-grid"]');
    if (!grid) return;
    const g = (grid.closest('[data-testid="dropzone"]') || grid).getBoundingClientRect();
    const p = photoPicker(grid)?.getBoundingClientRect();
    tour.hidden = rect.top < topEdge || (!g.height && !p?.height);
    if (tour.hidden) return;
    const native = p?.width && p.height && p.width < g.width * .85 ? p :
      {right:g.left+g.width/2+68,left:g.left+g.width/2-68,top:g.top+g.height/2-22,height:44};
    const nativeX = (native.left + native.right) / 2;
    const headingRight = photoHeading?.getBoundingClientRect().right || g.left;
    const gap = rect.left - headingRight - 88;
    const inline = gap >= 380;
    tour.style.maxWidth = (inline ? gap : Math.min(innerWidth - 24, Math.max(270, g.width - 16))) + "px";
    const w = tour.offsetWidth, h = tour.offsetHeight;
    const mid = rect.top + rect.height / 2;
    const left = inline ? rect.left - 64 - w :
      Math.max(12, Math.min(nativeX - w / 2, innerWidth - w - 12));
    const top = inline ? mid - h / 2 : Math.max(rect.bottom + 12, Math.min(g.top + 6, native.top - h - 24));
    Object.assign(tour.style, {left:left+"px", top:top+"px"});
    if (inline) {
      cueArrow(left+w+7, mid, rect.left-34, mid-10, rect.left-7, mid);
    } else {
      const tx = rect.left + rect.width / 2;
      const x = Math.max(left+18, Math.min(tx-24, left+w-18));
      cueArrow(x, top-3, tx, top-5, tx, rect.bottom+6);
    }
    if (native.top > top + h + 14) {
      const x = Math.max(left+14, Math.min(nativeX-36, left+w-14));
      cueArrow(x, top+h+4, nativeX-3, top+h+(native.top-top-h)*.45, nativeX, native.top-7);
    }
  }
  function renderHint(step) {
    tour.hidden = false;
    const generate = activeStep === 1;
    tour.className = "al-tour-card al-action-hint" + (generate ? " al-generate-hint" : "");
    const message = document.createElement("div");
    const label = document.createElement("strong");
    label.id = "al-tour-title";
    label.textContent = t(generate ? "Generate" : "Add photos");
    const copy = document.createElement("span");
    copy.id = "al-tour-copy";
    copy.textContent = generate ? t(step.copy) : t("Upload from this device, send from your phone or list in batches.");
    message.append(label,copy);
    const skip = document.createElement("button");
    skip.type = "button";
    skip.setAttribute("aria-label", t("Skip"));
    skip.textContent = "×";
    skip.onclick = () => dismiss();
    if (generate) {
      const jump = document.createElement("button");
      jump.type = "button";
      jump.className = "al-hint-jump";
      jump.textContent = t("guideJump").replace("{0}",t("Generate"));
      jump.setAttribute("aria-controls", step.target.id);
      jump.onclick = () => {
        step.target.scrollIntoView({block:"center",behavior:"instant"});
        step.target.focus({preventScroll:true});
      };
      message.append(jump);
    }
    tour.append(brandMark("al-hint-mark"), message, skip);
    positionTour();
  }
  function renderStep(moveFocus = true) {
    const focusedKey = tour?.contains(document.activeElement)
      ? document.activeElement.querySelector("[data-al-copy]")?.dataset.alCopy
      : null;
    clearHighlight();
    const step = steps[activeStep];
    if (!step) return finishTour(true, "step_unavailable");
    const hint = tour.classList.contains("al-action-hint");
    step.target.classList.add(hint ? "al-cued" : "al-tour-target");
    tourResize.disconnect();
    tourResize.observe(step.target);
    tourResize.observe(tour);
    const r = step.target.getBoundingClientRect();
    if (moveFocus && (r.top < headerBottom() + 24 || r.bottom > innerHeight - (innerWidth <= 600 ? 240 : 40)))
      step.target.scrollIntoView({ block: "center", behavior: "instant" });
    tour.replaceChildren();
    if (hint) {
      renderHint(step);
      if (focusedKey) tour.querySelector("button[aria-label]")?.focus({preventScroll:true});
      return;
    }
    const head = document.createElement("header"),
      count = document.createElement("span");
    count.className = "al-tour-count";
    count.textContent = activeStep + 1 + " / " + steps.length;
    const skip = button("Skip", "", "al-text-button");
    skip.onclick = () => dismiss();
    const brand = document.createElement("strong");
    brand.textContent = "AutoLister";
    head.append(brand, count, skip);
    const progress = document.createElement("div");
    progress.className = "al-tour-progress";
    progress.setAttribute("aria-hidden", "true");
    steps.forEach((_, index) => {
      const segment = document.createElement("span");
      segment.toggleAttribute("data-filled", index <= activeStep);
      progress.append(segment);
    });
    const title = document.createElement("h2");
    title.id = "al-tour-title";
    title.textContent = t(step.title);
    const body = document.createElement("p");
    body.id = "al-tour-copy";
    body.textContent = t(step.copy).replace("{0}",t("photoAction"));
    const footer = document.createElement("footer");
    if (activeStep) {
      const back = button("Back", "", "al-text-button");
      back.onclick = () => {
        activeStep--;
        renderStep();
      };
      footer.append(back);
    }
    const next = button(
      activeStep === steps.length - 1 ? "Done" : "Next",
      "",
      "al-tour-next",
    );
    next.onclick = () => {
      if (activeStep === steps.length - 1) dismiss("completed");
      else {
        activeStep++;
        renderStep();
      }
    };
    footer.append(next);
    const photos = step.target.id === "quickvint-photo-tools";
    tour.classList.toggle("al-tour-photos", photos);
    tour.classList.remove("al-tour-tight");
    tour.style.width = "";
    if (photos) {
      head.append(next);
      tour.append(head, progress, title, body);
    } else tour.append(head, progress, title, body, footer);
    positionTour();
    if (moveFocus) next.focus({ preventScroll: true });
    else if (focusedKey)
      [...tour.querySelectorAll("[data-al-copy]")]
        .find((e) => e.dataset.alCopy === focusedKey)
        ?.closest("button")
        ?.focus({ preventScroll: true });
  }
  async function startTour(entryPoint = "help", resume = false, hint = entryPoint === "automatic") {
    const requestedPath = location.pathname;
    if (!owner) {
      const revision = accountRevision;
      const data = await chrome.storage.local.get("supabaseSession");
      if (revision !== accountRevision) return false;
      owner = tourOwnerFor(data.supabaseSession);
    }
    if (location.pathname !== requestedPath || !/^\/items\/(new|[^/]+\/edit)\/?$/.test(requestedPath)) return false;
    if (!owner || obstructed()) return false;
    const nextSteps = [
      {
        target: $("#quickvint-photo-tools"),
        title: "Start with your photos",
        copy: "Use Vinted for photos from this computer. Choose {0} for a phone upload or multiple items.",
      },
      {
        target: $("#quickvint-model-control"),
        title: "Your model is optional",
        copy: "Set up your model for free. A listing includes the front photo. A back photo costs 1 extra credit.",
      },
      {
        target: $("#quickvint-gen-btn"),
        title: "Generate, then review",
        copy: "Select Generate to fill in the title and description. Review both before you post.",
      },
    ].filter((s) => visible(s.target) &&
      (s.target.id !== "quickvint-model-control" ||
        s.target.querySelector("#quickvint-model-btn:not(:disabled)")));
    if (!nextSteps.length) return false;
    previousFocus = document.activeElement;
    finishTour(false, "replay");
    const automatic = entryPoint === "automatic";
    steps = hint ? nextSteps.filter(s => s.target.id !== "quickvint-model-control") : nextSteps;
    if (hint && steps.length !== 2) return false;
    pendingHint = hint ? {owner, path: requestedPath, entryPoint} : null;
    activeStep = hint && hasPhotos() ? 1 : 0;
    tour = document.createElement("section");
    tour.id = "quickvint-listing-tour";
    tourPath = requestedPath;
    tourEntryPoint = entryPoint;
    tourStartedAt = performance.now();
    tourOwner = owner;
    tour.className = hint ? "al-tour-card al-action-hint" : "al-tour-card";
    tour.lang = root.AutoListerModelCopy.getLocale();
    tour.setAttribute("role", "dialog");
    tour.setAttribute("aria-labelledby", "al-tour-title");
    tour.setAttribute("aria-describedby", "al-tour-copy");
    tour.setAttribute("aria-live", hint ? "polite" : "off");
    tour.tabIndex = -1;
    tour.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        dismiss();
      }
    });
    spotlight = hint ? document.createElementNS("http://www.w3.org/2000/svg","svg") : document.createElement("div");
    spotlight.setAttribute("class", hint ? "al-hint-arrows" : "al-tour-spotlight");
    spotlight.setAttribute("aria-hidden", "true");
    document.body.append(spotlight, tour);
    renderStep(!automatic && !resume);
    if (!tour?.isConnected) return false;
    checkedOwner = owner;
    void chrome.storage.local.set({ [key(owner)]: true }).catch(() => {});
    if (!resume) {
      if (automatic) track("listing_tour_offered", { entryPoint });
      track("listing_tour_started", { entryPoint });
    }
    return true;
  }
  function refreshCopy(force = false) {
    if (!tools) return;
    const locale = root.AutoListerModelCopy?.getLocale() || "en";
    if (force || locale !== renderedLocale) {
      renderedLocale = locale;
      const billing = root.AutoListerBilling?.getCopy(locale);
      if (billing) document.querySelectorAll(".al-listing-tools [data-al-credit], #quickvint-phone-modal [data-al-credit]").forEach(el => {
        el.textContent = billing[el.dataset.alCredit] || "";
      });
      document
        .querySelectorAll("[data-al-copy]")
        .forEach((e) => (e.textContent = t(e.dataset.alCopy)));
      for (const d of [styleDialog, moreDialog])
        if (d) {
          const label = $("header strong", d)?.dataset.alCopy;
          d.setAttribute("aria-label", t(label));
        }
      for (const [id,label] of [["quickvint-style-btn","Writing style"],["quickvint-more-btn","Help"]]) {
        const control = $("#"+id);
        if (control) {
          control.setAttribute("aria-label",t(label));
          control.title = t(label);
        }
      }
      for (const [selector, label] of [["#quickvint-report-btn", "Send feedback"], [".quickvint-tools-collapse", "Hide controls"]]) {
        const control = $(selector);
        if (control) {
          control.setAttribute("aria-label", t(label));
          control.title = t(label);
        }
      }
      const modelLabel = $("#quickvint-model-btn>span:not(.um-entry-new)");
      if (modelLabel)
        modelLabel.firstChild.textContent =
          root.AutoListerModelCopy?.text("Your model") || "Your model";
      document
        .querySelectorAll(".al-tools-panel header .al-icon-button")
        .forEach((b) => b.setAttribute("aria-label", t("Close")));
      if (tour) renderStep(false);
      for (const d of [styleDialog, moreDialog]) positionPanel(d);
      for (const element of document.querySelectorAll(
        ".al-listing-tools,.al-photo-tools,.al-tour-card",
      ))
        element.lang = locale;
      refreshControlText();
      arrangeToolbar();
    }
  }
  function refreshControlText(control) {
    const labels = {
      "quickvint-description-length-toggle": "Description length",
      "quickvint-output-shape-toggle": "Description format",
      "quickvint-title-language-select": "Title language",
      "quickvint-description-language-select": "Description language",
      "quickvint-hashtags-toggle": "Hashtags",
      "quickvint-emoji-toggle": "Emojis",
      "quickvint-description-footer-btn": "Seller note",
      "quickvint-description-footer-edit-btn": "Edit seller note",
    };
    for (const [id, label] of Object.entries(labels)) {
      const el = control ? (control.id === id ? control : null) : $("#" + id);
      if (!el) continue;
      el.setAttribute("aria-label", t(label));
      if (control || !el.dataset.alTitleKey) {
        const needsPlan = /available during the free trial/.test(el.title);
        const failed = /could not be loaded/.test(el.title);
        el.dataset.alTitleKey = needsPlan
          ? "Requires a free trial, Starter, Pro or Business."
          : failed
            ? "Settings could not be loaded."
            : label;
      }
      el.title = t(el.dataset.alTitleKey);
      if (id.endsWith("language-select"))
        el.closest(".quickvint-lang-field")?.setAttribute("title", t(label));
    }
    for (const el of document.querySelectorAll(".quickvint-format-option"))
      el.setAttribute(
        "aria-label",
        t(el.dataset.format === "bullets" ? "Bullet points" : "Paragraphs"),
      );
    const model = $("#quickvint-model-btn"),
      toggle = $("#quickvint-model-toggle"),
      badge = model?.querySelector(".um-entry-new");
    if (model) {
      const name = root.AutoListerModelCopy.text("Your model");
      model.title = name;
      model.setAttribute("aria-label", name);
    }
    if (toggle)
      toggle.setAttribute(
        "aria-label",
        root.AutoListerModelCopy.text("Enable your model"),
      );
    if (badge) badge.textContent = root.AutoListerModelCopy.text("New");
  }
  async function tick(allowAutomatic = true) {
    if (busy) return;
    busy = true;
    try {
      if (
        !tools?.isConnected ||
        !/^\/items\/(new|[^/]+\/edit)\/?$/.test(location.pathname)
      ) {
        finishTour(false, "page_left");
        $("#quickvint-photo-tools")?.remove();
        return;
      }
      placePhotoButton();
      if (tour && tourPath !== location.pathname) finishTour(false, "page_changed");
      const revision = accountRevision;
      const data = await chrome.storage.local.get([
        "supabaseSession",
        "userProfile",
      ]);
      if (revision !== accountRevision) return;
      refreshCopy();
      const next = tourOwnerFor(data.supabaseSession);
      if (next !== owner) {
        finishTour(false, "account_changed");
        owner = next;
        checkedOwner = undefined;
      }
      if (tour) {
        const reason = obstructionReason();
        if (reason) finishTour(false, reason);
        else positionTour();
      }
      if (pendingHint && (pendingHint.owner !== owner || pendingHint.path !== location.pathname))
        pendingHint = null;
      if (pendingHint && !obstructed() && !tools.classList.contains("is-collapsed")) {
        const ready = hasPhotos();
        if (tour && Boolean(activeStep) !== ready) {
          activeStep = Number(ready);
          tour.removeAttribute("style");
          renderStep(false);
        } else if (!tour && ready) await startTour(pendingHint.entryPoint, true, true);
      }
      // A file picker can open before the first automatic check. Wait for
      // photos rather than replaying the upload prompt during that handoff.
      if (uploadStarted && !pendingHint && !tour && checkedOwner !== owner && hasPhotos()) {
        uploadStarted = false;
        automaticSuppressed = false;
      }
      if (
        !allowAutomatic ||
        !owner ||
        automaticSuppressed ||
        checkedOwner === owner ||
        !/^\/items\/new\/?$/.test(location.pathname) ||
        obstructed() ||
        tools.classList.contains("is-collapsed")
      )
        return;
      const expected = owner,
        expectedTools = tools,
        state = await chrome.storage.local.get(key(expected));
      if (owner !== expected || tools !== expectedTools || !tools?.isConnected ||
        !/^\/items\/new\/?$/.test(location.pathname) || automaticSuppressed || obstructed() ||
        tools.classList.contains("is-collapsed")) return;
      if (state[key(expected)]) {
        checkedOwner = expected;
        return;
      }
      const focused = document.activeElement;
      if (focused?.matches("input,textarea,select,[contenteditable='true']")) return;
      const claim = await chrome.runtime.sendMessage({
        type: "CLAIM_LISTING_TOUR", expectedUserId: expected,
      });
      if (!claim?.claimed || owner !== expected || tools !== expectedTools ||
        !tools?.isConnected || !/^\/items\/new\/?$/.test(location.pathname) ||
        automaticSuppressed || obstructed() || tools.classList.contains("is-collapsed") ||
        document.activeElement?.matches("input,textarea,select,[contenteditable='true']")) return;
      await startTour("automatic");
    } catch {
    } finally {
      busy = false;
    }
  }
  function accountChanged(changes, area) {
    if (area !== "local" || !changes.supabaseSession) return;
    const next = tourOwnerFor(changes.supabaseSession.newValue);
    if (next === owner) return;
    if (owner === "guest" && checkedOwner === "guest" && next)
      void chrome.storage.local.set({ [key(next)]: true }).catch(() => {});
    if ((!owner || owner === "guest") && next && !listingInteracted) automaticSuppressed = false;
    accountRevision++;
    pendingHint = null;
    uploadStarted = false;
    owner = next;
    checkedOwner = undefined;
    finishTour(false, "account_changed");
  }
  chrome.storage.onChanged.addListener(accountChanged);
  function recordInteraction(event) {
    if (event.target?.closest?.("#quickvint-signin-btn")) return;
    automaticSuppressed = true;
    if (event.target?.closest?.('#quickvint-phone-btn,#quickvint-batch-btn,[data-testid="media-upload-grid"],[data-testid="media-select-grid"]'))
      uploadStarted = true;
    if (event.target?.closest?.('[data-testid="title--input"],[data-testid="description--input"],#quickvint-gen-btn,#quickvint-phone-modal .generate-btn')) {
      pendingHint = null;
      uploadStarted = false;
    }
    if ((owner && owner !== "guest") || event.target?.closest?.("input,textarea,select,[contenteditable='true'],[data-testid='media-upload-grid'],[data-testid='media-select-grid']"))
      listingInteracted = true;
  }
  document.addEventListener(
    "pointerdown",
    (e) => {
      recordInteraction(e);
      if (
        tour &&
        !tour.contains(e.target) &&
        !e.target.closest(".al-tour-target,.al-cued")
      )
        finishTour(false, "outside_pointer");
    },
    true,
  );
  document.addEventListener(
    "keydown",
    (e) => {
      recordInteraction(e);
      if (tour && e.key === "Escape") {
        e.preventDefault();
        dismiss();
      }
    },
    true,
  );
  document.addEventListener("input", (event) => {
    recordInteraction(event);
    listingInteracted = true;
    if (tour && !tour.contains(document.activeElement)) finishTour(false, event.isTrusted ? "field_input" : "programmatic_input");
  }, true);
  document.addEventListener("click", event => {
    if (event.target.closest?.("#quickvint-gen-btn,#quickvint-phone-modal .generate-btn")) {
      pendingHint = null;
      uploadStarted = false;
    }
  }, true);
  window.addEventListener("resize", () => {
    arrangeToolbar();
    placePhotoButton();
    positionPanel(styleDialog);
    positionPanel(moreDialog);
    positionTour();
  });
  window.addEventListener("scroll", positionTour, true);
  window.addEventListener(
    "pagehide",
    () => {
      clearInterval(timer);
      chrome.storage.onChanged.removeListener(accountChanged);
      finishTour(false, "page_hidden");
    },
    { once: true },
  );
  root.addEventListener("autolister-ui-language-change", () =>
    refreshCopy(true),
  );
  root.AutoListerListingTools = {
    enhance,
    startTour,
    refreshCopy,
    refreshControlText,
  };
})(globalThis);
