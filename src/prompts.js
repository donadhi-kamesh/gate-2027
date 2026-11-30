import { SLOTS, subjectOf, codeOf } from "./syllabus.js";

function numbered(list) {
  return list.map((item, i) => `${i + 1}. ${item}`).join("\n");
}

function bullets(list) {
  return list.map(item => `- ${item}`).join("\n");
}

function cleanFileName(chapter, slotKey) {
  const slot = SLOTS.find(s => s.key === slotKey);
  const code = codeOf(chapter.id).replace(/\s+/g, "");
  const raw = `${code} - ${chapter.title} - ${slot ? slot.label : "Notes"}`;
  return raw.replace(/[^A-Za-z0-9 ,.&()-]+/g, " ").replace(/\s+/g, " ").trim();
}

function mathInstruction(mathMode) {
  if (mathMode === "plain") {
    return "Math: write equations in clean Unicode (e.g., ω₀ = 1/√(LC), V_out = −(R_f/R_in)·V_in) on their own lines. Avoid raw LaTeX backslashes so nothing breaks in PDF export.";
  }
  return "Math: render all equations properly as real typeset math (fractions, subscripts, Greek letters, integrals) — never leave raw LaTeX markup like \\frac or $...$ visible.";
}

function outputInstruction(chapter, slotKey, outputMode, lengthGuidance) {
  const fileName = cleanFileName(chapter, slotKey);
  if (outputMode === "chat") {
    return `OUTPUT: Reply directly in clean Markdown (no PDF needed). ${lengthGuidance}`;
  }
  return [
    `OUTPUT: Generate a single downloadable PDF named "${fileName}.pdf". In chat, reply only with the download link and the page count.`,
    `PDF STYLE: A4, 1.6 cm margins, 10.5–11 pt readable body font, 1.35 line spacing, page numbers in footer. NO title page, NO table of contents, and NO forced page break before every heading — let sections flow naturally, keeping tables and worked examples intact. ${lengthGuidance}`
  ].join("\n");
}

/**
 * Balanced, high-signal GATE EC 2027 prompts:
 * - No bloated 25-page padding, title pages, forced per-subtopic page breaks, or redundant symbol lists.
 * - No shallow summaries either — real conceptual clarity, exact conventions, and verified GATE-level steps.
 */
export function buildPrompt(chapter, slotKey, options = {}) {
  const { math = "latex", output = "pdf" } = options;
  const subj = subjectOf(chapter.id);
  const subs = chapter.subtopics || [];
  const formulaNames = (chapter.formulas || []).map(f => f.name);
  const traps = chapter.traps || [];

  const context = [
    `Chapter: ${codeOf(chapter.id)} — "${chapter.title}" (${subj ? subj.name : ""})`,
    `Exam: GATE 2027 EC (Electronics & Communication)`,
    `Official syllabus scope: ${chapter.syllabus || chapter.title}`
  ].join("\n");

  const coreDiscipline = [
    "QUALITY & DEPTH RULES:",
    "- Write at real GATE EC 2027 depth: build crisp intuition before formulas, skip textbook history/filler, and never hand-wave key steps.",
    "- Do NOT pad with motivational intros, repetitive sub-templates, or definitions of obvious symbols (like V, I, R, t). Only define non-obvious symbols, units, and validity conditions.",
    "- State sign/reference conventions explicitly wherever ambiguity exists" + (chapter.read ? ` (follow standard texts like ${chapter.read}).` : "."),
    "- Recompute every numerical answer twice before finalizing. Never invent GATE question years or mark counts.",
    `- ${mathInstruction(math)}`
  ].join("\n");

  if (slotKey === "notes") {
    return [
      outputInstruction(chapter, slotKey, output, "No artificial page limit — let the length match the depth and breadth of the concepts naturally: thorough where concepts are rich, brief where they are simple, with zero filler and no squeezing of later subtopics."),
      "You are an experienced GATE ECE teacher writing focused, self-contained study notes for a student learning this chapter seriously from scratch.",
      context,
      "SUBTOPICS TO COVER (group closely related items naturally if it reads cleaner, but cover every item solidly without skipping later ones):\n" + numbered(subs),
      [
        "STRUCTURE:",
        "- Start straight with a 3-line chapter roadmap (what this chapter is really about and how GATE tests it).",
        "- Cover each subtopic/group with clear intuition, concise derivations only where GATE tests the idea, clean formulas on their own lines (with validity conditions), and comparison tables whenever contrasting 2+ cases/circuits/modes.",
        "- Include 5–6 well-chosen GATE-level worked examples placed where they matter most (covering the main numerical archetypes — not a forced trivial example on every subtopic). Put each example in a light shaded box with numbered steps and a bold final answer with units.",
        "- End with a compact 'Common Exam Traps' bullet list (5–7 high-value traps" + (traps.length ? ", including these key ones" : "") + ")."
      ].join("\n"),
      traps.length ? "Key traps to make sure are addressed:\n" + bullets(traps) : "",
      formulaNames.length ? "Must-include standard formulas:\n" + bullets(formulaNames) : "",
      coreDiscipline
    ].filter(Boolean).join("\n\n");
  }

  if (slotKey === "revision") {
    return [
      outputInstruction(chapter, slotKey, output, "No fixed page limit — keep it tight, scannable, and proportional to the chapter's formulas and key ideas (compact reference density without dropping anything exam-relevant)."),
      "Create a high-density, crystal-clear GATE 2027 EC Revision & Formula Sheet for this chapter. Assume I have already studied the chapter once — this is for fast revision and recall.",
      context,
      "TOPICS TO COVER:\n" + numbered(subs),
      [
        "STRUCTURE:",
        "1. Master Formula Table (grouped by subtopic): columns `Formula | Meaning & Conditions | Watch Out` — compact, scannable, complete.",
        "2. Key Concept Bullets: short, high-signal facts and shortcuts (max 15–20 words per bullet) for non-formula ideas (graphs, stability rules, polarity, special cases).",
        "3. Top Exam Traps: 5–6 crisp one-line mistakes that cost marks in GATE.",
        "4. Quick Recall Check: 6–8 one-line self-check prompts ('Can I derive/compute ...?')."
      ].join("\n"),
      formulaNames.length ? "Make sure every one of these formulas is included:\n" + bullets(formulaNames) : "",
      traps.length ? "Include these traps:\n" + bullets(traps) : "",
      coreDiscipline
    ].filter(Boolean).join("\n\n");
  }

  if (slotKey === "practice") {
    return [
      outputInstruction(chapter, slotKey, output, "No page limit — give every question and solution the exact space it needs to be clear and complete without rambling."),
      "Create a focused GATE 2027 EC practice set of 10 original questions on this chapter: 3 easy (1 mark), 5 standard GATE level (2 marks), and 2 hard multi-concept (2 marks). Mix MCQ, MSQ, and NAT (give acceptable numeric range for NAT).",
      context,
      "Spread the 10 questions across these subtopics:\n" + bullets(subs),
      [
        "LAYOUT:",
        "## Part 1: Questions (Q1–Q10)",
        "Label each with `[Easy/Medium/Hard · MCQ/MSQ/NAT · 1M/2M]`. Clean spacing between questions. No answers here.",
        "## Part 2: Answer Key",
        "Compact table: `Q | Answer | Core Concept`.",
        "## Part 3: Concise Solutions",
        "Step-by-step, crisp working (no fluff) with bold final answer and units. For tricky MCQ/MSQ options, add a brief 1-line reason why tempting distractors fail."
      ].join("\n"),
      "Write original GATE-style questions (do not copy past GATE questions). Verify every numeric calculation carefully.",
      coreDiscipline
    ].filter(Boolean).join("\n\n");
  }

  // slotKey === "pyq"
  return [
    outputInstruction(chapter, slotKey, output, "No page limit — size each solution naturally to the complexity of the question, keeping steps crisp and complete."),
    "I have attached previous-year GATE EC questions for this chapter. Solve each one cleanly as an experienced GATE ECE teacher.",
    context,
    [
      "FOR EACH QUESTION (in the order attached):",
      "- **Q<n>** (include year if shown) — *Concept tested* in one short phrase.",
      "- **Method**: 1–2 sentences on how to spot and set up the solution fast.",
      "- **Solution**: clean numbered steps, bold final answer with units.",
      "- **Trap**: 1 crisp line on the mistake students commonly make (skip if trivial)."
    ].join("\n"),
    [
      "END WITH A SHORT 'PYQ PATTERNS' SUMMARY (5–6 bullets):",
      "- Which subtopics repeat most often and which calculation shortcuts save the most time.",
      "- Cross-check against any official answer key in the attachment and flag discrepancies.",
      "- Skip off-syllabus legacy questions (8085 microprocessor, 555 timer, power amplifiers, network graphs/topology, numerical methods)."
    ].join("\n"),
    coreDiscipline
  ].filter(Boolean).join("\n\n");
}
