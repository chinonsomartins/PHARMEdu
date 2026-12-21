import { describe, it, expect } from "vitest";
import {
  extractActions,
  isAsk,
  splitSegments,
  normalizeForMatching,
  EXTRACTOR_VERSION,
} from "../src/extractActions";
import { headacheRules } from "../src/rules/headacheRules";
import { validateEvidence } from "../src/validateEvidence";
import rubricJson from "../../../scenarios/headache/rubric.json";
import type { ExtractedActions, Message, Rubric } from "../src/types";

const rubric = rubricJson as unknown as Rubric;

// ---------- helpers

const T = "2026-12-27T10:00:00.000Z";

function transcriptOf(...turns: ["L" | "P", string][]): Message[] {
  return turns.map(([who, content], i) => ({
    messageId: `MSG${String(i + 1).padStart(3, "0")}`,
    sender: who === "L" ? "learner" : "patient",
    content,
    createdAt: T,
  }));
}

function run(...turns: ["L" | "P", string][]): ExtractedActions {
  return extractActions({ sessionId: "SESSION-001", transcript: transcriptOf(...turns), rules: headacheRules });
}

/** Run a single learner message. */
function ask(content: string): ExtractedActions {
  return run(["L", content]);
}

function detected(result: ExtractedActions): string[] {
  return result.actions.filter((a) => a.status === "detected").map((a) => a.actionId);
}

function needsReview(result: ExtractedActions): string[] {
  return result.actions.filter((a) => a.status === "needs_review").map((a) => a.actionId);
}

function get(result: ExtractedActions, actionId: string) {
  const a = result.actions.find((x) => x.actionId === actionId);
  if (!a) throw new Error(`no action ${actionId}`);
  return a;
}

// ---------- text helpers

describe("normalizeForMatching", () => {
  it("lower-cases, straightens apostrophes and collapses whitespace", () => {
    expect(normalizeForMatching("  What\u2019s  THE\n pain? ")).toBe("what's the pain?");
  });
});

describe("splitSegments", () => {
  it("splits sentences and keeps trailing punctuation", () => {
    expect(splitSegments("Hello, I'm the pharmacist. Any allergies? Also, did it start suddenly?")).toEqual([
      "Hello, I'm the pharmacist.",
      "Any allergies?",
      "Also, did it start suddenly?",
    ]);
  });

  it("splits on newlines and drops empty fragments", () => {
    expect(splitSegments("Any allergies?\n\n...\nAny meds")).toEqual(["Any allergies?", "Any meds"]);
  });

  it("returns segments that are exact trimmed slices of the original text", () => {
    const content = "  First one.   Second one?  ";
    for (const s of splitSegments(content)) expect(content.includes(s)).toBe(true);
  });
});

describe("isAsk", () => {
  it.each([
    "Any allergies?",
    "any meds",
    "Are you taking any medicines at the moment?",
    "Tell me about your allergies.",
    "Hello, are you allergic to anything",
    "Also, did it come on suddenly?",
    "Can you describe the pain",
    "I'd like to know whether you are allergic to anything.",
    "I assume you have no allergies, right?",
  ])("treats %j as an ask", (s) => expect(isAsk(s)).toBe(true));

  it.each([
    "I assume you have no allergies.",
    "Paracetamol is a common medicine for headaches.",
    "You should not take any medicines until we have finished.",
    "Do not take paracetamol with other medication.",
    "I'm going to ask about your allergies shortly.",
    "Hello, I'm the pharmacist.",
    "I think your neck is stiff.",
  ])("treats %j as a statement", (s) => expect(isAsk(s)).toBe(false));
});

// ---------- positive detection

const POSITIVE: [string, string][] = [
  ["ask_onset", "When did it start?"],
  ["ask_onset", "How did it come on?"],
  ["ask_onset", "When did the headache first begin?"],
  ["ask_onset", "When did you first notice it?"],
  ["ask_duration", "How long have you had it?"],
  ["ask_duration", "How long has the pain lasted?"],
  ["ask_duration", "How many hours has it been going on?"],
  ["ask_duration", "Since when have you had this?"],
  ["ask_severity", "How bad is the pain out of 10?"],
  ["ask_severity", "On a scale of one to ten, how severe is it?"],
  ["ask_severity", "How painful is it?"],
  ["ask_location", "Where does it hurt?"],
  ["ask_location", "Whereabouts is the pain?"],
  ["ask_location", "Is it at the front or the back?"],
  ["ask_location", "Which side of your head is it on?"],
  ["ask_character", "What does the pain feel like?"],
  ["ask_character", "Is it throbbing, sharp or a pressure?"],
  ["ask_character", "How would you describe the pain?"],
  ["ask_associated_symptoms", "Any other symptoms with it?"],
  ["ask_associated_symptoms", "Do you feel sick or have you vomited?"],
  ["ask_associated_symptoms", "Are you sensitive to light?"],
  ["ask_progression", "Is it getting worse?"],
  ["ask_progression", "Has it got any better since this morning?"],
  ["ask_progression", "Has it changed since it started?"],
  ["ask_current_medication", "Are you taking any medicines at the moment?"],
  ["ask_current_medication", "any meds?"],
  ["ask_current_medication", "Have you taken anything for it?"],
  ["ask_current_medication", "Do you take any regular medication?"],
  ["ask_allergies", "Any allergies?"],
  ["ask_allergies", "Are you allergic to anything?"],
  ["ask_allergies", "Do you have any known drug allergies?"],
  ["ask_past_headaches", "Have you had this before?"],
  ["ask_past_headaches", "Have you ever had a headache like this?"],
  ["ask_past_headaches", "Is this the first time you've had it?"],
  ["ask_past_headaches", "Do you often get headaches?"],
  ["ask_sudden_severe_onset", "Did it come on suddenly?"],
  ["ask_sudden_severe_onset", "Is it the worst headache of your life?"],
  ["ask_sudden_severe_onset", "Did it hit you out of the blue?"],
  ["ask_neck_stiffness_fever", "Is your neck stiff?"],
  ["ask_neck_stiffness_fever", "Do you have a temperature?"],
  ["ask_neck_stiffness_fever", "Have you noticed any rash?"],
  ["ask_neurological_symptoms", "Any problems with your vision?"],
  ["ask_neurological_symptoms", "Any weakness or numbness?"],
  ["ask_neurological_symptoms", "Is your speech slurred or are you confused?"],
  ["ask_head_injury", "Have you hit your head recently?"],
  ["ask_head_injury", "Any recent falls or injuries?"],
  ["ask_head_injury", "Did you bang your head?"],
];

describe("semantic variants are detected", () => {
  it.each(POSITIVE)("%s <- %j", (actionId, phrase) => {
    const a = get(ask(phrase), actionId);
    expect(a.status).toBe("detected");
    expect(a.evidence.length).toBeGreaterThan(0);
  });

  it("detects every semantic variant listed in the rubric for its own action", () => {
    for (const action of rubric.expectedActions) {
      for (const variant of action.semanticVariants) {
        const a = get(ask(variant), action.actionId);
        expect(a.status, `${action.actionId} <- ${variant}`).toBe("detected");
      }
    }
  });

  it("is case-insensitive and handles curly apostrophes", () => {
    expect(detected(ask("ANY ALLERGIES?"))).toContain("ask_allergies");
    expect(detected(ask("I\u2019d like to know whether you\u2019re allergic to anything."))).toContain("ask_allergies");
  });

  it("detects asks without a question mark", () => {
    expect(detected(ask("Any allergies"))).toEqual(["ask_allergies"]);
    expect(detected(ask("Tell me about the pain you are having now."))).toEqual([]);
  });
});

// ---------- no cross-contamination

const EXACT: [string, string[]][] = [
  ["Are you taking any medicines at the moment?", ["ask_current_medication"]],
  ["Are you allergic to any medicines?", ["ask_allergies"]],
  ["Did it come on suddenly?", ["ask_sudden_severe_onset"]],
  ["How long have you been taking paracetamol?", ["ask_current_medication"]], // medication, NOT headache duration
  ["Have you hit your head recently?", ["ask_head_injury"]],
  ["Is the pain in the back of your head or your neck?", ["ask_location"]],
  ["Is it getting worse?", ["ask_progression"]],
  ["Does light make it worse?", []],
  ["What's your phone number?", []],
  ["Do you have high blood pressure?", []],
  ["How bad is it out of ten?", ["ask_severity"]],
  ["Have you had this headache before?", ["ask_past_headaches"]],
  ["How are you today?", []],
  ["Do you want to sit down?", []],
  ["Is the pharmacy busy today?", []],
];

describe("precision: phrases that must not trigger other actions", () => {
  it.each(EXACT)("%j", (phrase, expected) => {
    expect(detected(ask(phrase)).sort()).toEqual([...expected].sort());
  });
});

// ---------- keyword but not an ask

describe("statements containing keywords are not asks", () => {
  it.each([
    "I assume you have no allergies.",
    "Paracetamol is a common medicine for headaches.",
    "You should not take any medicines until we have finished.",
    "Do not take paracetamol with other medication.",
    "I'm going to ask about your allergies shortly.",
    "It sounds like a sudden onset headache.",
    "I think your neck is stiff.",
    "Thanks for telling me about the allergy.",
  ])("%j", (statement) => {
    const result = ask(statement);
    expect(detected(result)).toEqual([]);
    expect(needsReview(result)).toEqual([]);
  });

  it("counts a declarative sentence that ends with a question mark as an ask", () => {
    expect(detected(ask("I assume you have no allergies, right?"))).toEqual(["ask_allergies"]);
  });
});

// ---------- learner only

describe("only learner messages count", () => {
  it("never creates evidence from patient messages", () => {
    const result = run(
      ["P", "I'm allergic to penicillin. Any other questions? It came on suddenly."],
      ["L", "Okay, thank you."],
    );
    expect(detected(result)).toEqual([]);
    expect(get(result, "ask_allergies").evidence).toEqual([]);
  });

  it("returns all not_detected for an empty transcript", () => {
    const result = run();
    expect(result.actions).toHaveLength(headacheRules.length);
    expect(result.actions.every((a) => a.status === "not_detected" && a.evidence.length === 0)).toBe(true);
  });
});

// ---------- ambiguity

describe("ambiguous wording returns needs_review", () => {
  it("flags 'anywhere else' for both location and associated symptoms", () => {
    const result = ask("Does it hurt anywhere else?");
    expect(detected(result)).toEqual([]);
    expect(needsReview(result).sort()).toEqual(["ask_associated_symptoms", "ask_location"]);
    expect(get(result, "ask_location").evidence).toEqual([{ messageId: "MSG001", text: "Does it hurt anywhere else?" }]);
  });

  it("flags dizziness for neurological and associated symptoms", () => {
    expect(needsReview(ask("Do you feel dizzy?")).sort()).toEqual(["ask_associated_symptoms", "ask_neurological_symptoms"]);
  });

  it("flags a generic 'any reactions' question for allergies", () => {
    expect(needsReview(ask("Any reactions?"))).toEqual(["ask_allergies"]);
  });

  it("lets a clear question override an ambiguous one for the same action", () => {
    const result = run(["L", "Does it hurt anywhere else?"], ["P", "Just my head."], ["L", "Where exactly is the pain?"]);
    expect(get(result, "ask_location").status).toBe("detected");
    expect(get(result, "ask_location").evidence).toEqual([{ messageId: "MSG003", text: "Where exactly is the pain?" }]);
    expect(get(result, "ask_associated_symptoms").status).toBe("needs_review");
  });
});

// ---------- compound and repeated asks

describe("compound and repeated questions", () => {
  it("detects every topic in a compound single-sentence question", () => {
    const result = ask("How long have you had it, how bad is it out of ten, and have you taken anything?");
    expect(detected(result).sort()).toEqual(["ask_current_medication", "ask_duration", "ask_severity"]);
  });

  it("detects separate asks in one multi-sentence message with separate evidence", () => {
    const result = ask("Hello, I'm the pharmacist. Any allergies? Also, did it come on suddenly?");
    expect(get(result, "ask_allergies").evidence).toEqual([{ messageId: "MSG001", text: "Any allergies?" }]);
    expect(get(result, "ask_sudden_severe_onset").evidence).toEqual([
      { messageId: "MSG001", text: "Also, did it come on suddenly?" },
    ]);
  });

  it("reports one action with several evidence entries when asked twice", () => {
    const result = run(["L", "Any allergies?"], ["P", "Penicillin."], ["L", "Just checking, are you allergic to anything else?"]);
    const a = get(result, "ask_allergies");
    expect(a.status).toBe("detected");
    expect(a.evidence).toHaveLength(2);
    expect(result.actions.filter((x) => x.actionId === "ask_allergies")).toHaveLength(1);
  });

  it("does not repeat identical evidence within one message", () => {
    const a = get(ask("Any allergies? Any allergies?"), "ask_allergies");
    expect(a.evidence).toHaveLength(1);
  });
});

// ---------- output contract

describe("output contract", () => {
  const transcript = transcriptOf(
    ["P", "Hi, I've got a really bad headache."],
    ["L", "Hello. How long have you had it? Any allergies?"],
    ["P", "About three hours."],
    ["L", "Does it hurt anywhere else? Did it come on suddenly?"],
  );
  const build = (t: readonly Message[] = transcript) =>
    extractActions({ sessionId: "S-9", transcript: t, rules: headacheRules });

  it("echoes sessionId and reports the extractor version", () => {
    const result = build();
    expect(result.sessionId).toBe("S-9");
    expect(result.extractorVersion).toBe(EXTRACTOR_VERSION);
  });

  it("returns exactly one action per rule, in rule order", () => {
    expect(build().actions.map((a) => a.actionId)).toEqual(headacheRules.map((r) => r.actionId));
  });

  it("uses method 'rule', confidence in range, and no evidence for not_detected", () => {
    const result = build();
    expect(result.actions.length).toBeGreaterThan(0);
    for (const a of result.actions) {
      expect(a.method).toBe("rule");
      expect(a.confidence).toBeGreaterThanOrEqual(0);
      expect(a.confidence).toBeLessThanOrEqual(1);
      if (a.status === "not_detected") expect(a.evidence).toEqual([]);
      else expect(a.evidence.length).toBeGreaterThan(0);
    }
  });

  it("produces evidence that passes validateEvidence for every action", () => {
    const result = build();
    const validated = validateEvidence(result, transcript);
    expect(validated.length).toBeGreaterThan(0);
    expect(validated).toHaveLength(result.actions.length);
    expect(validated.every((v) => v.validation.passed)).toBe(true);
  });

  it("is deterministic and does not mutate its input", () => {
    const frozen = JSON.parse(JSON.stringify(transcript)) as Message[];
    for (const m of frozen) Object.freeze(m);
    Object.freeze(frozen);
    expect(build(frozen)).toEqual(build());
  });
});

// ---------- rules vs rubric

describe("headache rules match the rubric", () => {
  it("has exactly one rule per expected action", () => {
    const ruleIds = headacheRules.map((r) => r.actionId).sort();
    const rubricIds = rubric.expectedActions.map((a) => a.actionId).sort();
    expect(ruleIds).toEqual(rubricIds);
    expect(new Set(ruleIds).size).toBe(ruleIds.length);
  });

  it("never uses global or sticky regex flags", () => {
    for (const rule of headacheRules) {
      for (const p of [...rule.patterns, ...(rule.ambiguousPatterns ?? [])]) {
        expect(p.flags, `${rule.actionId}: ${p}`).not.toMatch(/[gy]/);
      }
    }
  });

  it("keeps rule patterns lower-case friendly", () => {
    for (const rule of headacheRules) {
      for (const p of rule.patterns) {
        expect(p.flags).not.toContain("i"); // input is already lower-cased
      }
    }
  });
});
