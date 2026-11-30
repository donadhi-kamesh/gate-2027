import { h, extLink, icon } from "../dom.js";
import {
  ALL_CHAPTER_IDS, TICKS, SLOTS, SUBJECTS, GEMINI_URL,
  subjectIdOf, subjectOf, codeOf
} from "../syllabus.js";
import { parseDriveUrl, getChapterDriveFolder } from "../drive.js";
import { buildPrompt } from "../prompts.js";
import { store } from "../storage.js";
import { renderHeader } from "./header.js";
import { openPromptModal } from "./promptModal.js";

function formatDate(ts) {
  if (!ts) return "";
  try {
    return new Date(ts).toLocaleDateString(undefined, { day: "numeric", month: "short" });
  } catch {
    return "";
  }
}

/**
 * Clean guided modal for adding or updating a PDF link for one of the 4 slots.
 * Keeps clear step-by-step instructions right inside the Add flow.
 */
function openAddPdfModal(chapter, slotKey, existingLink, driveFolderUrl, driveFolderPath, onSaved) {
  const prev = document.querySelector(".modal-backdrop");
  if (prev) prev.remove();

  const slot = SLOTS.find(s => s.key === slotKey);
  const isEdit = Boolean(existingLink && existingLink.url);

  const close = () => {
    backdrop.remove();
    document.removeEventListener("keydown", onKey);
  };
  const onKey = (e) => { if (e.key === "Escape") close(); };

  const copyToast = h("span", { class: "copy-toast", "aria-live": "polite" });
  const errorEl = h("p", { class: "form-error", hidden: true });

  const copyQuickPrompt = async () => {
    const promptText = buildPrompt(chapter, slotKey, {
      math: store.prefs.math || "latex",
      output: store.prefs.output || "pdf"
    });
    try {
      await navigator.clipboard.writeText(promptText);
      copyToast.textContent = "Prompt copied!";
    } catch {
      close();
      openPromptModal(chapter, slotKey);
    }
  };

  const urlInput = h("input", {
    type: "url",
    class: "input",
    placeholder: "https://drive.google.com/file/d/…",
    value: existingLink ? existingLink.url : "",
    required: true
  });

  const labelInput = h("input", {
    type: "text",
    class: "input",
    placeholder: `Optional name (default: ${codeOf(chapter.id)} · ${slot.label})`,
    value: existingLink ? (existingLink.label || "") : ""
  });

  const form = h("form", {
    class: "add-pdf-form",
    onsubmit: (e) => {
      e.preventDefault();
      errorEl.hidden = true;
      const parsed = parseDriveUrl(urlInput.value);
      if (!parsed) {
        errorEl.textContent = "Please paste a valid Google Drive or PDF link.";
        errorEl.hidden = false;
        return;
      }
      store.saveSlotLink(chapter.id, slotKey, {
        url: parsed.url,
        fileId: parsed.id,
        kind: parsed.kind,
        label: labelInput.value.trim() || `${codeOf(chapter.id)} · ${slot.label}`
      });
      close();
      onSaved();
    }
  },
    h("label", { class: "field" },
      h("span", null, "Google Drive PDF link"),
      urlInput
    ),
    h("label", { class: "field" },
      h("span", null, "Label ", h("span", { class: "muted" }, "(optional)")),
      labelInput
    ),
    errorEl,
    h("div", { class: "modal-actions" },
      h("button", { type: "button", class: "btn", onclick: close }, "Cancel"),
      h("button", { type: "submit", class: "btn primary" }, icon("link", 14), isEdit ? "Save changes" : "Save PDF link")
    )
  );

  const stepsBox = h("div", { class: "guide-box" },
    h("div", { class: "guide-step" },
      h("span", { class: "step-num mono" }, "1"),
      h("div", { class: "step-body" },
        h("strong", null, "Generate the PDF in Gemini"),
        h("p", { class: "muted small" },
          slotKey === "pyq"
            ? "Copy the prompt (Gemini searches real GATE EC PYQs itself) and paste it in Gemini."
            : "Copy the tailored prompt for this chapter and paste it in Gemini to create a clean PDF."
        ),
        h("div", { class: "step-btns" },
          h("button", { type: "button", class: "btn small primary", onclick: copyQuickPrompt }, icon("copy", 13), "Copy prompt"),
          h("button", {
            type: "button",
            class: "btn small",
            onclick: () => { close(); openPromptModal(chapter, slotKey); }
          }, "View prompt"),
          extLink(GEMINI_URL, { class: "btn small btn-ghost" }, "Open Gemini", icon("external", 12)),
          copyToast
        )
      )
    ),
    h("div", { class: "guide-step" },
      h("span", { class: "step-num mono" }, "2"),
      h("div", { class: "step-body" },
        h("strong", null, "Upload to this chapter's Google Drive folder"),
        h("p", { class: "muted small" }, driveFolderPath),
        h("div", { class: "step-btns" },
          extLink(driveFolderUrl, { class: "btn small" }, icon("folder", 13), "Open Drive folder", icon("external", 12))
        )
      )
    ),
    h("div", { class: "guide-step" },
      h("span", { class: "step-num mono" }, "3"),
      h("div", { class: "step-body" },
        h("strong", null, "Copy link from Drive & paste below"),
        h("p", { class: "muted small" }, "Right-click the PDF in Drive → Share → Copy link, then paste it here.")
      )
    )
  );

  const backdrop = h("div", {
    class: "modal-backdrop",
    onclick: (e) => { if (e.target === backdrop) close(); }
  },
    h("div", { class: "modal modal-md", role: "dialog", "aria-modal": "true", "aria-label": `${isEdit ? "Edit" : "Add"} ${slot.label}` },
      h("div", { class: "modal-head" },
        h("div", null,
          h("span", { class: "eyebrow mono" }, `${codeOf(chapter.id)} · ${slot.label}`),
          h("h2", null, isEdit ? `Update ${slot.label} PDF` : `Add ${slot.label} PDF`)
        ),
        h("button", { type: "button", class: "icon-btn", "aria-label": "Close", onclick: close }, icon("x", 18))
      ),
      h("div", { class: "modal-body" },
        stepsBox,
        form
      )
    )
  );

  document.body.append(backdrop);
  document.addEventListener("keydown", onKey);
  urlInput.focus();
}

export function renderChapter(chapters, chapterId, onRefresh) {
  const ch = chapters[chapterId];
  if (!ch) {
    return h("div", { class: "page" },
      renderHeader(),
      h("main", { class: "container" },
        h("div", { class: "empty-box" },
          h("p", { class: "muted" }, "Chapter not found."),
          h("a", { class: "btn", href: "#" }, icon("arrowLeft", 15), "Back to all chapters")
        )
      )
    );
  }

  const sid = subjectIdOf(chapterId);
  const subj = subjectOf(chapterId);
  const idx = ALL_CHAPTER_IDS.indexOf(chapterId);
  const prevId = idx > 0 ? ALL_CHAPTER_IDS[idx - 1] : null;
  const nextId = idx >= 0 && idx < ALL_CHAPTER_IDS.length - 1 ? ALL_CHAPTER_IDS[idx + 1] : null;

  const chState = store.getChapterState(chapterId);
  const chapterFolder = getChapterDriveFolder(chapterId, store.progress.driveFolders);
  const driveFolderUrl = chapterFolder.url;
  const driveFolderPath = chapterFolder.name
    ? `GATE EC 2027 / ${subj ? subj.driveFolder : "Drive"} / ${chapterFolder.name}`
    : `GATE EC 2027 / ${subj ? subj.driveFolder : "Drive"}`;
  const examSideFallback = `https://questions.examside.com/past-years/gate/gate-ece/${SUBJECTS[sid].examside}`;

  const pyqLinks = ch.pyq && ch.pyq.length
    ? ch.pyq.map(p => extLink(p.url, { class: "btn btn-ghost small" }, icon("book", 14), p.label, icon("external", 12)))
    : [extLink(examSideFallback, { class: "btn btn-ghost small" }, icon("book", 14), "ExamSide PYQs", icon("external", 12))];

  // Breadcrumb + prev/next
  const navBar = h("div", { class: "chapter-nav" },
    h("a", { class: "back-link", href: "#" }, icon("arrowLeft", 15), "All chapters"),
    h("div", { class: "prev-next" },
      prevId ? h("a", { class: "btn btn-ghost small", href: `#c-${prevId}` }, icon("arrowLeft", 14), codeOf(prevId)) : null,
      nextId ? h("a", { class: "btn btn-ghost small", href: `#c-${nextId}` }, codeOf(nextId), icon("arrowRight", 14)) : null
    )
  );

  // Clean chapter header
  const headSection = h("section", { class: "chapter-header" },
    h("div", { class: "chapter-meta-row" },
      h("span", { class: "code-pill mono" }, codeOf(chapterId)),
      h("span", { class: "muted small" }, subj ? subj.name : ""),
      ch.new2027 ? h("span", { class: "badge badge-warm" }, "New 2027") : null,
      ch.priority === "high" ? h("span", { class: "badge badge-accent" }, "High priority") : null
    ),
    h("h1", { class: "chapter-title" }, ch.title),
    ch.syllabus ? h("p", { class: "syllabus-line" }, ch.syllabus) : null,
    h("div", { class: "chapter-bar" },
      h("div", { class: "tick-row" },
        TICKS.map(t => {
          const pressed = store.isTicked(chapterId, t.key);
          return h("button", {
            type: "button",
            class: "tick-btn" + (pressed ? " on" : ""),
            "aria-pressed": String(pressed),
            onclick: () => {
              store.toggleTick(chapterId, t.key);
              onRefresh();
            }
          }, h("span", { class: "tick-dot" }, icon("check", 13)), t.label);
        })
      ),
      h("div", { class: "quick-links" },
        extLink(driveFolderUrl, { class: "btn btn-ghost small", title: driveFolderPath }, icon("folder", 14), "Drive folder", icon("external", 12)),
        ...pyqLinks
      )
    )
  );

  // 4 Simple, Direct Material Cards (Open PDF in new tab, or + Add PDF with instructions)
  const pdfGrid = h("section", { class: "pdf-section" },
    h("div", { class: "section-head" },
      h("h2", null, "Study PDFs"),
      h("span", { class: "muted small" }, "Opens directly in a new tab")
    ),
    h("div", { class: "pdf-grid" },
      SLOTS.map(slot => {
        const linked = chState.slots[slot.key];
        const hasPdf = Boolean(linked && linked.url);

        if (hasPdf) {
          return h("div", { class: "pdf-card is-ready" },
            h("div", { class: "pdf-card-top" },
              h("div", { class: "pdf-card-title" },
                h("strong", null, slot.label),
                h("span", { class: "status-chip ready" }, icon("check", 12), "Added")
              ),
              h("p", { class: "muted small pdf-card-desc" },
                (linked.label || slot.hint) + (linked.updatedAt ? ` · ${formatDate(linked.updatedAt)}` : "")
              )
            ),
            h("div", { class: "pdf-card-actions" },
              extLink(linked.url, { class: "btn primary pdf-main-btn" },
                icon("fileText", 15),
                "Open PDF",
                icon("external", 13)
              ),
              h("div", { class: "pdf-sub-actions" },
                h("button", {
                  type: "button",
                  class: "text-action",
                  onclick: () => openPromptModal(ch, slot.key)
                }, "Prompt"),
                h("span", { class: "dot-sep" }, "·"),
                h("button", {
                  type: "button",
                  class: "text-action",
                  onclick: () => openAddPdfModal(ch, slot.key, linked, driveFolderUrl, driveFolderPath, onRefresh)
                }, "Edit link"),
                h("span", { class: "dot-sep" }, "·"),
                h("button", {
                  type: "button",
                  class: "text-action danger-link",
                  onclick: () => {
                    store.removeSlotLink(chapterId, slot.key);
                    onRefresh();
                  }
                }, "Remove")
              )
            )
          );
        }

        return h("div", { class: "pdf-card" },
          h("div", { class: "pdf-card-top" },
            h("div", { class: "pdf-card-title" },
              h("strong", null, slot.label),
              h("span", { class: "status-chip" }, "Not added")
            ),
            h("p", { class: "muted small pdf-card-desc" }, slot.hint)
          ),
          h("div", { class: "pdf-card-actions" },
            h("button", {
              type: "button",
              class: "btn pdf-main-btn",
              onclick: () => openAddPdfModal(ch, slot.key, null, driveFolderUrl, driveFolderPath, onRefresh)
            }, icon("link", 15), "+ Add PDF"),
            h("div", { class: "pdf-sub-actions" },
              h("button", {
                type: "button",
                class: "text-action",
                onclick: () => openPromptModal(ch, slot.key)
              }, icon("sparkles", 12), "View / Copy prompt")
            )
          )
        );
      })
    )
  );

  // Collapsible Subtopics Checklist
  const subs = ch.subtopics || [];
  const subCountEl = h("span", { class: "mono small muted" }, `${store.getSubtopicCount(chapterId)}/${subs.length}`);

  const subtopicsSection = subs.length
    ? h("details", { class: "collapse-card" },
        h("summary", { class: "collapse-head" },
          icon("chevronRight", 16),
          h("span", { class: "collapse-title" }, "Syllabus subtopics"),
          subCountEl
        ),
        h("div", { class: "subtopics-grid" },
          subs.map((topic, i) => {
            const checked = store.isSubtopicDone(chapterId, i);
            return h("label", { class: "subtopic-item" + (checked ? " checked" : "") },
              h("input", {
                type: "checkbox",
                checked,
                onchange: (e) => {
                  store.toggleSubtopic(chapterId, i);
                  e.target.closest(".subtopic-item")?.classList.toggle("checked", e.target.checked);
                  subCountEl.textContent = `${store.getSubtopicCount(chapterId)}/${subs.length}`;
                }
              }),
              h("span", null, topic)
            );
          })
        )
      )
    : null;

  // Compact collapsible Quick Notes
  const noteStatus = h("span", { class: "muted small" });
  let noteTimer = null;
  const noteSection = h("details", { class: "collapse-card", open: Boolean(chState.note) },
    h("summary", { class: "collapse-head" },
      icon("chevronRight", 16),
      h("span", { class: "collapse-title" }, "Quick notes"),
      noteStatus
    ),
    h("div", { class: "note-body" },
      h("textarea", {
        class: "note-textarea",
        rows: "3",
        placeholder: "Weak areas, reminders, or extra links for this chapter…",
        value: chState.note || "",
        oninput: (e) => {
          noteStatus.textContent = "Saving…";
          clearTimeout(noteTimer);
          noteTimer = setTimeout(() => {
            store.saveChapterNote(chapterId, e.target.value);
            noteStatus.textContent = "Saved";
          }, 500);
        }
      })
    )
  );

  return h("div", { class: "page" },
    renderHeader(),
    h("main", { class: "container chapter-container" },
      navBar,
      headSection,
      pdfGrid,
      subtopicsSection,
      noteSection
    )
  );
}
