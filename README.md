# GATE EC 2027 · Study Planner

A minimal, paper-light study tracker for GATE Electronics & Communication (EC) 2027 with balanced AI study prompts, organized Google Drive folders, and Firebase cloud sync.

## Features

- **74-chapter GATE EC 2027 roadmap** organized into 8 study phases (with `High priority` and `New in 2027` badges, search, and filters).
- **Minimal progress tracking**: `Learned`, `PYQs done`, and `Revised` checkboxes per chapter + collapsible syllabus subtopic checklist.
- **Balanced AI study prompts** (4 focused slots per chapter: *Study Notes*, *Revision & Formulas*, *Practice Set*, *Solved PYQs*) — tuned to avoid bloated 25-page padding while keeping full GATE depth.
- **Google Drive organization**: Each subject links directly to its folder under `GATE EC 2027` in Google Drive; paste any Drive file link to save it and preview the PDF inline.
- **Firebase Auth & Cloud Firestore sync**: Offline-first (`localStorage`) with instant real-time sync across devices once signed in with Google or Email/Password.

## Local Development

```bash
npm install
npm run dev
```

## Deploy to Vercel

1. Import this repository in [Vercel](https://vercel.com/new) (Vite is detected automatically via `vercel.json`).
2. Click **Deploy**.
3. **One-time Firebase step for Google Sign-In on your Vercel domain:**
   - Open [Firebase Console → Authentication → Settings → Authorized domains](https://console.firebase.google.com/project/gate-ec-2027-kamesh/authentication/settings).
   - Click **Add domain** and add your Vercel hostname (e.g. `gate-2027.vercel.app`, without `https://`).
