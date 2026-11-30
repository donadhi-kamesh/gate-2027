import { h, extLink, icon } from "../dom.js";
import {
  ALL_CHAPTER_IDS, TICKS, SLOTS, SUBJECTS,
  subjectIdOf, subjectOf, codeOf, phaseOf
} from "../syllabus.js";
import { parseDriveUrl, getChapterDriveFolder } from "../drive.js";
import { store } from "../storage.js";
import { renderHeader, updateHeaderLive } from "./header.js";
import { openPromptModal } from "./promptModal.js";

function formatDate(ts) {
  if (!ts) return "";
  try {
    return new Date(ts).toLocaleDateString(undefined, { day: "numeric", month: "short" });
  } catch {
    return "";
  }
}

export function renderChapter(chapters, chapterId, slotKey, onRefresh) {
  const ch = chapters[chapterId];
  if (!ch) {
    return h("div", { class: "page" },
      renderHeader(),
      h("main", { class: "container" },
        h("div", { class: "card empty-search" },
          h("p", null, "Chapter not found."),
          h("a", { class: "btn", href: "#" }, icon("arrowLeft", 15), "Back to all chapters")
        )
      )
    );
  }

  const activeSlot = SLOTS.some(s => s.key === slotKey) ? slotKey : "notes";
  const sid = subjectIdOf(chapterId);
  const subj = subjectOf(chapterId);
  const phase = phaseOf(chapterId);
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

  // Top nav bar: breadcrumb + prev/next
  const navBar = h("div", { class: "chapter-nav" },
    h("a", { class: "back-link", href: "#" }, icon("arrowLeft", 15), "All chapters"),
    h("div", { class: "prev-next" },
      prevId ? h("a", { class: "btn btn-subtle small", href: `#c-${prevId}` }, icon("arrowLeft", 14), codeOf(prevId)) : null,
      nextId ? h("a", { class: "btn btn-subtle small", href: `#c-${nextId}` }, codeOf(nextId), icon("arrowRight", 14)) : null
    )
  );

  // Header card
  const pyqLinks = ch.pyq && ch.pyq.length
    ? ch.pyq.map(p => extLink(p.url, { class: "btn btn-subtle small" }, icon("book", 14), p.label, icon("external", 12)))
    : [extLink(examSideFallback, { class: "btn btn-subtle small" }, icon("book", 14), "ExamSide PYQs", icon("external", 12))];

  const headCard = h("section", { class: "card chapter-head-card" },
    h("div", { class: "chapter-badges" },
      h("span", { class: "code-tag mono" }, codeOf(chapterId)),
      h("span", { class: "muted small" }, subj ? subj.name : ""),
      phase ? h("span", { class: "muted small hide-xs" }, `· ${phase.name}`) : null,
      ch.new2027 ? h("span", { class: "tag tag-warm" }, "New in 2027") : null,
      ch.priority === "high" ? h("span", { class: "tag tag-accent" }, "High priority") : null
    ),
    h("h1", { class: "chapter-title" }, ch.title),
    ch.syllabus ? h("p", { class: "syllabus-line" }, ch.syllabus) : null,
    h("div", { class: "chapter-controls" },
      h("div", { class: "tick-row" },
        TICKS.map(t => {
          const pressed = store.isTicked(chapterId, t.key);
          return h("button", {
            type: "button",
            class: "tick-btn" + (pressed ? " on" : ""),
            "aria-pressed": String(pressed),
            onclick: (e) => {
              const next = store.toggleTick(chapterId, t.key);
              e.currentTarget.setAttribute("aria-pressed", String(next));
              e.currentTarget.classList.toggle("on", next);
              updateHeaderLive();
            }
          }, h("span", { class: "tick-dot" }, icon("check", 13)), t.label);
        })
      ),
      h("div", { class: "quick-links" },
        extLink(driveFolderUrl, { class: "btn btn-subtle small", title: driveFolderPath }, icon("folder", 14), "Chapter Drive folder", icon("external", 12)),
        ...pyqLinks
      )
    ),
    ch.pyqTip ? h("p", { class: "pyq-note small" }, h("strong", null, "PYQ note: "), ch.pyqTip) : null
  );

  // Collapsible Subtopics Checklist (minimal & tucked neatly)
  const subs = ch.subtopics || [];
  const subDoneCount = store.getSubtopicCount(chapterId);
  const subCountEl = h("span", { class: "mono small muted" }, `${subDoneCount}/${subs.length} covered`);

  const subtopicsCard = subs.length
    ? h("details", { class: "card subtopics-card" },
        h("summary", { class: "subtopics-head" },
          icon("chevronRight", 16),
          h("span", { class: "subtopics-title" }, "Syllabus subtopics checklist"),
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
                  subCountEl.textContent = `${store.getSubtopicCount(chapterId)}/${subs.length} covered`;
                }
              }),
              h("span", null, topic)
            );
          })
        )
      )
    : null;

  // Materials Workspace: Left rail (4 slots) + Right panel (Google Drive link + preview)
  const rail = h("nav", { class: "slot-rail", "aria-label": "Study materials" },
    h("div", { class: "rail-head" },
      h("h2", null, "Materials & Prompts"),
      h("span", { class: "muted small" }, "Saved in Google Drive")
    ),
    SLOTS.map(s => {
      const linked = chState.slots[s.key];
      const isCurrent = s.key === activeSlot;
      return h("div", { class: "slot-card" + (isCurrent ? " active" : "") },
        h("a", {
          href: `#c-${chapterId}-${s.key}`,
          class: "slot-main",
          "aria-current": isCurrent ? "page" : null
        },
          h("span", { class: "slot-name" }, s.label),
          linked && linked.url
            ? h("span", { class: "slot-status linked" }, icon("check", 12), "Linked in Drive")
            : h("span", { class: "slot-status" }, s.hint)
        ),
        h("button", {
          type: "button",
          class: "prompt-mini",
          title: `Open ${s.label} prompt`,
          onclick: () => openPromptModal(ch, s.key)
        }, icon("sparkles", 13), "Prompt")
      );
    })
  );

  const viewer = renderSlotPanel(ch, activeSlot, chState.slots[activeSlot], driveFolderUrl, driveFolderPath, onRefresh);

  // Compact personal scratchpad (optional notes saved to Firestore)
  const noteStatus = h("span", { class: "muted small" });
  let noteTimer = null;
  const noteArea = h("textarea", {
    class: "note-textarea",
    rows: "3",
    placeholder: "Optional quick notes for this chapter (weak concepts, page numbers, extra links)…",
    value: chState.note || "",
    oninput: (e) => {
      noteStatus.textContent = "Saving…";
      clearTimeout(noteTimer);
      noteTimer = setTimeout(() => {
        store.saveChapterNote(chapterId, e.target.value);
        noteStatus.textContent = "Saved";
      }, 500);
    }
  });

  const noteCard = h("section", { class: "card note-card" },
    h("div", { class: "note-head" },
      h("h2", null, "Quick notes"),
      noteStatus
    ),
    noteArea
  );

  return h("div", { class: "page" },
    renderHeader(),
    h("main", { class: "container chapter-container" },
      navBar,
      headCard,
      subtopicsCard,
      h("section", { class: "workspace" }, rail, viewer),
      noteCard
    )
  );
}

function renderSlotPanel(chapter, slotKey, linked, driveFolderUrl, driveFolderPath, onRefresh) {
  const slot = SLOTS.find(s => s.key === slotKey);
  const errorEl = h("p", { class: "form-error", hidden: true });

  const buildLinkForm = (initialUrl = "", initialLabel = "", onCancel = null) => {
    const urlInput = h("input", {
      type: "url",
      class: "input",
      placeholder: "Paste Google Drive file link…",
      value: initialUrl,
      required: true
    });
    const labelInput = h("input", {
      type: "text",
      class: "input input-label",
      placeholder: "Optional label (e.g. v1 PDF)",
      value: initialLabel
    });

    const form = h("form", {
      class: "link-form",
      onsubmit: (e) => {
        e.preventDefault();
        errorEl.hidden = true;
        const parsed = parseDriveUrl(urlInput.value);
        if (!parsed) {
          errorEl.textContent = "Please enter a valid Google Drive link or URL.";
          errorEl.hidden = false;
          return;
        }
        store.saveSlotLink(chapter.id, slotKey, {
          url: parsed.url,
          fileId: parsed.id,
          kind: parsed.kind,
          label: labelInput.value.trim() || `${codeOf(chapter.id)} · ${slot.label}`
        });
        onRefresh();
      }
    },
      h("div", { class: "link-inputs" }, urlInput, labelInput),
      h("div", { class: "link-form-actions" },
        h("button", { type: "submit", class: "btn primary" }, icon("link", 14), initialUrl ? "Update link" : "Attach Drive link"),
        onCancel ? h("button", { type: "button", class: "btn", onclick: onCancel }, "Cancel") : null
      ),
      errorEl
    );
    return form;
  };

  const panel = h("div", { class: "card viewer-card" });

  if (linked && linked.url) {
    const parsed = parseDriveUrl(linked.url);
    const previewUrl = parsed ? parsed.previewUrl : null;
    const editHost = h("div", { class: "edit-link-box", hidden: true });

    const head = h("div", { class: "viewer-head" },
      h("div", { class: "viewer-title" },
        h("h2", null, slot.label),
        h("small", { class: "muted" },
          (linked.label || "Linked file") + (linked.updatedAt ? ` · linked ${formatDate(linked.updatedAt)}` : "")
        )
      ),
      h("div", { class: "viewer-actions" },
        h("button", { type: "button", class: "btn btn-subtle small", onclick: () => openPromptModal(chapter, slotKey) }, icon("sparkles", 14), "Prompt"),
        extLink(linked.url, { class: "btn btn-subtle small" }, "Open in Drive", icon("external", 13)),
        h("button", {
          type: "button",
          class: "btn btn-subtle small",
          onclick: () => {
            if (!editHost.hidden) { editHost.hidden = true; return; }
            editHost.replaceChildren(buildLinkForm(linked.url, linked.label || "", () => { editHost.hidden = true; }));
            editHost.hidden = false;
          }
        }, "Edit link"),
        h("button", {
          type: "button",
          class: "btn btn-subtle danger-text small",
          title: "Unlink file",
          onclick: () => {
            store.removeSlotLink(chapter.id, slotKey);
            onRefresh();
          }
        }, icon("trash", 14))
      )
    );

    const body = previewUrl
      ? h("div", { class: "pdf-frame-wrap" },
          h("iframe", {
            class: "pdf-frame",
            src: previewUrl,
            title: `${slot.label} preview for ${chapter.title}`,
            allow: "autoplay"
          }),
          h("div", { class: "frame-hint muted small" },
            "If Google Drive asks for access, make sure you're signed into your Google account in this browser or ",
            extLink(linked.url, { class: "inline-link" }, "open the file directly in Drive"),
            "."
          )
        )
      : h("div", { class: "viewer-empty" },
          icon("fileText", 28),
          h("p", null, "This link is attached and ready to open."),
          extLink(linked.url, { class: "btn primary" }, "Open linked file", icon("external", 14))
        );

    panel.append(head, editHost, body);
  } else {
    const head = h("div", { class: "viewer-head" },
      h("div", { class: "viewer-title" },
        h("h2", null, slot.label),
        h("small", { class: "muted" }, slot.hint)
      ),
      h("div", { class: "viewer-actions" },
        h("button", { type: "button", class: "btn primary small", onclick: () => openPromptModal(chapter, slotKey) }, icon("sparkles", 14), "Open prompt")
      )
    );

    const empty = h("div", { class: "viewer-empty" },
      h("ol", { class: "steps-list" },
        h("li", null,
          h("strong", null, "Copy the balanced prompt"),
          " and paste it into Gemini to generate a clean, focused PDF."
        ),
        h("li", null,
          h("strong", null, "Save the PDF in this chapter's Drive folder: "),
          extLink(driveFolderUrl, { class: "inline-link" }, `${driveFolderPath} ↗`)
        ),
        h("li", null,
          h("strong", null, "Paste the Google Drive link below"),
          " — it saves to Firebase and previews right inside this space."
        )
      ),
      buildLinkForm()
    );

    panel.append(head, empty);
  }

  return panel;
}
