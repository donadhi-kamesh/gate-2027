import {
  doc,
  collection,
  setDoc,
  onSnapshot
} from "firebase/firestore";
import { db, subscribeAuth, redirectReady } from "./firebase.js";
import { ALL_CHAPTER_IDS, TICKS } from "./syllabus.js";

const LS_PROGRESS = "gate-ec-2027-progress-v3";
const LS_CHAPTERS = "gate-ec-2027-chapters-v3";
const LS_PREFS    = "gate-ec-2027-prefs-v3";
const LEGACY_LS_P = "gate-ec-2027-progress-v2";

function safeParse(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function safeSave(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota errors
  }
}

function migrateLegacyProgress() {
  const existing = safeParse(LS_PROGRESS, null);
  if (existing && typeof existing === "object") {
    return {
      ticks: existing.ticks && typeof existing.ticks === "object" ? existing.ticks : {},
      subtopics: existing.subtopics && typeof existing.subtopics === "object" ? existing.subtopics : {},
      driveFolders: existing.driveFolders && typeof existing.driveFolders === "object" ? existing.driveFolders : {},
      updatedAt: Number(existing.updatedAt) || 0
    };
  }
  const legacy = safeParse(LEGACY_LS_P, null);
  const ticks = {};
  if (legacy && legacy.st && typeof legacy.st === "object") {
    for (const [cid, st] of Object.entries(legacy.st)) {
      if (st && typeof st === "object") {
        ticks[cid] = {
          learn: Boolean(st.learn),
          pyq: Boolean(st.pyq),
          rev: Boolean(st.r1 || st.rev)
        };
      }
    }
  }
  return {
    ticks,
    subtopics: {},
    driveFolders: {},
    updatedAt: legacy && legacy.updated ? Number(legacy.updated) : 0
  };
}

class StudyStore {
  constructor() {
    this.progress = migrateLegacyProgress();
    this.chapters = safeParse(LS_CHAPTERS, {});
    this.prefs = Object.assign(
      { math: "latex", output: "pdf", openPhases: [0] },
      safeParse(LS_PREFS, {})
    );
    this.user = null;
    this.syncState = "local"; // "local" | "connecting" | "saving" | "synced" | "error"
    this.syncMessage = "Saved locally · Sign in to sync";
    this.listeners = new Set();
    this._unsubs = [];
    this._timers = new Map();
    this._connected = false;
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit(scope = "all") {
    for (const fn of this.listeners) fn(scope);
  }

  setSync(state, message) {
    this.syncState = state;
    this.syncMessage = message;
    this.emit("sync");
  }

  init() {
    const applyUser = (user) => {
      const nextUid = user ? user.uid : null;
      const prevUid = this.user ? this.user.uid : null;
      this.user = user || null;
      if (!user) {
        this._detachSnapshots();
        this._connected = false;
        this.setSync("local", "Saved locally · Sign in to sync");
        this.emit("auth");
        return;
      }
      this.emit("auth");
      if (nextUid !== prevUid || !this._connected) {
        this._detachSnapshots();
        try {
          this._connectFirestore(user.uid);
        } catch (err) {
          console.error("Firestore init error:", err);
          this.setSync("error", "Sync error · saved locally");
        }
      }
    };

    subscribeAuth(applyUser);
    redirectReady.then((redirectUser) => {
      if (redirectUser && (!this.user || this.user.uid !== redirectUser.uid)) {
        applyUser(redirectUser);
      }
    });
  }

  _detachSnapshots() {
    for (const unsub of this._unsubs) {
      try { unsub(); } catch {}
    }
    this._unsubs = [];
    for (const timer of this._timers.values()) clearTimeout(timer);
    this._timers.clear();
  }

  _connectFirestore(uid) {
    this.setSync("connecting", "Connecting to Firebase…");
    let initialProgressDone = false;
    let initialChaptersDone = false;

    const progRef = doc(db, "users", uid, "planner", "progress");
    const unsubProg = onSnapshot(
      progRef,
      (snap) => {
        if (snap.metadata.hasPendingWrites) return;
        if (snap.exists()) {
          const remote = snap.data();
          const remoteUpdated = Number(remote.updatedAt) || 0;
          if (remoteUpdated > this.progress.updatedAt) {
            this.progress = {
              ticks: remote.ticks || {},
              subtopics: remote.subtopics || {},
              driveFolders: remote.driveFolders || {},
              updatedAt: remoteUpdated
            };
            safeSave(LS_PROGRESS, this.progress);
            this.emit("progress");
          } else if (this.progress.updatedAt > remoteUpdated && !snap.metadata.fromCache) {
            this._schedulePush("progress", 100);
          }
        } else if (!snap.metadata.fromCache && this.progress.updatedAt > 0) {
          this._schedulePush("progress", 100);
        }
        if (!initialProgressDone) {
          initialProgressDone = true;
          this._connected = true;
          if (initialChaptersDone) this.setSync("synced", "Synced with Firebase");
        }
      },
      (err) => {
        console.warn("Firestore progress listener error:", err);
        this.setSync("error", "Offline · saved locally");
      }
    );

    const chColRef = collection(db, "users", uid, "chapters");
    const unsubCh = onSnapshot(
      chColRef,
      (snap) => {
        let changed = false;
        const remoteIds = new Set();
        for (const d of snap.docs) {
          remoteIds.add(d.id);
          if (d.metadata.hasPendingWrites) continue;
          const remote = d.data();
          const local = this.chapters[d.id];
          const remoteUpdated = Number(remote.updatedAt) || 0;
          const localUpdated = local ? Number(local.updatedAt) || 0 : 0;
          if (!local || remoteUpdated > localUpdated) {
            this.chapters[d.id] = {
              slots: remote.slots || {},
              note: typeof remote.note === "string" ? remote.note : "",
              updatedAt: remoteUpdated
            };
            changed = true;
          } else if (localUpdated > remoteUpdated && !snap.metadata.fromCache) {
            this._schedulePush(`ch:${d.id}`, 120);
          }
        }
        if (!snap.metadata.fromCache && !initialChaptersDone) {
          for (const [cid, local] of Object.entries(this.chapters)) {
            if (!remoteIds.has(cid) && local && local.updatedAt > 0) {
              this._schedulePush(`ch:${cid}`, 120);
            }
          }
        }
        if (changed) {
          safeSave(LS_CHAPTERS, this.chapters);
          this.emit("chapters");
        }
        if (!initialChaptersDone) {
          initialChaptersDone = true;
          if (initialProgressDone) this.setSync("synced", "Synced with Firebase");
        }
      },
      (err) => {
        console.warn("Firestore chapters listener error:", err);
        this.setSync("error", "Offline · saved locally");
      }
    );

    this._unsubs.push(unsubProg, unsubCh);
  }

  _schedulePush(key, delay = 350) {
    if (!this.user) return;
    if (this._timers.has(key)) clearTimeout(this._timers.get(key));
    this.setSync("saving", "Saving…");
    const timer = setTimeout(async () => {
      this._timers.delete(key);
      if (!this.user) return;
      try {
        if (key === "progress") {
          const payload = {
            ticks: this.progress.ticks || {},
            subtopics: this.progress.subtopics || {},
            driveFolders: this.progress.driveFolders || {},
            updatedAt: this.progress.updatedAt || Date.now()
          };
          await setDoc(doc(db, "users", this.user.uid, "planner", "progress"), payload);
        } else if (key.startsWith("ch:")) {
          const cid = key.slice(3);
          const ch = this.getChapterState(cid);
          const payload = {
            slots: ch.slots || {},
            note: ch.note || "",
            updatedAt: ch.updatedAt || Date.now()
          };
          await setDoc(doc(db, "users", this.user.uid, "chapters", cid), payload);
        }
        if (this._timers.size === 0) {
          this.setSync("synced", "Synced with Firebase");
        }
      } catch (err) {
        console.error("Firestore save failed:", err);
        this.setSync("error", "Sync error · saved locally");
      }
    }, delay);
    this._timers.set(key, timer);
  }

  // ---------- Queries ----------
  isTicked(chapterId, tickKey) {
    return Boolean(this.progress.ticks[chapterId] && this.progress.ticks[chapterId][tickKey]);
  }

  isChapterDone(chapterId) {
    return TICKS.every(t => this.isTicked(chapterId, t.key));
  }

  isSubtopicDone(chapterId, idx) {
    const arr = this.progress.subtopics[chapterId];
    return Array.isArray(arr) && arr.includes(idx);
  }

  getSubtopicCount(chapterId) {
    const arr = this.progress.subtopics[chapterId];
    return Array.isArray(arr) ? arr.length : 0;
  }

  getChapterState(chapterId) {
    const existing = this.chapters[chapterId];
    return {
      slots: existing && existing.slots ? { ...existing.slots } : {},
      note: existing && typeof existing.note === "string" ? existing.note : "",
      updatedAt: existing ? Number(existing.updatedAt) || 0 : 0
    };
  }

  getLinkedSlotCount(chapterId) {
    const slots = this.getChapterState(chapterId).slots;
    return Object.keys(slots).filter(k => slots[k] && slots[k].url).length;
  }

  getStats() {
    const totalChapters = ALL_CHAPTER_IDS.length;
    let learn = 0;
    let pyq = 0;
    let rev = 0;
    let completedChapters = 0;
    for (const cid of ALL_CHAPTER_IDS) {
      const l = this.isTicked(cid, "learn");
      const p = this.isTicked(cid, "pyq");
      const r = this.isTicked(cid, "rev");
      if (l) learn++;
      if (p) pyq++;
      if (r) rev++;
      if (l && p && r) completedChapters++;
    }
    const totalTicks = totalChapters * TICKS.length;
    const earnedTicks = learn + pyq + rev;
    const rawPct = totalTicks ? Math.round((earnedTicks / totalTicks) * 100) : 0;
    const percent = earnedTicks > 0 ? Math.max(1, rawPct) : 0;
    return { totalChapters, completedChapters, learn, pyq, rev, percent };
  }

  // ---------- Mutations ----------
  toggleTick(chapterId, tickKey) {
    const current = this.progress.ticks[chapterId] || { learn: false, pyq: false, rev: false };
    const nextVal = !current[tickKey];
    this.progress.ticks[chapterId] = {
      learn: Boolean(current.learn),
      pyq: Boolean(current.pyq),
      rev: Boolean(current.rev),
      [tickKey]: nextVal
    };
    this.progress.updatedAt = Date.now();
    safeSave(LS_PROGRESS, this.progress);
    this._schedulePush("progress", 350);
    this.emit("progress");
    return nextVal;
  }

  toggleSubtopic(chapterId, idx) {
    const current = Array.isArray(this.progress.subtopics[chapterId])
      ? [...this.progress.subtopics[chapterId]]
      : [];
    const pos = current.indexOf(idx);
    if (pos >= 0) current.splice(pos, 1);
    else current.push(idx);
    current.sort((a, b) => a - b);
    this.progress.subtopics[chapterId] = current;
    this.progress.updatedAt = Date.now();
    safeSave(LS_PROGRESS, this.progress);
    this._schedulePush("progress", 400);
    this.emit("progress");
  }

  saveSlotLink(chapterId, slotKey, linkData) {
    const ch = this.getChapterState(chapterId);
    ch.slots[slotKey] = {
      url: linkData.url,
      fileId: linkData.fileId || "",
      label: linkData.label || "",
      kind: linkData.kind || "file",
      updatedAt: Date.now()
    };
    ch.updatedAt = Date.now();
    this.chapters[chapterId] = ch;
    safeSave(LS_CHAPTERS, this.chapters);
    this._schedulePush(`ch:${chapterId}`, 150);
    this.emit("chapters");
  }

  removeSlotLink(chapterId, slotKey) {
    const ch = this.getChapterState(chapterId);
    delete ch.slots[slotKey];
    ch.updatedAt = Date.now();
    this.chapters[chapterId] = ch;
    safeSave(LS_CHAPTERS, this.chapters);
    this._schedulePush(`ch:${chapterId}`, 150);
    this.emit("chapters");
  }

  saveChapterNote(chapterId, noteText) {
    const ch = this.getChapterState(chapterId);
    ch.note = String(noteText || "").slice(0, 5000);
    ch.updatedAt = Date.now();
    this.chapters[chapterId] = ch;
    safeSave(LS_CHAPTERS, this.chapters);
    this._schedulePush(`ch:${chapterId}`, 600);
    this.emit("chapters");
  }

  updatePrefs(patch) {
    this.prefs = Object.assign({}, this.prefs, patch);
    safeSave(LS_PREFS, this.prefs);
  }
}

export const store = new StudyStore();
