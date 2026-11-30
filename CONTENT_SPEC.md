# Chapter content spec (GATE EC 2027 planner)

The student is starting GATE EC 2027 from scratch (exam 6–21 Feb 2027, IIT Madras organizes).
They have no textbooks or coaching; they rely on ChatGPT/Gemini-made PDFs. The planner page is their
one place for: study order, per-chapter subtopic checklist, key formulas, common traps, links to
chapter-wise previous-year questions (PYQs), and original GATE-style practice problems with solutions.

## Output: one JSON file per subject

Path: `C:\Users\kames\Documents\gate2027\planner\data\<subjectId>.json` — UTF-8, valid JSON
(validate with `python -c "import json;json.load(open(r'<path>',encoding='utf-8'))"`).

```json
{
  "id": "net",
  "name": "Network Theory",
  "section": "Section 2: Networks, Signals and Systems",
  "approach": "2–3 sentences: how to study this subject for GATE, what to master first, what scores easily.",
  "chapters": [
    {
      "id": "net1",
      "title": "Circuit analysis basics",
      "priority": "high",            // high | medium | low — how much GATE rewards it
      "new2027": false,               // true only if the topic is NEW in the 2027 syllabus (see list given to you)
      "syllabus": "Exact phrase(s) from the official 2027 syllabus this chapter covers",
      "subtopics": ["8–14 short checklist items, each a concrete thing to learn"],
      "formulas": [
        {"name": "Thevenin resistance (dependent sources)", "tex": "R_{th} = \\frac{V_{oc}}{I_{sc}}"}
      ],
      "traps": ["3–5 common mistakes / exam traps, one sentence each"],
      "pyq": [ {"label": "Network Theorems", "url": "https://questions.examside.com/past-years/gate/gate-ece/network-theory/network-theorems"} ],
      "pyqTip": "1–2 sentences: what GATE typically asks from this chapter and what to focus on. Qualitative only — do NOT invent counts or years.",
      "read": "Standard textbook + chapter(s), e.g. 'Hayt, Kemmerly & Durbin — Engineering Circuit Analysis, ch. 3–5'",
      "problems": [
        {
          "level": 1,                 // 1 = warm-up, 2 = GATE standard, 3 = GATE hard / multi-concept
          "type": "NAT",              // MCQ | MSQ | NAT  (GATE formats)
          "q": "Question text. Inline math as $...$, display math as $$...$$.",
          "options": ["(A) ...", "(B) ...", "(C) ...", "(D) ..."],   // only for MCQ/MSQ
          "answer": "Final answer, e.g. '2.5 (range 2.45 to 2.55)' or '(B)' or '(A), (C)'",
          "solution": "Full worked solution, step by step, with $...$ math. 3–10 sentences."
        }
      ]
    }
  ]
}
```

## Rules

- Use EXACTLY the chapter ids, titles and order assigned to you. Don't add or drop chapters.
- **Math**: LaTeX for MathJax. In JSON every backslash is doubled (`\\frac`). Inline `$...$`, display `$$...$$`.
  Formula `tex` fields are bare LaTeX (no `$`). Don't use `\begin{align}`; use `\begin{aligned}` inside `$$` if needed.
  To show a literal dollar sign write `\\$`... but avoid it entirely.
- **Formulas**: 6–12 per chapter, the ones a GATE aspirant must know cold. Correct conventions (state them in `name` when ambiguous).
- **Problems**: exactly 3 per chapter — one level 1, one level 2, one level 3. Mix MCQ/MSQ/NAT across the subject.
  Original problems written by you, in GATE style. Do NOT copy actual GATE questions.
  Level 3 must be genuinely hard: multi-step or combining two concepts, like the hardest GATE 2-mark questions.
  **Every numeric answer must be verified by running Python** (numpy/scipy/sympy are installed) before you
  write it in. If a check disagrees, fix the problem. For MCQ, make sure exactly one option is right; for MSQ, state all correct options.
  NAT answers: give the value and a sensible acceptance range.
- **PYQ links**: use ONLY URLs from the ExamSide list given to you (exact strings). Map each chapter to the 1–3 most relevant ExamSide chapters.
  If an ExamSide chapter mixes in topics no longer in the 2027 syllabus, say which to skip in `pyqTip`.
- **Accuracy over volume.** No made-up statistics, years, question counts or book chapter numbers you're unsure of
  (if unsure of chapter numbers, give the book and the chapter title instead).
- Write plainly and concisely, as a good teacher would. No emoji.
- When done, reply with: the file path(s), chapter count, problem count, and any problem you dropped or fixed after the Python check.

## Official GATE 2027 EC syllabus (verbatim, IIT Madras)

Section 1: Engineering Mathematics
- Linear Algebra: Vector space, basis, linear dependence and independence, matrix algebra, eigen values and eigen vectors, rank, solution of linear equations - existence and uniqueness.
- Calculus: Mean value theorems, theorems of integral calculus, evaluation of definite and improper integrals, partial derivatives, maxima and minima, multiple integrals, line, surface and volume integrals, Taylor series.
- Differential Equations: Linear differential equations, Euler-Cauchy equation, Nonhomogeneous equations, methods of solution using variation of parameters, complementary function and particular integral, partial differential equations, variable separable method, initial and boundary value problems.
- Vector Analysis: Vectors in plane and space, vector operations, gradient, divergence and curl, Gauss's, Green's and Stokes' theorems.
- Complex Analysis: Analytic functions, Cauchy's integral theorem, Cauchy's integral formula, sequences, series, convergence tests, Taylor and Laurent series, residue theorem.
- Probability and Statistics: Mean, median, mode, standard deviation, combinatorial probability, probability distributions, binomial distribution, Poisson distribution, exponential distribution, normal distribution, joint and conditional probability, correlation and regression analysis.

Section 2: Networks, Signals and Systems
- Circuit Analysis: Node and mesh analysis, superposition, Thevenin's theorem, Norton's theorem, reciprocity. Sinusoidal steady state analysis: phasors, complex power, maximum power transfer.
- Time and frequency domain analysis of linear circuits: RL, RC and RLC circuits, solution of network equations using Laplace transform. Linear 2-port network parameters, wye-delta transformation.
- LTI systems: definition and properties, causality, stability, impulse response, convolution, poles and zeroes, frequency response, group delay, phase delay.
- Continuous-time Signals: Fourier series and Fourier transform, Nyquist sampling theorem, sampling and reconstruction.
- Discrete-time Signals: DTFT, DFT, z-transform, FIR and IIR filter design.

Section 3: Electronic Devices
- Formation of energy bands in solids, energy bands in intrinsic and extrinsic semiconductors, equilibrium carrier concentration, direct and indirect band-gap semiconductors.
- Carrier Transport: Diffusion current, drift current, mobility and resistivity, generation and recombination of carriers, Poisson and continuity equations.
- P-N junction, Zener diode, BJT, MOS capacitor, MOSFET, scaling in MOSFETs, LED, photo diode and solar cell.

Section 4: Analog Circuits
- Diode Circuits: Clipping, clamping and rectifiers.
- BJT and MOSFET Amplifiers: Biasing, AC coupling, small signal analysis, frequency response. Current mirrors and differential amplifiers.
- Op-amp Circuits: Amplifiers, summers, differentiators, integrators, active filters, Schmitt trigger and oscillators, dominant-pole (Miller) compensation, phase margin.

Section 5: Digital Circuits
- Number Representations: Binary, integer and floating-point numbers.
- Combinatorial circuits: Boolean algebra, minimization of functions using Boolean identities and Karnaugh map, logic gates and their static CMOS implementations, arithmetic circuits, code converters, multiplexers, decoders.
- Sequential Circuits: Latches and flip-flops, counters, shift-registers, finite state machines, propagation delay, setup and hold time, critical path delay.
- Data Converters: Sample and hold circuits, ADCs and DACs.
- Semiconductor Memories: ROM, SRAM, DRAM.
- Computer Organization: Machine instructions and addressing modes, ALU, data-path and control unit, instruction pipelining.

Section 6: Control Systems
- Basic control system components; Feedback principle; Transfer function; Block diagram representation; Signal flow graph; Transient and steady-state analysis of LTI systems; Frequency response; Routh-Hurwitz and Nyquist stability criteria; Bode and root-locus plots; compensators, PID controller; State variable model and solution of state equation of LTI systems.

Section 7: Communications
- Random Processes: Autocorrelation and power spectral density, properties of white noise, filtering of random signals through LTI systems.
- Analog Communications: Amplitude modulation and demodulation, angle modulation and demodulation, spectra of AM and FM, super heterodyne receivers.
- Information Theory: Entropy, source coding, mutual information and channel capacity theorem.
- Digital Communications: PCM, DPCM, digital modulation schemes (ASK, PSK, FSK, QAM), bandwidth, inter-symbol interference, MAP, ML detection, matched filter receiver, SNR and BER. Fundamentals of error correction, Hamming codes, CRC.

Section 8: Electromagnetics
- Maxwell's Equations: Differential and integral forms and their interpretation, boundary conditions, wave equation, Poynting vector.
- Plane Waves and Properties: Reflection and refraction, polarization, phase and group velocity, propagation through various media, skin depth.
- Transmission Lines: Equations, characteristic impedance, impedance matching, impedance transformation, S-parameters, Smith chart. Rectangular and circular waveguides, light propagation in optical fibers, dipole and monopole antennas, linear antenna arrays.

General Aptitude (common to all papers, 15 marks): Verbal aptitude, Quantitative aptitude, Analytical aptitude, Spatial aptitude.

Topics new or newly explicit in 2027 (set new2027: true on chapters built mainly around them):
Computer organization (instructions, addressing modes, ALU, datapath, control unit, pipelining); error-correction fundamentals,
Hamming codes, CRC; FIR and IIR filter design; floating-point numbers; static CMOS gate implementation; timing (propagation delay,
setup/hold, critical path); LED, photodiode, solar cell; dominant-pole (Miller) compensation and phase margin of op-amps;
correlation and regression; Euler-Cauchy and variation of parameters; group delay and phase delay.
Dropped vs older syllabi (tell the student to SKIP these PYQs): 8085 microprocessor, 555 timer, power amplifiers, network graphs/topology,
numerical methods.

## ExamSide chapter-wise PYQ URLs (use these exact strings only)

Base: https://questions.examside.com/past-years/gate/gate-ece/

Engineering Mathematics: engineering-mathematics/probability-and-statistics, engineering-mathematics/linear-algebra,
engineering-mathematics/complex-variable, engineering-mathematics/transform-theory, engineering-mathematics/vector-calculus,
engineering-mathematics/differential-equations, engineering-mathematics/calculus, engineering-mathematics/numerical-methods (off-syllabus)

Network Theory: network-theory/network-elements, network-theory/state-equations-for-networks, network-theory/network-graphs (off-syllabus),
network-theory/miscellaneous, network-theory/sinusoidal-steady-state-response, network-theory/network-theorems,
network-theory/two-port-networks, network-theory/transient-response

Signals and Systems: signals-and-systems/discrete-fourier-transform-and-fast-fourier-transform,
signals-and-systems/discrete-time-signal-fourier-series-fourier-transform, signals-and-systems/continuous-time-signal-laplace-transform,
signals-and-systems/fourier-transform, signals-and-systems/representation-of-continuous-time-signal-fourier-series,
signals-and-systems/transmission-of-signal-through-continuous-time-lti-systems, signals-and-systems/miscellaneous,
signals-and-systems/sampling, signals-and-systems/continuous-time-linear-invariant-system,
signals-and-systems/discrete-time-linear-time-invariant-systems, signals-and-systems/discrete-time-signal-z-transform,
signals-and-systems/transmission-of-signal-through-discrete-time-lti-systems

Electronic Devices and VLSI: electronic-devices-and-vlsi/ic-basics-and-mosfet, electronic-devices-and-vlsi/pn-junction,
electronic-devices-and-vlsi/bjt-and-fet, electronic-devices-and-vlsi/semiconductor-physics

Analog Circuits: analog-circuits/oscillators, analog-circuits/operational-amplifier, analog-circuits/555-timer (off-syllabus),
analog-circuits/diodes, analog-circuits/fet-and-mosfet, analog-circuits/power-amplifier (off-syllabus), analog-circuits/frequency-response,
analog-circuits/bipolar-junction-transistor, analog-circuits/feedback-amplifier

Digital Circuits: digital-circuits/sequential-circuits, digital-circuits/number-system-and-code-convertions, digital-circuits/logic-gates,
digital-circuits/combinational-circuits, digital-circuits/semiconductor-memories, digital-circuits/logic-families,
digital-circuits/analog-to-digital-and-digital-to-analog-converters, digital-circuits/boolean-algebra
(Microprocessors 8085 is off-syllabus; there is no ExamSide EC chapter for computer organization — for dc10 use no pyq link
and say in pyqTip that this is new in 2027, so practise from the problems here and from GATE CS papers' computer-organization questions.)

Control Systems: control-systems/stability, control-systems/frequency-response-analysis, control-systems/compensators,
control-systems/state-space-analysis, control-systems/root-locus-diagram, control-systems/signal-flow-graph-and-block-diagram,
control-systems/time-response-analysis, control-systems/basic-of-control-systems

Communications: communications/fundamentals-of-information-theory, communications/noise-in-digital-communication,
communications/digital-communication-systems, communications/random-signals-and-noise, communications/analog-communication-systems

Electromagnetics: electromagnetics/maxwell-equations, electromagnetics/transmission-lines, electromagnetics/uniform-plane-waves,
electromagnetics/antennas, electromagnetics/waveguides, electromagnetics/miscellaneous

General Aptitude: general-aptitude/verbal-ability, general-aptitude/logical-reasoning, general-aptitude/numerical-ability
