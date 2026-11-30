import { SLOTS, SUBJECTS, subjectIdOf, subjectOf, codeOf } from "./syllabus.js";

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
    return "Math: write equations in clean Unicode (e.g., ω₀ = 1/√(LC), V_out = −(R_f/R_in)·V_in) on their own centered lines. Avoid raw LaTeX backslashes so nothing breaks in PDF export.";
  }
  return "Math: typeset all equations cleanly as real rendered math (fractions, subscripts, Greek letters, matrices, integrals) on their own spacious centered lines — never leave raw LaTeX like \\frac or $...$ visible.";
}

function outputInstruction(chapter, slotKey, outputMode, lengthGuidance, compact = false) {
  const fileName = cleanFileName(chapter, slotKey);
  if (outputMode === "chat") {
    return `OUTPUT: Reply directly in clean, spacious Markdown (no PDF needed). ${lengthGuidance}`;
  }
  const typo = compact
    ? "A4 pages, 2.0 cm margins, clean sans-serif font (11 pt body, 1.45 line spacing), generous cell padding in tables, and clear gaps between sections."
    : "A4 pages, 2.2 cm margins on all sides, clean modern sans-serif body font at 11.5–12 pt with 1.55 line spacing, and page numbers in the footer.";
  const spacing = compact
    ? "Keep it scannable and airy — never cram rows or formulas together."
    : "GENEROUS BREATHING SPACE: leave 22–26 pt of open space above every numbered section heading, 12 pt between paragraphs and list items, and 14 pt above/below every formula box, table, and worked example. Keep ~30–35% of every page as clean white space so it feels calm and effortless to study on a screen or printout.";

  return [
    `OUTPUT: Generate a single downloadable PDF named "${fileName}.pdf". In chat, reply only with the download link and the page count.`,
    `PDF LAYOUT & BREATHING ROOM: ${typo} ${spacing} NO title page, NO table of contents, and NO forced page break before every heading (let sections flow naturally, just avoid splitting a short box or worked example awkwardly across pages). ${lengthGuidance}`
  ].join("\n");
}

/**
 * Simple-to-study, spacious, concept-driven GATE EC 2027 prompts:
 * - Friendly teacher voice (plain intuition first, zero dense textbook walls).
 * - Generous whitespace & short scannable chunks (max 2–3 short lines per paragraph).
 * - No artificial page caps — length follows the concept naturally, without fluff or cramming.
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

  const studyStyle = [
    "WRITING & CLARITY RULES (very important):",
    "- Write like a great human teacher explaining to a smart beginner — plain, simple English first, formal math second. Avoid dense, dry textbook prose.",
    "- Keep every paragraph SHORT (max 2–3 lines, one clear idea per paragraph). Never pack 3 rules or 3 examples into one paragraph — put each on its own clean bullet line.",
    "- Give every key formula its own centered box/line with open space around it. Only explain non-obvious symbols, units, and validity conditions (don't waste lines defining obvious letters like V, I, R, t).",
    "- Use clean comparison tables whenever contrasting 2+ cases, tests, or circuits.",
    "- DIAGRAMS (use clean vector SVG): whenever a visual helps (circuits, schematics, block/signal-flow diagrams, waveforms, pole-zero/Bode/Nyquist/root-locus plots, energy bands, logic/timing diagrams, spectra, or EM geometry), draw a crisp, minimal vector SVG diagram and embed it properly in the PDF — NEVER use ASCII art or 'Figure: ...' text placeholders. Give every SVG an explicit viewBox, clean light background, sharp dark strokes (1.5–2 px), one subtle accent color for signals/currents/highlights, clear arrows and polarity markings (+/−), readable sans-serif labels with zero overlapping or clipped text, and a short 1-line caption with breathing space above and below.",
    "- State sign/reference conventions clearly where needed" + (chapter.read ? ` (aligned with ${chapter.read}).` : "."),
    "- Recompute every numerical answer twice before finalizing. Only cite a GATE year or marks when verified from a real source — never guess or invent them.",
    `- ${mathInstruction(math)}`
  ].join("\n");

  if (slotKey === "notes") {
    return [
      outputInstruction(
        chapter,
        slotKey,
        output,
        "No artificial page limit — let the length match the depth of the concepts naturally. Never pad with fluff, and never cram or rush later subtopics."
      ),
      "Act as a clear, patient GATE ECE teacher writing clean, easy-to-study notes for a student learning this chapter from scratch.",
      context,
      "SUBTOPICS TO COVER (cover every subtopic clearly in order; group closely related ones only if it reads more naturally):\n" + numbered(subs),
      [
        "STRUCTURE:",
        "- Opening (3 short bullets max): what this chapter is about in plain words and what GATE usually tests here.",
        "- For each subtopic:",
        "  1. Plain intuition first (1–2 simple sentences — how to think about it visually or practically).",
        "  2. Clean step-by-step explanation in short paragraphs or spaced bullets, paired with crisp vector SVG diagrams wherever a circuit, plot, waveform, or visual sketch makes the idea click faster (include derivations only where GATE tests the reasoning).",
        "  3. Key formula(s) in a clean light-tinted box on their own line, with only non-obvious conditions/units.",
        "  4. Quick 'How to spot / test in GATE' bullet points where helpful.",
        "- Worked Examples: include 5–6 well-chosen GATE-level examples placed right after the concepts they illustrate (covering the main exam problem types, not forced on trivial points). Put each example in a clean shaded box with Given → Step-by-step working (one step per line) → Bold final answer with units.",
        "- Closing section — 'Common Exam Traps': 5–7 crisp, spaced one-line bullets" + (traps.length ? " (make sure these are covered)." : ".")
      ].join("\n"),
      traps.length ? "Key traps to include:\n" + bullets(traps) : "",
      formulaNames.length ? "Standard formulas to include:\n" + bullets(formulaNames) : "",
      studyStyle
    ].filter(Boolean).join("\n\n");
  }

  if (slotKey === "revision") {
    return [
      outputInstruction(
        chapter,
        slotKey,
        output,
        "No fixed page limit — keep it concise and clean, sized naturally to the chapter's formulas and shortcuts with comfortable breathing room.",
        true
      ),
      "Create a clean, spacious, easy-to-scan GATE 2027 EC Revision & Formula Sheet for quick recall before tests.",
      context,
      "TOPICS TO COVER:\n" + numbered(subs),
      [
        "STRUCTURE:",
        "1. Formula Reference Tables (grouped by subtopic): columns `Formula | Meaning & When to Use | Watch Out` with generous row padding.",
        "2. Must-Remember Concepts & Shortcuts: short, crisp bullets (one clear idea per bullet, plenty of line spacing).",
        "3. Top Exam Traps: 5–6 one-line mistakes that commonly cost marks.",
        "4. Quick Self-Check: 6–8 one-line prompts ('Can I quickly solve / identify …?')."
      ].join("\n"),
      formulaNames.length ? "Include all of these standard formulas:\n" + bullets(formulaNames) : "",
      traps.length ? "Include these traps:\n" + bullets(traps) : "",
      studyStyle
    ].filter(Boolean).join("\n\n");
  }

  if (slotKey === "practice") {
    return [
      outputInstruction(
        chapter,
        slotKey,
        output,
        "No page limit — give every question and solution comfortable white space so it's pleasant to solve and review."
      ),
      "Create a focused GATE 2027 EC practice set of 10 original questions on this chapter: 3 easy (1 mark), 5 standard GATE level (2 marks), and 2 hard multi-concept (2 marks). Mix MCQ, MSQ, and NAT (give acceptable numeric range for NAT).",
      context,
      "Spread the 10 questions across these subtopics:\n" + bullets(subs),
      [
        "LAYOUT:",
        "## Part 1: Questions (Q1–Q10)",
        "Label each `[Easy/Medium/Hard · MCQ/MSQ/NAT · 1M/2M]`. Include a clean vector SVG diagram for any question involving a circuit, waveform, block diagram, or plot. Put each option `(A)` to `(D)` on its own line with generous spacing between questions. No answers here.",
        "## Part 2: Answer Key",
        "Clean table: `Q | Answer | Concept Tested`.",
        "## Part 3: Clear Step-by-Step Solutions",
        "One short heading per question, numbered steps (one step per line), bold final answer with units, and a brief note on tempting wrong options where helpful."
      ].join("\n"),
      "Write original GATE-style questions (do not copy past GATE questions). Verify every numeric calculation twice.",
      studyStyle
    ].filter(Boolean).join("\n\n");
  }

  // slotKey === "pyq"
  const sid = subjectIdOf(chapter.id);
  const examSideFallback = `https://questions.examside.com/past-years/gate/gate-ece/${SUBJECTS[sid]?.examside || ""}`;
  const pyqSources = chapter.pyq && chapter.pyq.length
    ? chapter.pyq.map(p => `- ${p.label}: ${p.url}`).join("\n")
    : `- ${subj ? subj.name : "GATE ECE"} on ExamSide: ${examSideFallback}`;

  return [
    outputInstruction(
      chapter,
      slotKey,
      output,
      "No page limit — give each question clean breathing space proportional to its complexity."
    ),
    "Use web search yourself to find and compile a strong, representative set of real previous-year GATE EC (ECE) questions for the chapter below, then solve each one clearly as an experienced GATE ECE teacher. I am NOT attaching the papers — search and verify them yourself.",
    context,
    "SUBTOPICS TO COVER WITH PYQs:\n" + bullets(subs),
    "STARTING SOURCES TO SEARCH (also check GateOverflow / official IIT GATE EC papers to verify exact wording & official keys):\n" + pyqSources,
    [
      "SELECTION RULES:",
      "- Pick ~15–20 real, verified GATE EC questions spanning recent years (especially 2015–2026) plus classic high-yield older GATE EC questions, spread across the subtopics above (skip near-duplicates).",
      chapter.new2027
        ? "- Note: this topic is new or newly emphasized in GATE EC 2027. Where GATE EC has few past questions, also pull relevant verified GATE CS / EE / IN PYQs that match the 2027 EC syllabus (label the paper clearly, e.g. GATE CS 2022)."
        : "- Stick strictly to the GATE 2027 EC syllabus. Skip off-syllabus legacy questions (8085 microprocessor, 555 timer, power amplifiers, network graphs/topology, numerical methods).",
      "- Only include genuine GATE questions verified via your search — never fabricate a question or guess a year/set. Cross-check every final answer against the official GATE answer key."
    ].join("\n"),
    [
      "FOR EACH QUESTION (grouped or ordered cleanly):",
      "- **Q<n> — [GATE EC <Year> · 1M/2M · MCQ/MSQ/NAT]** followed by the full question statement, a clean vector SVG diagram if the question has a circuit/plot/waveform, and options if MCQ/MSQ.",
      "- **Concept tested**: one short phrase.",
      "- **Approach**: 1–2 simple sentences on how to recognise and start the problem fast.",
      "- **Solution**: clean numbered steps, one step per line, bold final answer with units.",
      "- **Trap**: 1 short line on the mistake students commonly make (skip if trivial)."
    ].join("\n"),
    [
      "END WITH 'PYQ PATTERNS' (5–6 spaced bullets):",
      "- Which subtopics repeat most often and which calculation shortcuts save the most time in the exam."
    ].join("\n"),
    studyStyle
  ].filter(Boolean).join("\n\n");
}
