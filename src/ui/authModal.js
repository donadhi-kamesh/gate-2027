import { h, icon } from "../dom.js";
import { loginWithGoogle, loginWithEmail, signupWithEmail, logout, lastAuthError, clearAuthError } from "../firebase.js";
import { store } from "../storage.js";

function friendlyAuthError(err) {
  const code = err && err.code ? err.code : "";
  if (code.includes("popup-closed-by-user")) return "Sign-in popup was closed.";
  if (code.includes("popup-blocked")) return "Popup was blocked — redirecting to Google Sign-In instead…";
  if (code.includes("unauthorized-domain")) return "This domain isn't authorized in Firebase Auth yet. Add it under Firebase Console → Authentication → Settings → Authorized domains.";
  if (code.includes("invalid-credential") || code.includes("wrong-password")) return "Incorrect email or password.";
  if (code.includes("user-not-found")) return "No account found for that email. Try Create account instead.";
  if (code.includes("email-already-in-use")) return "An account already exists with this email. Sign in instead.";
  if (code.includes("weak-password")) return "Password must be at least 6 characters.";
  if (code.includes("operation-not-allowed")) return "This sign-in provider isn't enabled in Firebase Auth yet.";
  return err && err.message ? err.message : "Authentication failed. Please try again.";
}

export function openAuthModal() {
  const existing = document.querySelector(".modal-backdrop");
  if (existing) existing.remove();

  const user = store.user;
  let mode = "signin"; // "signin" | "signup"

  const close = () => {
    backdrop.remove();
    document.removeEventListener("keydown", onKey);
  };
  const onKey = (e) => { if (e.key === "Escape") close(); };

  const errorEl = h("p", { class: "auth-error", hidden: true });
  const showError = (msg) => {
    errorEl.textContent = msg;
    errorEl.hidden = !msg;
  };
  if (lastAuthError) {
    showError(friendlyAuthError(lastAuthError));
    clearAuthError();
  }

  let body;
  if (user) {
    body = h("div", { class: "auth-account" },
      h("div", { class: "account-card" },
        h("div", { class: "account-avatar" }, (user.displayName || user.email || "U")[0].toUpperCase()),
        h("div", { class: "account-meta" },
          h("strong", null, user.displayName || "Signed in"),
          h("span", { class: "muted small" }, user.email || user.uid),
          h("span", { class: "sync-pill " + store.syncState }, store.syncMessage)
        )
      ),
      h("p", { class: "muted small" }, "Your chapter ticks, subtopic checklist, Drive file links, and notes sync automatically across all devices signed into this account."),
      errorEl,
      h("div", { class: "modal-actions" },
        h("button", {
          type: "button",
          class: "btn danger",
          onclick: async () => {
            try {
              await logout();
              close();
            } catch (err) {
              showError(friendlyAuthError(err));
            }
          }
        }, "Sign out"),
        h("button", { type: "button", class: "btn", onclick: close }, "Done")
      )
    );
  } else {
    const emailInput = h("input", { type: "email", class: "input", placeholder: "you@example.com", required: true, autocomplete: "email" });
    const passInput = h("input", { type: "password", class: "input", placeholder: "Password (6+ chars)", required: true, minlength: "6", autocomplete: "current-password" });
    const submitBtn = h("button", { type: "submit", class: "btn primary full-w" }, "Sign in with Email");
    const switchBtn = h("button", {
      type: "button",
      class: "link-btn small",
      onclick: () => {
        mode = mode === "signin" ? "signup" : "signin";
        submitBtn.textContent = mode === "signin" ? "Sign in with Email" : "Create account";
        switchBtn.textContent = mode === "signin" ? "New here? Create an account" : "Already have an account? Sign in";
        showError("");
      }
    }, "New here? Create an account");

    const googleBtn = h("button", {
      type: "button",
      class: "btn google-btn full-w",
      onclick: async () => {
        showError("");
        googleBtn.disabled = true;
        try {
          const res = await loginWithGoogle();
          if (res) close();
        } catch (err) {
          showError(friendlyAuthError(err));
        } finally {
          googleBtn.disabled = false;
        }
      }
    },
      h("span", { class: "g-mark" }, "G"),
      "Continue with Google"
    );

    const form = h("form", {
      class: "auth-form",
      onsubmit: async (e) => {
        e.preventDefault();
        showError("");
        const email = emailInput.value.trim();
        const pass = passInput.value;
        if (!email || !pass) return;
        submitBtn.disabled = true;
        try {
          if (mode === "signin") await loginWithEmail(email, pass);
          else await signupWithEmail(email, pass);
          close();
        } catch (err) {
          showError(friendlyAuthError(err));
        } finally {
          submitBtn.disabled = false;
        }
      }
    },
      h("label", { class: "field" }, h("span", null, "Email"), emailInput),
      h("label", { class: "field" }, h("span", null, "Password"), passInput),
      submitBtn
    );

    body = h("div", { class: "auth-body" },
      h("p", { class: "muted small" }, "Sign in to back up and sync your GATE EC 2027 progress and Google Drive links in Firebase across your phone and laptop."),
      googleBtn,
      h("div", { class: "divider" }, h("span", null, "or")),
      form,
      errorEl,
      h("div", { class: "auth-switch" }, switchBtn)
    );
  }

  const backdrop = h("div", {
    class: "modal-backdrop",
    onclick: (e) => { if (e.target === backdrop) close(); }
  },
    h("div", { class: "modal modal-sm", role: "dialog", "aria-modal": "true", "aria-label": "Account & Cloud Sync" },
      h("div", { class: "modal-head" },
        h("div", null,
          h("h2", null, user ? "Account & Sync" : "Sync Progress with Firebase"),
          h("p", { class: "muted small" }, user ? "Cloud backup active" : "Free, private per-account cloud sync")
        ),
        h("button", { type: "button", class: "icon-btn", "aria-label": "Close", onclick: close }, icon("x", 18))
      ),
      h("div", { class: "modal-body" }, body)
    )
  );

  document.body.append(backdrop);
  document.addEventListener("keydown", onKey);
}
