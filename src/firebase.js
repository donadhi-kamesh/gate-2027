import { initializeApp } from "firebase/app";
import {
  initializeAuth,
  indexedDBLocalPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
  browserPopupRedirectResolver,
  GoogleAuthProvider,
  EmailAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  sendSignInLinkToEmail,
  isSignInWithEmailLink,
  signInWithEmailLink,
  linkWithCredential,
  signOut,
  onAuthStateChanged
} from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const LS_EMAIL_LINK = "gate-ec-2027-email-link";

// On Vercel production domain, proxy /__/auth/* same-origin (via vercel.json rewrites)
// so Chrome/Safari third-party storage partitioning never drops Google redirect sign-in.
const isLocalhost = typeof window !== "undefined" &&
  (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1");

const defaultAuthDomain = !isLocalhost && typeof window !== "undefined" && window.location.hostname.endsWith(".vercel.app")
  ? window.location.host
  : "gate-ec-2027-kamesh.firebaseapp.com";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyDTbtPPOwTMWwt-V87ORmhqtisIPhyReUY",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || defaultAuthDomain,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "gate-ec-2027-kamesh",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "gate-ec-2027-kamesh.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "662121715514",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:662121715514:web:23065ac81f0392fbef2203"
};

export const app = initializeApp(firebaseConfig);

// Atomic persistence initialization — avoids any setPersistence() race with getRedirectResult()
export const auth = initializeAuth(app, {
  persistence: [browserLocalPersistence, indexedDBLocalPersistence, browserSessionPersistence],
  popupRedirectResolver: browserPopupRedirectResolver
});

export const db = getFirestore(app);

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });

export let lastAuthError = null;
const authErrorListeners = new Set();

export function onAuthError(fn) {
  authErrorListeners.add(fn);
  if (lastAuthError) fn(lastAuthError);
  return () => authErrorListeners.delete(fn);
}

export function clearAuthError() {
  lastAuthError = null;
}

function reportAuthError(err) {
  lastAuthError = err;
  console.error("Auth error:", err);
  for (const fn of authErrorListeners) fn(err);
}

// Handle incoming passwordless email sign-in link OR pending Google redirect cleanly
async function completePendingAuth() {
  if (typeof window !== "undefined" && isSignInWithEmailLink(auth, window.location.href)) {
    try {
      let email = "";
      try { email = localStorage.getItem(LS_EMAIL_LINK) || ""; } catch {}
      if (!email) {
        email = window.prompt("Enter your email to confirm sign-in:") || "";
      }
      if (email) {
        const res = await signInWithEmailLink(auth, email.trim(), window.location.href);
        try { localStorage.removeItem(LS_EMAIL_LINK); } catch {}
        window.history.replaceState({}, document.title, window.location.origin + window.location.pathname + window.location.hash);
        return res.user || null;
      }
    } catch (err) {
      reportAuthError(err);
      return null;
    }
  }

  try {
    const res = await getRedirectResult(auth);
    return res && res.user ? res.user : null;
  } catch (err) {
    reportAuthError(err);
    return null;
  }
}

export const redirectReady = completePendingAuth();

export async function loginWithGoogle() {
  clearAuthError();
  try {
    return await signInWithPopup(auth, googleProvider);
  } catch (err) {
    const code = err && err.code ? err.code : "";
    if (code === "auth/popup-blocked" || code === "auth/operation-not-supported-in-this-environment") {
      await signInWithRedirect(auth, googleProvider);
      return null;
    }
    throw err;
  }
}

export async function loginWithEmail(email, password) {
  clearAuthError();
  return signInWithEmailAndPassword(auth, email, password);
}

export async function signupWithEmail(email, password) {
  clearAuthError();
  return createUserWithEmailAndPassword(auth, email, password);
}

export async function sendPasswordSetupEmail(email) {
  clearAuthError();
  return sendPasswordResetEmail(auth, email);
}

export async function sendEmailSignInLink(email) {
  clearAuthError();
  const actionCodeSettings = {
    url: window.location.origin + window.location.pathname,
    handleCodeInApp: true
  };
  await sendSignInLinkToEmail(auth, email, actionCodeSettings);
  try { localStorage.setItem(LS_EMAIL_LINK, email); } catch {}
}

export async function linkEmailPasswordToCurrentUser(password) {
  clearAuthError();
  const user = auth.currentUser;
  if (!user || !user.email) throw new Error("No signed-in email account found.");
  const cred = EmailAuthProvider.credential(user.email, password);
  return linkWithCredential(user, cred);
}

export function hasPasswordProvider(user) {
  if (!user || !Array.isArray(user.providerData)) return false;
  return user.providerData.some(p => p.providerId === "password");
}

export async function logout() {
  clearAuthError();
  return signOut(auth);
}

export function subscribeAuth(callback) {
  return onAuthStateChanged(auth, callback);
}
