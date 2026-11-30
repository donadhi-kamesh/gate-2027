import "./styles.css";
import { loadSyllabusData } from "./syllabus.js";
import { store } from "./storage.js";
import { renderTracker } from "./ui/tracker.js";
import { renderChapter } from "./ui/chapter.js";
import { updateHeaderLive } from "./ui/header.js";
import { onAuthError, lastAuthError } from "./firebase.js";
import { openAuthModal } from "./ui/authModal.js";

const appEl = document.getElementById("app");
let chapters = {};
let dataLoaded = false;
let lastRoute = "";

function parseHash() {
  const hash = (window.location.hash || "").replace(/^#/, "");
  const m = hash.match(/^c-([a-z]+\d+)(?:-(notes|revision|practice|pyq))?$/);
  if (m) return { view: "chapter", chapterId: m[1], slotKey: m[2] || "notes" };
  return { view: "tracker" };
}

function render(preserveScroll = false) {
  if (!dataLoaded) return;
  const y = window.scrollY;
  const route = parseHash();
  const routeKey = route.view === "chapter" ? `c-${route.chapterId}` : "tracker";
  const sameChapter = routeKey === lastRoute && route.view === "chapter";

  const viewNode = route.view === "chapter"
    ? renderChapter(chapters, route.chapterId, route.slotKey, () => render(true))
    : renderTracker(chapters, () => render(true));

  appEl.replaceChildren(viewNode);

  if (preserveScroll) {
    window.scrollTo(0, y);
  } else if (!sameChapter) {
    window.scrollTo(0, 0);
  }
  lastRoute = routeKey;
}

store.subscribe((scope) => {
  if (scope === "sync") {
    updateHeaderLive();
    return;
  }
  // Avoid disrupting active typing or open modals
  const active = document.activeElement;
  const typing = active && (active.tagName === "INPUT" || active.tagName === "TEXTAREA");
  if (typing && scope !== "auth") {
    updateHeaderLive();
    return;
  }
  if (document.querySelector(".modal-backdrop") && scope !== "auth") {
    updateHeaderLive();
    return;
  }
  render(true);
});

window.addEventListener("hashchange", () => render(false));

async function boot() {
  store.init();
  onAuthError(() => {
    if (dataLoaded) openAuthModal();
  });
  const data = await loadSyllabusData();
  chapters = data.chapters;
  dataLoaded = true;
  render(false);
  if (lastAuthError) openAuthModal();
}

boot();
