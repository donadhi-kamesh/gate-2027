import { h, extLink, icon } from "../dom.js";
import { store } from "../storage.js";
import { getRootDriveFolderUrl } from "../drive.js";
import { openAuthModal } from "./authModal.js";

export function renderHeader() {
  const stats = store.getStats();
  const user = store.user;
  const userLabel = user
    ? (user.displayName ? user.displayName.split(" ")[0] : (user.email || "Account").split("@")[0])
    : "Sign in";

  return h("header", { class: "topbar" },
    h("div", { class: "topbar-inner" },
      h("a", { class: "brand", href: "#" },
        h("span", { class: "brand-mark" }, "EC"),
        h("span", { class: "brand-text" },
          h("strong", null, "GATE EC 2027"),
          h("small", null, "Study Planner")
        )
      ),
      h("div", { class: "topbar-progress", title: `${stats.completedChapters} of ${stats.totalChapters} chapters fully done` },
        h("div", { class: "mini-track" },
          h("div", { class: "mini-fill", id: "top-fill", style: `width:${stats.percent}%` })
        ),
        h("span", { class: "mono small", id: "top-pct" }, `${stats.percent}%`)
      ),
      h("div", { class: "topbar-actions" },
        extLink(getRootDriveFolderUrl(store.progress.driveFolders), {
          class: "btn btn-subtle",
          title: "Open your organized GATE EC 2027 Google Drive folder"
        }, icon("folder", 15), h("span", { class: "hide-xs" }, "Drive")),
        h("button", {
          type: "button",
          class: "btn sync-btn",
          onclick: () => openAuthModal(),
          title: store.syncMessage
        },
          h("span", { class: "sync-dot " + store.syncState, id: "sync-dot" }),
          h("span", { id: "sync-label" }, user ? userLabel : "Sign in")
        )
      )
    )
  );
}

export function updateHeaderLive() {
  const stats = store.getStats();
  const fill = document.getElementById("top-fill");
  const pct = document.getElementById("top-pct");
  if (fill) fill.style.width = `${stats.percent}%`;
  if (pct) pct.textContent = `${stats.percent}%`;
  const dot = document.getElementById("sync-dot");
  if (dot) dot.className = "sync-dot " + store.syncState;
  const label = document.getElementById("sync-label");
  if (label) {
    label.textContent = store.user
      ? (store.user.displayName ? store.user.displayName.split(" ")[0] : (store.user.email || "Account").split("@")[0])
      : "Sign in";
  }
}
