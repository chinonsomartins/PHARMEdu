import { describe, it, expect } from "vitest";
import { validateEvidence, normalizeQuote } from "../src/validateEvidence";
import type { ExtractedAction, ExtractedActions, Message } from "../src/types";

// ---------- helpers

const T = "2026-12-27T10:00:00.000Z";

const transcript: Message[] = [
  { messageId: "MSG001", sender: "patient", createdAt: T, content: "Hi, I've got a really bad headache and I'm not sure what to take for it." },
  { messageId: "MSG002", sender: "learner", createdAt: T, content: "Hello, I'm the pharmacist. Are you taking any medicines at the moment?" },
  { messageId: "MSG003", sender: "patient", createdAt: T, content: "I took two paracetamol a couple of hours ago." },
  { messageId: "MSG004", sender: "learner", createdAt: T, content: "Any allergies?  Also,\n did it come on suddenly?" },
  { messageId: "MSG005", sender: "learner", createdAt: T, content: "I assume you have no allergies." },
  { messageId: "MSG006", sender: "learner", createdAt: T, content: "Is it a café-style espresso headache?" }, // composed é
];

function action(overrides: Partial<ExtractedAction> = {}): ExtractedAction {
  return {
    actionId: "ask_current_medication",
    status: "detected",
    confidence: 0.9,
    method: "rule",
    evidence: [{ messageId: "MSG002", text: "Are you taking any medicines at the moment?" }],
    ...overrides,
  };
}

function extracted(...actions: ExtractedAction[]): ExtractedActions {
  return { sessionId: "SESSION-001", extractorVersion: "test", actions };
}

function validateOne(a: ExtractedAction, t: readonly Message[] = transcript) {
  const result = validateEvidence(extracted(a), t);
  expect(result).toHaveLength(1);
  return result[0]!;
}

function deepFreeze<T>(obj: T): T {
  if (obj && typeof obj === "object") {
    Object.freeze(obj);
    for (const v of Object.values(obj as Record<string, unknown>)) deepFreeze(v);
  }
  return obj;
}

// ---------- valid evidence

describe("valid evidence", () => {
  it("passes a detected action whose quote is in a learner message", () => {
    const v = validateOne(action());
    expect(v.validation.passed).toBe(true);
    expect(v.validation.rejectionReason).toBeUndefined();
  });

  it("preserves the original action fields", () => {
    const v = validateOne(action({ confidence: 0.42, method: "model_candidate" }));
    expect(v.actionId).toBe("ask_current_medication");
    expect(v.status).toBe("detected");
    expect(v.confidence).toBe(0.42);
    expect(v.method).toBe("model_candidate");
    expect(v.evidence).toEqual([{ messageId: "MSG002", text: "Are you taking any medicines at the moment?" }]);
  });

  it("accepts a quote that is a substring of a longer message", () => {
    const v = validateOne(action({ evidence: [{ messageId: "MSG002", text: "taking any medicines" }] }));
    expect(v.validation.passed).toBe(true);
  });

  it("accepts several valid evidence entries", () => {
    const v = validateOne(
      action({
        actionId: "ask_allergies",
        evidence: [
          { messageId: "MSG004", text: "Any allergies?" },
          { messageId: "MSG005", text: "no allergies" },
        ],
      }),
    );
    expect(v.validation.passed).toBe(true);
  });

  it("does not let confidence influence validation", () => {
    expect(validateOne(action({ confidence: 0 })).validation.passed).toBe(true);
    expect(validateOne(action({ evidence: [{ messageId: "NOPE", text: "x" }], confidence: 1 })).validation.passed).toBe(false);
  });
});

// ---------- normalisation

describe("quote normalisation", () => {
  it("collapses runs of whitespace and newlines when matching", () => {
    const v = validateOne(
      action({ actionId: "ask_sudden_severe_onset", evidence: [{ messageId: "MSG004", text: "Also, did it come on suddenly?" }] }),
    );
    expect(v.validation.passed).toBe(true);
  });

  it("ignores leading and trailing whitespace in the quote", () => {
    const v = validateOne(action({ evidence: [{ messageId: "MSG002", text: "  taking any medicines \n" }] }));
    expect(v.validation.passed).toBe(true);
  });

  it("matches composed and decomposed Unicode forms", () => {
    const decomposed = "cafe\u0301-style";
    const v = validateOne(action({ evidence: [{ messageId: "MSG006", text: decomposed }] }));
    expect(v.validation.passed).toBe(true);
  });

  it("is case-sensitive", () => {
    const v = validateOne(action({ evidence: [{ messageId: "MSG002", text: "ARE YOU TAKING ANY MEDICINES" }] }));
    expect(v.validation).toEqual({ passed: false, rejectionReason: "quote_mismatch" });
  });

  it("is punctuation-sensitive", () => {
    const v = validateOne(action({ evidence: [{ messageId: "MSG002", text: "taking any medicines at the moment." }] }));
    expect(v.validation).toEqual({ passed: false, rejectionReason: "quote_mismatch" });
  });

  it("exposes normalizeQuote as a pure helper", () => {
    expect(normalizeQuote("  a \n\t b  ")).toBe("a b");
    expect(normalizeQuote("cafe\u0301")).toBe("caf\u00e9");
  });
});

// ---------- rejections

describe("rejected evidence", () => {
  it("rejects a message ID that is not in the transcript", () => {
    const v = validateOne(action({ evidence: [{ messageId: "MSG999", text: "taking any medicines" }] }));
    expect(v.validation).toEqual({ passed: false, rejectionReason: "missing_message" });
  });

  it("rejects evidence cited from a patient message", () => {
    const v = validateOne(action({ evidence: [{ messageId: "MSG003", text: "two paracetamol" }] }));
    expect(v.validation).toEqual({ passed: false, rejectionReason: "wrong_sender" });
  });

  it("rejects a quote that does not appear in the cited message", () => {
    const v = validateOne(action({ evidence: [{ messageId: "MSG002", text: "Do you take any tablets?" }] }));
    expect(v.validation).toEqual({ passed: false, rejectionReason: "quote_mismatch" });
  });

  it("rejects a real quote cited against the wrong message", () => {
    const v = validateOne(action({ evidence: [{ messageId: "MSG005", text: "taking any medicines" }] }));
    expect(v.validation).toEqual({ passed: false, rejectionReason: "quote_mismatch" });
  });

  it("rejects an empty quote (an empty string is a substring of everything)", () => {
    const v = validateOne(action({ evidence: [{ messageId: "MSG002", text: "" }] }));
    expect(v.validation).toEqual({ passed: false, rejectionReason: "quote_mismatch" });
  });

  it("rejects a whitespace-only quote", () => {
    const v = validateOne(action({ evidence: [{ messageId: "MSG002", text: " \n\t " }] }));
    expect(v.validation).toEqual({ passed: false, rejectionReason: "quote_mismatch" });
  });

  it("rejects a detected action with no evidence", () => {
    const v = validateOne(action({ evidence: [] }));
    expect(v.validation).toEqual({ passed: false, rejectionReason: "no_evidence" });
  });

  it("fails closed: one invalid entry rejects the whole action", () => {
    const v = validateOne(
      action({
        evidence: [
          { messageId: "MSG002", text: "taking any medicines" },
          { messageId: "MSG999", text: "fabricated" },
        ],
      }),
    );
    expect(v.validation).toEqual({ passed: false, rejectionReason: "missing_message" });
  });

  it("reports the first failing entry's reason", () => {
    const v = validateOne(
      action({
        evidence: [
          { messageId: "MSG003", text: "two paracetamol" },
          { messageId: "MSG999", text: "x" },
        ],
      }),
    );
    expect(v.validation.rejectionReason).toBe("wrong_sender");
  });

  it("checks sender before quote text", () => {
    const v = validateOne(action({ evidence: [{ messageId: "MSG003", text: "this text is not in the message" }] }));
    expect(v.validation.rejectionReason).toBe("wrong_sender");
  });

  it("validates model candidates exactly like rule matches", () => {
    const v = validateOne(action({ method: "model_candidate", evidence: [{ messageId: "MSG999", text: "x" }] }));
    expect(v.validation.passed).toBe(false);
  });
});

// ---------- statuses

describe("status handling", () => {
  it("passes not_detected with no evidence", () => {
    const v = validateOne(action({ status: "not_detected", confidence: 0, evidence: [] }));
    expect(v.validation.passed).toBe(true);
  });

  it("passes needs_review with no evidence", () => {
    const v = validateOne(action({ status: "needs_review", evidence: [] }));
    expect(v.validation.passed).toBe(true);
  });

  it("passes needs_review with valid evidence", () => {
    const v = validateOne(action({ status: "needs_review" }));
    expect(v.validation.passed).toBe(true);
  });

  it("rejects needs_review that cites fabricated evidence", () => {
    const v = validateOne(action({ status: "needs_review", evidence: [{ messageId: "MSG999", text: "x" }] }));
    expect(v.validation).toEqual({ passed: false, rejectionReason: "missing_message" });
  });

  it("does not change the reported status of a rejected action", () => {
    const v = validateOne(action({ evidence: [{ messageId: "MSG999", text: "x" }] }));
    expect(v.status).toBe("detected");
    expect(v.validation.passed).toBe(false);
  });
});

// ---------- duplicates

describe("duplicates", () => {
  it("collapses identical evidence entries within one action", () => {
    const v = validateOne(
      action({
        evidence: [
          { messageId: "MSG002", text: "taking any medicines" },
          { messageId: "MSG002", text: "taking   any medicines" },
        ],
      }),
    );
    expect(v.validation.passed).toBe(true);
    expect(v.evidence).toHaveLength(1);
  });

  it("keeps different quotes from the same message", () => {
    const v = validateOne(
      action({
        evidence: [
          { messageId: "MSG002", text: "taking any medicines" },
          { messageId: "MSG002", text: "the pharmacist" },
        ],
      }),
    );
    expect(v.evidence).toHaveLength(2);
  });

  it("rejects a repeated actionId, keeping the first occurrence", () => {
    const result = validateEvidence(extracted(action(), action()), transcript);
    expect(result[0]!.validation.passed).toBe(true);
    expect(result[1]!.validation).toEqual({ passed: false, rejectionReason: "duplicate" });
  });

  it("allows one message to support several different actions", () => {
    const result = validateEvidence(
      extracted(
        action({ actionId: "ask_allergies", evidence: [{ messageId: "MSG004", text: "Any allergies?" }] }),
        action({ actionId: "ask_sudden_severe_onset", evidence: [{ messageId: "MSG004", text: "did it come on suddenly?" }] }),
      ),
      transcript,
    );
    expect(result.map((r) => r.validation.passed)).toEqual([true, true]);
  });
});

// ---------- batch behaviour and purity

describe("batch behaviour", () => {
  it("returns an empty array for no actions", () => {
    expect(validateEvidence(extracted(), transcript)).toEqual([]);
  });

  it("returns one result per input action, in order", () => {
    const result = validateEvidence(
      extracted(
        action({ actionId: "ask_allergies", evidence: [{ messageId: "MSG004", text: "Any allergies?" }] }),
        action({ actionId: "ask_onset", status: "not_detected", confidence: 0, evidence: [] }),
        action({ actionId: "ask_severity", evidence: [{ messageId: "MSG999", text: "x" }] }),
      ),
      transcript,
    );
    expect(result.map((r) => r.actionId)).toEqual(["ask_allergies", "ask_onset", "ask_severity"]);
    expect(result.map((r) => r.validation.passed)).toEqual([true, true, false]);
  });

  it("does not mutate its inputs", () => {
    const input = deepFreeze(extracted(action(), action({ actionId: "ask_onset", evidence: [] })));
    const t = deepFreeze(transcript.map((m) => ({ ...m })));
    expect(() => validateEvidence(input, t)).not.toThrow();
  });

  it("is deterministic", () => {
    const input = extracted(action(), action({ actionId: "ask_onset", evidence: [] }));
    expect(validateEvidence(input, transcript)).toEqual(validateEvidence(input, transcript));
  });

  it("throws on a transcript with duplicate message IDs", () => {
    const bad: Message[] = [...transcript, { messageId: "MSG002", sender: "learner", createdAt: T, content: "different" }];
    expect(() => validateEvidence(extracted(action()), bad)).toThrow(/MSG002/);
  });
});
