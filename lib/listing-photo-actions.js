// Record native photo controls separately from the resulting grid changes.
// Sources are compared in memory only. Never put them or DOM text in events.
(() => {
  "use strict";
  function observe({ selectors, current, emit }) {
    let remaining = 60;
    let drag, editor, removal;
    const pending = new Set();
    const warnings = new WeakSet();
    const grid = () => document.querySelector(selectors.mediaGrid);
    const sources = () => Array.from(grid()?.querySelectorAll(selectors.mediaImage) || [], img => {
      const source = img.currentSrc || img.src;
      return source.startsWith("https:") ? source.split(/[?#]/)[0] : source;
    });
    function report(action, owner, count = sources().length) {
      if (!remaining || !owner || current()?.owner !== owner) return;
      remaining--;
      emit(action, owner, count);
    }
    // Only check a bounded window after an explicit control action. A normal
    // blob-to-hosted transition on its own must never be reported as an edit.
    function until(owner, check) {
      const deadline = Date.now() + 6000;
      const timer = setInterval(() => {
        if (Date.now() >= deadline || current()?.owner !== owner || check(sources())) {
          clearInterval(timer);
          pending.delete(timer);
        }
      }, 150);
      pending.add(timer);
    }
    function onInput(event) {
      if (!event.isTrusted || !remaining || !(event.target instanceof Element)) return;
      const owner = current()?.owner;
      if (!owner) return;
      const el = event.target;
      const inside = el.closest(selectors.mediaGrid);
      const button = el.closest("button,[role=button]");
      const id = button?.dataset.testid || "";
      if (event.type === "change" && el.matches(selectors.fileInput) && el.files?.length) {
        const replacing = removal?.owner === owner && Date.now() - removal.at < 60000;
        report(replacing ? "file_selected_after_removal" : "file_selected", owner);
        removal = null;
        return;
      }
      if (event.type === "pointerdown" || event.type === "keydown") {
        const key = event.type === "keydown";
        if (inside && !el.closest("button") && el.closest('[aria-roledescription="sortable"],[data-testid^="image-wrapper-"]') &&
            (!key || ["Space","Enter"].includes(event.code))) {
          if (key && drag?.keyboard && drag.owner === owner && Date.now() - drag.at < 30000) {
            drag.finishing = true;
          } else {
            drag = { owner, before: sources(), keyboard: key, at: Date.now() };
          }
        }
        return;
      }
      if (event.type === "pointerup" || event.type === "keyup") {
        if (!drag || drag.owner !== owner || drag.keyboard !== (event.type === "keyup")) return;
        if (drag.keyboard && (!drag.finishing || !["Space","Enter"].includes(event.code))) return;
        const before = drag.before;
        drag = null;
        if (before.length < 2 || new Set(before).size !== before.length) return;
        until(owner, after => {
          if (after.length !== before.length || !after.every(src => before.includes(src)) ||
              new Set(after).size !== after.length || after.every((src,i) => src === before[i])) return false;
          report("reordered", owner);
          return true;
        });
        return;
      }
      if (event.type !== "click") return;
      if (inside && /^media-select-grid-delete-button-\d+$/.test(id)) {
        const count = sources().length;
        report("remove_clicked", owner, count);
        until(owner, after => {
          if (after.length >= count) return false;
          removal = { owner, at: Date.now() };
          report("removed", owner, after.length);
          return true;
        });
      } else if (inside && /^media-select-grid-edit-button-\d+$/.test(id)) {
        editor = { owner };
        report("editor_open_clicked", owner);
      } else if (editor?.owner === owner && el.closest('[data-testid="photo-edit-modal"]')) {
        if (id === "photo-edit-modal-rotate-tab") {
          editor.mode = "rotate";
          report("rotate_clicked", owner);
        }
        if (id === "photo-edit-modal-crop-tab") {
          editor.mode = "crop";
          report("crop_opened", owner);
        }
        if (id === "photo-edit-modal-cancel" || id === "photo-edit-modal-close") {
          report("cancel_clicked", owner);
          if (editor.mode && id === "photo-edit-modal-cancel") editor.mode = null;
          else editor = null;
        }
        if (id === "photo-edit-modal-cta") {
          if (editor.mode) {
            report(editor.mode === "crop" ? "crop_apply_clicked" : "rotate_apply_clicked", owner);
            editor.mode = null;
            return;
          }
          report("done_clicked", owner);
          editor = null;
          const before = sources();
          if (!before.length || !before.every(src => src.startsWith("https:"))) return;
          until(owner, after => {
            if (document.querySelector('[data-testid="photo-edit-modal"]')) return false;
            if (before.length !== after.length || !after.some(src => src.startsWith("https:") && !before.includes(src))) return false;
            report("photo_source_changed_after_edit", owner);
            return true;
          });
        }
      }
    }
    for (const type of ["click", "change", "pointerdown", "pointerup", "keydown", "keyup"]) {
      document.addEventListener(type, onInput, true);
    }
    window.addEventListener("pagehide", () => {
      pending.forEach(clearInterval);
      pending.clear();
      drag = editor = removal = null;
    });
    return {
      added(node) {
        if (!(node instanceof Element) || !current()?.owner) return;
        const selector = '[data-testid="main-photo-unclear-dialog--overlay"]';
        const warning = node.matches(selector) ? node : node.querySelector(selector);
        if (!warning || warnings.has(warning)) return;
        warnings.add(warning);
        report("host_main_photo_warning", current()?.owner);
      },
    };
  }
  globalThis.AutoListerPhotoActions = { observe };
})();
