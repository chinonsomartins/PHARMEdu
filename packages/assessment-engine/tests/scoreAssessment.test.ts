import { describe, it, expect } from "vitest";
import { scoreAssessment } from "../src/scoreAssessment";
import rubricJson from "../../../scenarios/headache/rubric.json";
import type { Rubric, ValidatedAction } from "../src/types";

const rubric = rubricJson as unknown as Rubric;
const ALL = rubric.expectedActions.map((a) => a.actionId);

function act(actionId: string, status: ValidatedAction["status"] = "detected", passed = true): ValidatedAction {
  return {
    actionId,
    status,
    confidence: 0.9,
    method: "rule",
    evidence: status === "not_detected" ? [] : [{ messageId: "M1", text: `asked ${actionId}` }],
    validation: passed ? { passed } : { passed, rejectionReason: "quote_mismatch" },
  };
}

function score(actions: ValidatedAction[], decision = "urgent_referral", r: Rubric = rubric) {
  return scoreAssessment(
    { sessionId: "S1", scenarioVersion: "0.1.0", extractorVersion: "test", actions },
    r,
    decision,
  );
}

/** Every action detected, except the overrides. */
const allBut = (...overrides: ValidatedAction[]) =>
  ALL.map((id) => overrides.find((o) => o.actionId === id) ?? act(id));

const flags = (result: ReturnType<typeof score>) =>
  result.safetyFlags.map((f) => `${f.safetyItemId}:${f.status}`);

describe("points", () => {
  it("gives 100 and no flags for a complete consultation", () => {
    const r = score(allBut());
    expect(r.overallScore).toBe(100);
    expect(r.maxScore).toBe(100);
    expect(r.missedActions).toEqual([]);
    expect(r.safetyFlags).toEqual([]);
    expect(r.consequences).toEqual([]);
    expect(r.domainScores.reduce((n, d) => n + d.awarded, 0)).toBe(100);
  });

  it("gives 15 for the care decision alone", () => {
    expect(score([]).overallScore).toBe(15);
  });

  it("gives 0 and every flag when nothing is right", () => {
    const r = score([], "reassure_self_care");
    expect(r.overallScore).toBe(0);
    expect(r.missedActions).toHaveLength(ALL.length);
    expect(flags(r)).toEqual(["CS-01:triggered", "CS-02:triggered", "CS-03:triggered"]);
    expect(r.consequences).toHaveLength(3);
  });

  it("does not deduct points for a safety flag (D-005)", () => {
    const r = score(allBut(), "reassure_self_care");
    expect(r.overallScore).toBe(85);
    expect(flags(r)).toEqual(["CS-03:triggered"]);
  });
});

describe("uncertain or invalid evidence", () => {
  const id = "ask_sudden_severe_onset";

  it("scores needs_review as 0 and reports it as unconfirmed (D-004)", () => {
    const r = score(allBut(act(id, "needs_review")));
    expect(r.overallScore).toBe(94);
    expect(r.needsReview.map((n) => n.actionId)).toEqual([id]);
    expect(r.missedActions).toEqual([]);
    expect(flags(r)).toEqual(["CS-01:unconfirmed"]);
    expect(r.consequences).toEqual([]);
  });

  it("treats evidence that failed validation as missed", () => {
    const r = score(allBut(act(id, "detected", false)));
    expect(r.overallScore).toBe(94);
    expect(r.missedActions).toMatchObject([{ actionId: id, consequenceId: "CON-01" }]);
    expect(flags(r)).toEqual(["CS-01:triggered"]);
  });

  it("counts an action once even with a rejected duplicate", () => {
    expect(score([...allBut(), act(id, "detected", false)]).overallScore).toBe(100);
  });
});

describe("safety trigger modes", () => {
  const withMode = (mode: "any" | "all"): Rubric => ({
    ...rubric,
    criticalSafetyItems: rubric.criticalSafetyItems.map((item) =>
      item.trigger.type === "actions_not_detected" && item.safetyItemId === "CS-02"
        ? { ...item, trigger: { ...item.trigger, mode } }
        : item,
    ),
  });
  const oneMissed = allBut(act("ask_neurological_symptoms", "not_detected"));

  it("mode all: one detected action is enough", () => {
    expect(flags(score(oneMissed, "urgent_referral", withMode("all")))).toEqual([]);
  });

  it("mode any: one missed action triggers", () => {
    expect(flags(score(oneMissed, "urgent_referral", withMode("any")))).toEqual(["CS-02:triggered"]);
  });
});

describe("contract", () => {
  it("rejects a care decision the rubric does not list", () => {
    expect(() => score([], "go_home")).toThrow(/go_home/);
  });

  it("is deterministic and records versions (D-003)", () => {
    const r = score(allBut());
    expect(score(allBut())).toEqual(r);
    expect(r).toMatchObject({ sessionId: "S1", rubricVersion: "0.1.0", extractorVersion: "test" });
  });
});
