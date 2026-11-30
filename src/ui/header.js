import { h, extLink, icon } from "../dom.js";
import { store } from "../storage.js";
import { getRootDriveFolderUrl } from "../drive.js";
import { openAuthModal } from "./authModal.js";

function userDisplayName(user) {
  if (!user) return "Sign in";
  return user.displayName
    ? user.displayName.split(" ")[0]
    : (user.email || "Account").split("@")[0];
}

export function renderHeader() {
  const user = store.user;

  return h("header", { class: "topbar" },
    h("div", { class: "topbar-inner" },
      h("a", { class: "brand", href: "#" },
        h("span", { class: "brand-mark" }, "EC"),
        h("span", { class: "brand-title" }, "GATE EC 2027")
      ),
      h("div", { class: "topbar-actions" },
        extLink(getRootDriveFolderUrl(store.progress.driveFolders), {
          class: "btn btn-ghost",
          title: "Open GATE EC 2027 Google Drive folder"
        }, icon("folder", 15), h("span", null, "Drive")),
        h("button", {
          type: "button",
          class: "btn btn-account",
          onclick: () => openAuthModal(),
          title: store.syncMessage
        },
          h("span", { class: "sync-dot " + store.syncState, id: "sync-dot" }),
          h("span", { id: "sync-label" }, userDisplayName(user))
        )
      )
    )
  );
}

export function updateHeaderLive() {
  const dot = document.getElementById("sync-dot");
  if (dot) dot.className = "sync-dot " + store.syncState;
  const label = document.getElementById("sync-label");
  if (label) label.textContent = userDisplayName(store.user);
}
