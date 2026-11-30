import { h, extLink, icon } from "../dom.js";
import {
  PHASES, ALL_CHAPTER_IDS, TICKS, SLOTS, EXAM_DATE,
  subjectOf, codeOf
} from "../syllabus.js";
import { getSubjectDriveFolderUrl } from "../drive.js";
import { store } from "../storage.js";
import { renderHeader } from "./header.js";

function daysUntilExam() {
  const exam = new Date(`${EXAM_DATE}T09:00:00+05:30`);
  return Math.max(0, Math.ceil((exam.getTime() - Date.now()) / 86400000));
}

let searchQuery = "";
let activeFilter = "all"; // "all" | "todo" | "high" | "new2027" | "done"

export function renderTracker(chapters, onRefresh) {
  const stats = store.getStats();
  const daysLeft = daysUntilExam();
  const nextId = ALL_CHAPTER_IDS.find(
    id => chapters[id] && !(store.isTicked(id, "learn") && store.isTicked(id, "pyq"))
  );
  const nextCh = nextId ? chapters[nextId] : null;
  const openSet = new Set(Array.isArray(store.prefs.openPhases) ? store.prefs.openPhases : [0]);

  function matchesFilter(ch) {
    if (!ch) return false;
    const done = store.isChapterDone(ch.id);
    if (activeFilter === "todo" && done) return false;
    if (activeFilter === "done" && !done) return false;
    if (activeFilter === "high" && ch.priority !== "high") return false;
    if (activeFilter === "new2027" && !ch.new2027) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const subj = subjectOf(ch.id);
      const hay = `${ch.id} ${ch.title} ${codeOf(ch.id)} ${subj ? subj.name : ""} ${ch.syllabus || ""}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  }

  // Single compact summary banner (no bloat)
  const summary = h("section", { class: "summary-bar" },
    h("div", { class: "summary-left" },
      nextCh
        ? [
            h("span", { class: "summary-label" }, "Next up"),
            h("a", { class: "summary-next", href: `#c-${nextCh.id}` },
              h("span", { class: "code-pill mono" }, codeOf(nextCh.id)),
              h("strong", null, nextCh.title),
              icon("arrowRight", 15)
            )
          ]
        : [
            h("span", { class: "summary-label" }, "Status"),
            h("strong", null, "All 74 chapters complete")
          ]
    ),
    h("div", { class: "summary-right" },
      h("div", { class: "summary-progress" },
        h("div", { class: "progress-meta" },
          h("span", { class: "mono strong" }, `${stats.percent}%`),
          h("span", { class: "muted small" }, `${stats.learn} learned · ${stats.pyq} PYQ · ${stats.rev} rev`)
        ),
        h("div", { class: "progress-track" },
          h("div", { class: "progress-fill", style: `width:${stats.percent}%` })
        )
      ),
      h("div", { class: "days-chip" },
        h("strong", { class: "mono" }, String(daysLeft)),
        h("span", { class: "small muted" }, "days left")
      )
    )
  );

  // Clean search & filter strip
  const filters = [
    { key: "all",     label: "All" },
    { key: "todo",    label: "Remaining" },
    { key: "high",    label: "High priority" },
    { key: "new2027", label: "New 2027" },
    { key: "done",    label: "Done" }
  ];

  const searchInput = h("input", {
    type: "search",
    class: "search-input",
    placeholder: "Search chapters, subjects, or codes (e.g. net1)…",
    value: searchQuery,
    oninput: (e) => {
      searchQuery = e.target.value;
      renderPhasesInto(phasesHost);
    }
  });

  const allExpanded = openSet.size === PHASES.length;
  const toolbar = h("div", { class: "toolbar" },
    h("div", { class: "search-wrap" }, icon("search", 15), searchInput),
    h("div", { class: "filter-row" },
      h("div", { class: "filter-chips" },
        filters.map(f =>
          h("button", {
            type: "button",
            class: "chip" + (activeFilter === f.key ? " active" : ""),
            onclick: () => {
              activeFilter = f.key;
              onRefresh();
            }
          }, f.label)
        )
      ),
      h("button", {
        type: "button",
        class: "btn btn-ghost small",
        onclick: () => {
          const nextOpen = allExpanded ? [0] : PHASES.map((_, i) => i);
          store.updatePrefs({ openPhases: nextOpen });
          onRefresh();
        }
      }, allExpanded ? "Collapse all" : "Expand all")
    )
  );

  const phasesHost = h("div", { class: "phases-list" });

  function renderPhasesInto(container) {
    const isFiltering = Boolean(searchQuery.trim()) || activeFilter !== "all";
    const cards = [];

    PHASES.forEach((phase, pi) => {
      const matched = phase.items.map(id => chapters[id]).filter(matchesFilter);
      if (isFiltering && matched.length === 0) return;

      const phaseTotal = phase.items.length;
      const phaseDone = phase.items.filter(id => store.isChapterDone(id)).length;
      const isOpen = isFiltering || openSet.has(pi);

      const det = h("details", {
        class: "phase-card",
        open: isOpen,
        ontoggle: (e) => {
          if (isFiltering) return;
          if (e.target.open) openSet.add(pi);
          else openSet.delete(pi);
          store.updatePrefs({ openPhases: [...openSet] });
        }
      },
        h("summary", { class: "phase-head" },
          icon("chevronRight", 16),
          h("h2", null, phase.name),
          extLink(getSubjectDriveFolderUrl(phase.id, store.progress.driveFolders), {
            class: "phase-drive small",
            title: `Open ${phase.name} folder in Google Drive`,
            onclick: (e) => e.stopPropagation()
          }, icon("folder", 13), "Drive"),
          h("span", { class: "mono small muted" }, `${phaseDone}/${phaseTotal}`)
        ),
        h("div", { class: "table-head" },
          h("span", null, "Code"),
          h("span", null, "Chapter"),
          h("span", { class: "col-center hide-sm" }, "PDFs"),
          TICKS.map(t => h("span", { class: "col-center" }, t.short))
        ),
        matched.map(ch => {
          const linked = store.getLinkedSlotCount(ch.id);
          const allDone = store.isChapterDone(ch.id);
          return h("div", { class: "chapter-row" + (allDone ? " is-done" : "") },
            h("span", { class: "code-pill mono" }, codeOf(ch.id)),
            h("a", { class: "chapter-link", href: `#c-${ch.id}` },
              h("span", { class: "chapter-name" },
                ch.title,
                ch.new2027 ? h("span", { class: "badge badge-warm" }, "New 2027") : null,
                ch.priority === "high" ? h("span", { class: "badge badge-soft" }, "High") : null
              )
            ),
            h("span", { class: "pdfs-count mono hide-sm" + (linked ? " has" : "") }, `${linked}/${SLOTS.length}`),
            TICKS.map(t => {
              const pressed = store.isTicked(ch.id, t.key);
              return h("button", {
                type: "button",
                class: "tick-box",
                "aria-pressed": String(pressed),
                "aria-label": `${t.label}: ${ch.title}`,
                title: t.label,
                onclick: () => {
                  store.toggleTick(ch.id, t.key);
                  onRefresh();
                }
              }, icon("check", 14));
            })
          );
        })
      );
      cards.push(det);
    });

    if (cards.length === 0) {
      container.replaceChildren(
        h("div", { class: "empty-box" },
          h("p", { class: "muted" }, "No chapters match your filter."),
          h("button", {
            type: "button",
            class: "btn",
            onclick: () => { searchQuery = ""; activeFilter = "all"; onRefresh(); }
          }, "Reset filters")
        )
      );
    } else {
      container.replaceChildren(...cards);
    }
  }

  renderPhasesInto(phasesHost);

  return h("div", { class: "page" },
    renderHeader(),
    h("main", { class: "container" }, summary, toolbar, phasesHost)
  );
}
