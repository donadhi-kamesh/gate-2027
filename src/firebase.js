import { initializeApp } from "firebase/app";
import {
  initializeAuth,
  indexedDBLocalPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
  browserPopupRedirectResolver,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "firebase/auth";
import { getFirestore } from "firebase/firestore";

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

// Complete any pending redirect sign-in cleanly and surface errors visibly
export const redirectReady = getRedirectResult(auth)
  .then((res) => (res && res.user ? res.user : null))
  .catch((err) => {
    lastAuthError = err;
    console.error("Google redirect sign-in failed:", err);
    for (const fn of authErrorListeners) fn(err);
    return null;
  });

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

export async function logout() {
  clearAuthError();
  return signOut(auth);
}

export function subscribeAuth(callback) {
  return onAuthStateChanged(auth, callback);
}
