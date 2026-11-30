export const EXAM_DATE = "2027-02-06";

export const SUBJECTS = {
  em:  { name: "Engineering Mathematics", code: "MATH", examside: "engineering-mathematics",     driveFolder: "01 Engineering Mathematics" },
  net: { name: "Network Theory",          code: "NET",  examside: "network-theory",              driveFolder: "02 Network Theory" },
  ss:  { name: "Signals and Systems",     code: "SIG",  examside: "signals-and-systems",         driveFolder: "03 Signals and Systems" },
  cs:  { name: "Control Systems",         code: "CTRL", examside: "control-systems",             driveFolder: "04 Control Systems" },
  dc:  { name: "Digital Circuits",        code: "DIG",  examside: "digital-circuits",            driveFolder: "05 Digital Circuits" },
  ed:  { name: "Electronic Devices",      code: "DEV",  examside: "electronic-devices-and-vlsi", driveFolder: "06 Electronic Devices" },
  ac:  { name: "Analog Circuits",         code: "ANA",  examside: "analog-circuits",             driveFolder: "07 Analog Circuits" },
  cm:  { name: "Communications",          code: "COMM", examside: "communications",              driveFolder: "08 Communications" },
  emt: { name: "Electromagnetics",        code: "EMT",  examside: "electromagnetics",            driveFolder: "09 Electromagnetics" },
  ga:  { name: "General Aptitude",        code: "GA",   examside: "general-aptitude",            driveFolder: "10 General Aptitude" }
};

// Organized Google Drive folder structure created under "GATE EC 2027"
export const DEFAULT_DRIVE_FOLDERS = {
  root: "18qYQIOkbKD_9_P7nAQso6PxLFm6NzSFb",
  em:   "1y1O4M52Ja9aiA6cu870vqCpyY6AbzV2x",
  net:  "1yhBihsbTvoUK4-PLaVtLEQUDnVQ-HMIG",
  ss:   "1IWNsVisOLPSM6lsHow9TOxq6vYf1oVE0",
  cs:   "14Qu0hqmTA58V--9kAgvPQ3aehJrjPezj",
  dc:   "10wnoy5IRwFOrAL4eAv3sg1ns7XxaiZaT",
  ed:   "1wIv4-TWC2wtbsnXuQGDvA-Qjdcw7ZwAZ",
  ac:   "1JAKSH9xtFf_vHLMAwcbGDOJ4guqLHJmr",
  cm:   "19UG4m3kqM5IhxfcramaRvu9ytSlMWGvJ",
  emt:  "1rzNPvfvt7f2wnRStBdqPKDQ2zfih03Ty",
  ga:   "1I7Y9HYMG4PKcMJYfc6INUVVZyfcA9O0k"
};

const rng = (prefix, count) => Array.from({ length: count }, (_, i) => `${prefix}${i + 1}`);

export const PHASES = [
  { id: "p1", name: "Phase 1 · Foundations",                       items: ["em1", "em2", "em3", ...rng("net", 6)] },
  { id: "p2", name: "Phase 2 · Signals & Complex Analysis",        items: [...rng("ss", 9), "em5"] },
  { id: "p3", name: "Phase 3 · Control Systems",                   items: rng("cs", 7) },
  { id: "p4", name: "Phase 4 · Digital Circuits",                  items: rng("dc", 10) },
  { id: "p5", name: "Phase 5 · Electronic Devices & Analog",       items: [...rng("ed", 6), ...rng("ac", 8)] },
  { id: "p6", name: "Phase 6 · Probability & Communications",      items: ["em6", ...rng("cm", 9)] },
  { id: "p7", name: "Phase 7 · Vector Analysis & Electromagnetics",items: ["em4", ...rng("emt", 9)] },
  { id: "p8", name: "Alongside · General Aptitude",                items: rng("ga", 4) }
];

export const ALL_CHAPTER_IDS = PHASES.flatMap(p => p.items);

export const TICKS = [
  { key: "learn", label: "Learned",   short: "Learn" },
  { key: "pyq",   label: "PYQs done", short: "PYQ" },
  { key: "rev",   label: "Revised",   short: "Rev" }
];

export const SLOTS = [
  { key: "notes",    label: "Study Notes",         hint: "Complete concept-driven chapter notes" },
  { key: "revision", label: "Revision & Formulas", hint: "Compact formula, fact & trap sheet" },
  { key: "practice", label: "Practice Set",        hint: "10 GATE-style questions + solutions" },
  { key: "pyq",      label: "Solved PYQs",         hint: "Step-by-step ExamSide PYQ solutions" }
];

export const GEMINI_URL = "https://gemini.google.com/app";

export function subjectIdOf(chapterId) {
  return chapterId.replace(/\d+$/, "");
}

export function subjectOf(chapterId) {
  return SUBJECTS[subjectIdOf(chapterId)];
}

export function codeOf(chapterId) {
  const s = subjectOf(chapterId);
  const num = (chapterId.match(/\d+$/) || [""])[0];
  return `${s ? s.code : chapterId.toUpperCase()} ${num}`.trim();
}

export function phaseOf(chapterId) {
  return PHASES.find(p => p.items.includes(chapterId)) || null;
}

export async function loadSyllabusData() {
  const chapters = {};
  const subjects = {};
  await Promise.all(
    Object.keys(SUBJECTS).map(async (sid) => {
      try {
        const res = await fetch(`/data/${sid}.json`);
        if (!res.ok) return;
        const json = await res.json();
        subjects[sid] = json;
        for (const ch of json.chapters || []) {
          chapters[ch.id] = ch;
        }
      } catch {
        // Ignore individual load failures
      }
    })
  );
  return { chapters, subjects };
}
