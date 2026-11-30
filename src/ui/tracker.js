import { h, icon } from "../dom.js";
import {
  PHASES, ALL_CHAPTER_IDS, TICKS, SLOTS, EXAM_DATE,
  subjectOf, codeOf, phaseOf
} from "../syllabus.js";
import { store } from "../storage.js";
import { renderHeader, updateHeaderLive } from "./header.js";

function daysUntilExam() {
  const exam = new Date(`${EXAM_DATE}T09:00:00+05:30`);
  const diff = Math.ceil((exam.getTime() - Date.now()) / 86400000);
  return Math.max(0, diff);
}

let searchQuery = "";
let activeFilter = "all"; // "all" | "todo" | "high" | "new2027" | "done"

export function renderTracker(chapters, onRefresh) {
  const stats = store.getStats();
  const daysLeft = daysUntilExam();
  const nextId = ALL_CHAPTER_IDS.find(id => chapters[id] && !(store.isTicked(id, "learn") && store.isTicked(id, "pyq")));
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

  const nextCard = nextCh
    ? h("section", { class: "card hero-next" },
        h("div", { class: "hero-kicker" },
          h("span", { class: "pill pill-accent" }, "Up Next"),
          h("span", { class: "muted small" }, phaseOf(nextCh.id)?.name || "")
        ),
        h("h1", { class: "hero-title" },
          h("a", { href: `#c-${nextCh.id}` }, nextCh.title)
        ),
        h("p", { class: "muted small" }, `${codeOf(nextCh.id)} · ${subjectOf(nextCh.id)?.name || ""}`),
        h("div", { class: "hero-actions" },
          h("a", { class: "btn primary", href: `#c-${nextCh.id}` }, "Open chapter", icon("arrowRight", 15)),
          h("div", { class: "quick-ticks" },
            TICKS.map(t => {
              const pressed = store.isTicked(nextCh.id, t.key);
              return h("button", {
                type: "button",
                class: "tick-pill" + (pressed ? " on" : ""),
                "aria-pressed": String(pressed),
                onclick: () => {
                  store.toggleTick(nextCh.id, t.key);
                  onRefresh();
                }
              }, icon("check", 13), t.short);
            })
          )
        )
      )
    : h("section", { class: "card hero-next" },
        h("span", { class: "pill pill-accent" }, "All caught up"),
        h("h1", { class: "hero-title" }, "Syllabus complete!"),
        h("p", { class: "muted small" }, "All 74 chapters are learned and practised. Keep revising your formula sheets and mocks.")
      );

  const statsCard = h("section", { class: "card hero-stats" },
    h("div", { class: "stats-top" },
      h("div", null,
        h("span", { class: "eyebrow" }, "OVERALL PROGRESS"),
        h("div", { class: "big-pct mono" }, `${stats.percent}%`)
      ),
      h("div", { class: "countdown" },
        h("span", { class: "countdown-num mono" }, String(daysLeft)),
        h("span", { class: "muted small" }, "days to GATE")
      )
    ),
    h("div", { class: "progress-track" },
      h("div", { class: "progress-fill", style: `width:${stats.percent}%` })
    ),
    h("div", { class: "stat-grid" },
      h("div", { class: "stat-item" },
        h("span", { class: "mono stat-val" }, `${stats.learn}/${stats.totalChapters}`),
        h("span", { class: "muted small" }, "Learned")
      ),
      h("div", { class: "stat-item" },
        h("span", { class: "mono stat-val" }, `${stats.pyq}/${stats.totalChapters}`),
        h("span", { class: "muted small" }, "PYQs done")
      ),
      h("div", { class: "stat-item" },
        h("span", { class: "mono stat-val" }, `${stats.rev}/${stats.totalChapters}`),
        h("span", { class: "muted small" }, "Revised")
      )
    )
  );

  // Filter bar
  const filters = [
    { key: "all",     label: "All (74)" },
    { key: "todo",    label: "Remaining" },
    { key: "high",    label: "High priority" },
    { key: "new2027", label: "New in 2027" },
    { key: "done",    label: "Completed" }
  ];

  const searchInput = h("input", {
    type: "search",
    class: "search-input",
    placeholder: "Search chapters, subjects, or codes…",
    value: searchQuery,
    oninput: (e) => {
      searchQuery = e.target.value;
      renderPhasesInto(phasesHost);
    }
  });

  const allExpanded = openSet.size === PHASES.length;
  const expandToggle = h("button", {
    type: "button",
    class: "btn btn-subtle small",
    onclick: () => {
      const nextOpen = openSet.size === PHASES.length ? [0] : PHASES.map((_, i) => i);
      store.updatePrefs({ openPhases: nextOpen });
      onRefresh();
    }
  }, allExpanded ? "Collapse all" : "Expand all");

  const filterBar = h("div", { class: "toolbar" },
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
      expandToggle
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
      const phasePct = Math.round((phaseDone / phaseTotal) * 100);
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
          h("div", { class: "phase-title-wrap" },
            h("h2", null, phase.name),
            h("div", { class: "phase-bar-wrap" },
              h("div", { class: "phase-track" }, h("div", { class: "phase-fill", style: `width:${phasePct}%` })),
              h("span", { class: "mono small muted" }, `${phaseDone}/${phaseTotal}`)
            )
          )
        ),
        h("div", { class: "table-head" },
          h("span", null, "Code"),
          h("span", null, "Chapter"),
          h("span", { class: "col-center hide-sm" }, "Files"),
          TICKS.map(t => h("span", { class: "col-center" }, t.short))
        ),
        matched.map(ch => {
          const linked = store.getLinkedSlotCount(ch.id);
          const allDone = store.isChapterDone(ch.id);
          return h("div", { class: "chapter-row" + (allDone ? " is-done" : "") },
            h("span", { class: "code-tag mono" }, codeOf(ch.id)),
            h("a", { class: "chapter-link", href: `#c-${ch.id}` },
              h("span", { class: "chapter-name" }, ch.title),
              h("span", { class: "chapter-sub" },
                subjectOf(ch.id)?.name || "",
                ch.new2027 ? h("span", { class: "tag tag-warm" }, "New 2027") : null,
                ch.priority === "high" ? h("span", { class: "tag tag-subtle" }, "High") : null
              )
            ),
            h("span", { class: "files-badge mono hide-sm" + (linked ? " has" : "") }, `${linked}/${SLOTS.length}`),
            TICKS.map(t => {
              const pressed = store.isTicked(ch.id, t.key);
              return h("button", {
                type: "button",
                class: "tick-box",
                "aria-pressed": String(pressed),
                "aria-label": `${t.label}: ${ch.title}`,
                title: t.label,
                onclick: (e) => {
                  const next = store.toggleTick(ch.id, t.key);
                  e.currentTarget.setAttribute("aria-pressed", String(next));
                  updateHeaderLive();
                  // Update row done styling smoothly without jumping scroll
                  e.currentTarget.closest(".chapter-row")?.classList.toggle("is-done", store.isChapterDone(ch.id));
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
        h("div", { class: "empty-search card" },
          h("p", null, "No chapters match your filter."),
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
    h("main", { class: "container" },
      h("div", { class: "hero-grid" }, nextCard, statsCard),
      filterBar,
      phasesHost
    )
  );
}
