import { h, icon } from "../dom.js";
import {
  loginWithGoogle,
  loginWithEmail,
  signupWithEmail,
  sendPasswordSetupEmail,
  sendEmailSignInLink,
  linkEmailPasswordToCurrentUser,
  hasPasswordProvider,
  logout,
  lastAuthError,
  clearAuthError
} from "../firebase.js";
import { store } from "../storage.js";

function friendlyAuthError(err) {
  const code = err && err.code ? err.code : "";
  if (code.includes("popup-closed-by-user")) return "Sign-in popup was closed.";
  if (code.includes("popup-blocked")) return "Popup was blocked — redirecting to Google Sign-In…";
  if (code.includes("unauthorized-domain")) return "This domain isn't authorized in Firebase Auth yet.";
  if (code.includes("invalid-credential") || code.includes("wrong-password")) {
    return "Incorrect email or password/code. If you previously used Google Sign-In, click 'Set password / code via email' below to enable email login for the same account.";
  }
  if (code.includes("user-not-found")) return "No account found for that email. Try Create account instead.";
  if (code.includes("email-already-in-use")) {
    return "This email already has an account (possibly via Google). Use 'Set password / code via email' below to add a login password/code to it.";
  }
  if (code.includes("weak-password")) return "Password / code must be at least 6 characters.";
  if (code.includes("requires-recent-login")) return "For security, sign out and sign in with Google again, then set your password/code.";
  if (code.includes("operation-not-allowed")) {
    return "Email-link sign-in isn't enabled in Firebase Console yet — use 'Set password / code via email' instead (works right now).";
  }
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
  const infoEl = h("p", { class: "copy-toast", hidden: true });

  const showError = (msg) => {
    infoEl.hidden = true;
    errorEl.textContent = msg;
    errorEl.hidden = !msg;
  };
  const showInfo = (msg) => {
    errorEl.hidden = true;
    infoEl.textContent = msg;
    infoEl.hidden = !msg;
  };

  if (lastAuthError) {
    showError(friendlyAuthError(lastAuthError));
    clearAuthError();
  }

  let body;
  if (user) {
    const alreadyHasPassword = hasPasswordProvider(user);
    const providers = (user.providerData || []).map(p =>
      p.providerId === "google.com" ? "Google" : p.providerId === "password" ? "Email & Password" : p.providerId
    );

    let linkBox = null;
    if (!alreadyHasPassword && user.email) {
      const codeInput = h("input", {
        type: "password",
        class: "input",
        placeholder: "Choose a password or 6+ char code",
        minlength: "6",
        required: true,
        autocomplete: "new-password"
      });
      const linkBtn = h("button", { type: "submit", class: "btn primary small" }, "Enable email login");

      linkBox = h("form", {
        class: "guide-box",
        onsubmit: async (e) => {
          e.preventDefault();
          showError("");
          const val = codeInput.value;
          if (val.length < 6) {
            showError("Code / password must be at least 6 characters.");
            return;
          }
          linkBtn.disabled = true;
          try {
            await linkEmailPasswordToCurrentUser(val);
            codeInput.value = "";
            showInfo(`Done! You can now sign in with ${user.email} + this password/code on any device.`);
            linkBox.hidden = true;
          } catch (err) {
            showError(friendlyAuthError(err));
          } finally {
            linkBtn.disabled = false;
          }
        }
      },
        h("strong", { class: "small" }, "Add Email + Code login to this Gmail account"),
        h("p", { class: "muted small" }, `Set a password/code for ${user.email} so you can also log in without Google popups.`),
        codeInput,
        h("div", { class: "step-btns" }, linkBtn)
      );
    }

    body = h("div", { class: "auth-account" },
      h("div", { class: "account-card" },
        h("div", { class: "account-avatar" }, (user.displayName || user.email || "U")[0].toUpperCase()),
        h("div", { class: "account-meta" },
          h("strong", null, user.displayName || "Signed in"),
          h("span", { class: "muted small" }, user.email || user.uid),
          h("span", { class: "sync-pill " + store.syncState }, `${store.syncMessage}${providers.length ? " · " + providers.join(" + ") : ""}`)
        )
      ),
      linkBox,
      infoEl,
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
    const emailInput = h("input", { type: "email", class: "input", placeholder: "you@gmail.com", required: true, autocomplete: "email" });
    const passInput = h("input", { type: "password", class: "input", placeholder: "Password or 6+ char code", required: true, minlength: "6", autocomplete: "current-password" });
    const submitBtn = h("button", { type: "submit", class: "btn primary full-w" }, "Sign in with Email & Code");

    const switchBtn = h("button", {
      type: "button",
      class: "link-btn small",
      onclick: () => {
        mode = mode === "signin" ? "signup" : "signin";
        submitBtn.textContent = mode === "signin" ? "Sign in with Email & Code" : "Create account";
        switchBtn.textContent = mode === "signin" ? "New here? Create an account" : "Already have an account? Sign in";
        showError("");
      }
    }, "New here? Create an account");

    const setupPassBtn = h("button", {
      type: "button",
      class: "link-btn small",
      onclick: async () => {
        const email = emailInput.value.trim();
        if (!email) {
          showError("Enter your Gmail / email address above first, then click again.");
          emailInput.focus();
          return;
        }
        setupPassBtn.disabled = true;
        try {
          await sendPasswordSetupEmail(email);
          showInfo(`Sent a password/code setup link to ${email}. Open it in your inbox, set your code, then sign in above — it connects to your exact same Gmail account!`);
        } catch (err) {
          showError(friendlyAuthError(err));
        } finally {
          setupPassBtn.disabled = false;
        }
      }
    }, "Used Gmail before? Set password/code via email");

    const emailLinkBtn = h("button", {
      type: "button",
      class: "btn btn-ghost full-w small",
      onclick: async () => {
        const email = emailInput.value.trim();
        if (!email) {
          showError("Enter your email address above first.");
          emailInput.focus();
          return;
        }
        emailLinkBtn.disabled = true;
        try {
          await sendEmailSignInLink(email);
          showInfo(`Sign-in link sent to ${email}! Open your inbox and click the link to sign in.`);
        } catch (err) {
          showError(friendlyAuthError(err));
        } finally {
          emailLinkBtn.disabled = false;
        }
      }
    }, "Email me a one-click sign-in link");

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
      h("label", { class: "field" }, h("span", null, "Password / Code"), passInput),
      submitBtn
    );

    body = h("div", { class: "auth-body" },
      googleBtn,
      h("div", { class: "divider" }, h("span", null, "or sign in with email & code")),
      form,
      emailLinkBtn,
      infoEl,
      errorEl,
      h("div", { class: "auth-switch" },
        setupPassBtn,
        h("br"),
        switchBtn
      )
    );
  }

  const backdrop = h("div", {
    class: "modal-backdrop",
    onclick: (e) => { if (e.target === backdrop) close(); }
  },
    h("div", { class: "modal modal-sm", role: "dialog", "aria-modal": "true", "aria-label": "Account & Cloud Sync" },
      h("div", { class: "modal-head" },
        h("div", null,
          h("h2", null, user ? "Account & Sync" : "Sign in to Sync"),
          h("p", { class: "muted small" }, user ? "Synced with Firebase" : "Save ticks & PDF links across devices")
        ),
        h("button", { type: "button", class: "icon-btn", "aria-label": "Close", onclick: close }, icon("x", 18))
      ),
      h("div", { class: "modal-body" }, body)
    )
  );

  document.body.append(backdrop);
  document.addEventListener("keydown", onKey);
}
