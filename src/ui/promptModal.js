import { h, extLink, icon } from "../dom.js";
import { SLOTS, GEMINI_URL, SUBJECTS, subjectIdOf, subjectOf, codeOf } from "../syllabus.js";
import { buildPrompt } from "../prompts.js";
import { getChapterDriveFolder } from "../drive.js";
import { store } from "../storage.js";

export function openPromptModal(chapter, initialSlotKey = "notes") {
  const existing = document.querySelector(".modal-backdrop");
  if (existing) existing.remove();

  let activeSlot = SLOTS.some(s => s.key === initialSlotKey) ? initialSlotKey : "notes";
  let mathMode = store.prefs.math || "latex";
  let outputMode = store.prefs.output || "pdf";

  const pre = h("pre", { class: "prompt-pre", tabindex: "0" });
  const metaCount = h("span", { class: "muted mono small" });
  const toast = h("span", { class: "copy-toast", "aria-live": "polite" });
  const pyqBanner = h("div", { class: "pyq-banner", hidden: true });
  const tabButtons = {};

  const sid = subjectIdOf(chapter.id);
  const subj = subjectOf(chapter.id);
  const chapterFolder = getChapterDriveFolder(chapter.id, store.progress.driveFolders);
  const driveUrl = chapterFolder.url;

  const close = () => {
    backdrop.remove();
    document.removeEventListener("keydown", onKey);
  };
  const onKey = (e) => { if (e.key === "Escape") close(); };

  function renderPyqBanner() {
    if (activeSlot !== "pyq") {
      pyqBanner.hidden = true;
      return;
    }
    pyqBanner.hidden = false;
    const examSideBase = `https://questions.examside.com/past-years/gate/gate-ece/${SUBJECTS[sid].examside}`;
    const links = chapter.pyq && chapter.pyq.length
      ? chapter.pyq.map((p, i) => [i ? ", " : "", extLink(p.url, { class: "inline-link" }, p.label)])
      : [extLink(examSideBase, { class: "inline-link" }, `${subj.name} on ExamSide`)];

    pyqBanner.replaceChildren(
      h("strong", null, "No attachment needed: "),
      "this prompt tells Gemini to search for verified GATE EC PYQs itself (with ExamSide reference links included). You can also browse them directly: ",
      ...links,
      "."
    );
  }

  function redraw() {
    const text = buildPrompt(chapter, activeSlot, { math: mathMode, output: outputMode });
    pre.textContent = text;
    const words = text.trim().split(/\s+/).length;
    metaCount.textContent = `~${words} words`;
    toast.textContent = "";
    for (const [k, btn] of Object.entries(tabButtons)) {
      btn.classList.toggle("active", k === activeSlot);
    }
    renderPyqBanner();
  }

  const copyBtn = h("button", {
    type: "button",
    class: "btn primary",
    onclick: async () => {
      const text = pre.textContent;
      try {
        await navigator.clipboard.writeText(text);
        toast.textContent = "Copied! Paste directly into Gemini.";
      } catch {
        const range = document.createRange();
        range.selectNodeContents(pre);
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
        toast.textContent = "Selected — press Ctrl+C to copy.";
      }
    }
  }, icon("copy", 15), "Copy prompt");

  const tabs = h("div", { class: "seg-tabs", role: "tablist" },
    SLOTS.map(s => {
      const b = h("button", {
        type: "button",
        role: "tab",
        class: "seg-tab" + (s.key === activeSlot ? " active" : ""),
        onclick: () => { activeSlot = s.key; redraw(); }
      }, s.label);
      tabButtons[s.key] = b;
      return b;
    })
  );

  const togglePill = (group, value, label, current, onChange) =>
    h("label", { class: "radio-pill" },
      h("input", {
        type: "radio",
        name: group,
        value,
        checked: current === value,
        onchange: () => onChange(value)
      }),
      h("span", null, label)
    );

  const controls = h("div", { class: "prompt-controls" },
    h("div", { class: "ctrl-group" },
      h("span", { class: "ctrl-label" }, "Output"),
      togglePill("out", "pdf", "PDF file", outputMode, (v) => { outputMode = v; store.updatePrefs({ output: v }); redraw(); }),
      togglePill("out", "chat", "Markdown reply", outputMode, (v) => { outputMode = v; store.updatePrefs({ output: v }); redraw(); })
    ),
    h("div", { class: "ctrl-group" },
      h("span", { class: "ctrl-label" }, "Math"),
      togglePill("math", "latex", "Typeset LaTeX", mathMode, (v) => { mathMode = v; store.updatePrefs({ math: v }); redraw(); }),
      togglePill("math", "plain", "Plain Unicode", mathMode, (v) => { mathMode = v; store.updatePrefs({ math: v }); redraw(); })
    ),
    metaCount
  );

  const backdrop = h("div", {
    class: "modal-backdrop",
    onclick: (e) => { if (e.target === backdrop) close(); }
  },
    h("div", { class: "modal modal-lg", role: "dialog", "aria-modal": "true", "aria-label": "AI Study Prompt" },
      h("div", { class: "modal-head" },
        h("div", null,
          h("span", { class: "eyebrow mono" }, `${codeOf(chapter.id)} · ${subj ? subj.name : ""}`),
          h("h2", null, chapter.title)
        ),
        h("button", { type: "button", class: "icon-btn", "aria-label": "Close", onclick: close }, icon("x", 18))
      ),
      h("div", { class: "modal-body" },
        tabs,
        pyqBanner,
        controls,
        pre
      ),
      h("div", { class: "modal-foot" },
        h("div", { class: "foot-left" },
          copyBtn,
          extLink(GEMINI_URL, { class: "btn" }, "Open Gemini", icon("external", 14)),
          extLink(driveUrl, { class: "btn btn-subtle", title: chapterFolder.name || "Open chapter Drive folder" }, icon("folder", 14), "Chapter folder")
        ),
        toast
      )
    )
  );

  redraw();
  document.body.append(backdrop);
  document.addEventListener("keydown", onKey);
  copyBtn.focus();
}
