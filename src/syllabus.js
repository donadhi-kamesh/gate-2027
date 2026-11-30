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

export { DEFAULT_DRIVE_FOLDERS, CHAPTER_DRIVE_FOLDERS } from "./driveFolders.js";

const rng = (prefix, count) => Array.from({ length: count }, (_, i) => `${prefix}${i + 1}`);

export const PHASES = [
  { id: "em",  name: "01 · Engineering Mathematics", items: rng("em", 6) },
  { id: "net", name: "02 · Network Theory",          items: rng("net", 6) },
  { id: "ss",  name: "03 · Signals and Systems",     items: rng("ss", 9) },
  { id: "cs",  name: "04 · Control Systems",         items: rng("cs", 7) },
  { id: "dc",  name: "05 · Digital Circuits",        items: rng("dc", 10) },
  { id: "ed",  name: "06 · Electronic Devices",      items: rng("ed", 6) },
  { id: "ac",  name: "07 · Analog Circuits",         items: rng("ac", 8) },
  { id: "cm",  name: "08 · Communications",          items: rng("cm", 9) },
  { id: "emt", name: "09 · Electromagnetics",        items: rng("emt", 9) },
  { id: "ga",  name: "10 · General Aptitude",        items: rng("ga", 4) }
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
