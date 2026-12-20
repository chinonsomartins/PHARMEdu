import { describe, it, expect } from "vitest";
import scenarioJson from "../../../scenarios/headache/scenario.json";
import rubricJson from "../../../scenarios/headache/rubric.json";
import type { Rubric, Scenario } from "../src/types";

// JSON imports widen string literals, so the cast is deliberate and the
// literal unions (DomainId etc.) are verified at runtime below.
const scenario = scenarioJson as unknown as Scenario;
const rubric = rubricJson as unknown as Rubric;

const DOMAIN_WEIGHTS: Record<string, number> = {
  information_gathering: 20,
  symptom_assessment: 25,
  history: 20,
  red_flags: 20,
  care_decision: 15,
};

describe("scenario.json structure", () => {
  it("declares schema version 0.1 and a scenarioId matching the rubric", () => {
    expect(scenario.schemaVersion).toBe("0.1");
    expect(scenario.metadata.scenarioId).toBe(rubric.scenarioId);
  });

  it("has unique, non-empty hidden fact IDs", () => {
    const ids = scenario.hiddenFacts.map((f) => f.factId);
    expect(ids.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
    for (const f of scenario.hiddenFacts) {
      expect(f.truth.length).toBeGreaterThan(0);
      expect(f.revealWhen.length).toBeGreaterThan(0);
      expect(f.allowedVariants.length).toBeGreaterThan(0);
    }
  });

  it("keeps rubric-only content out of scenario.json", () => {
    const keys = Object.keys(scenario);
    for (const forbidden of ["rubric", "expectedActions", "criteria", "criticalSafetyItems", "consequences"]) {
      expect(keys).not.toContain(forbidden);
    }
  });
});

describe("rubric.json integrity", () => {
  it("awards exactly 100 points in total", () => {
    const total = rubric.criteria.reduce((sum, c) => sum + c.maxPoints, 0);
    expect(total).toBe(100);
  });

  it("matches the agreed domain weights", () => {
    const byDomain: Record<string, number> = {};
    for (const c of rubric.criteria) {
      byDomain[c.domainId] = (byDomain[c.domainId] ?? 0) + c.maxPoints;
    }
    expect(byDomain).toEqual(DOMAIN_WEIGHTS);
  });

  it("uses only valid domain IDs", () => {
    const valid = new Set(Object.keys(DOMAIN_WEIGHTS));
    for (const a of rubric.expectedActions) expect(valid.has(a.domainId)).toBe(true);
    for (const c of rubric.criteria) expect(valid.has(c.domainId)).toBe(true);
  });

  it("has unique action and criterion IDs", () => {
    const actionIds = rubric.expectedActions.map((a) => a.actionId);
    const criterionIds = rubric.criteria.map((c) => c.criterionId);
    expect(new Set(actionIds).size).toBe(actionIds.length);
    expect(new Set(criterionIds).size).toBe(criterionIds.length);
  });

  it("links every expected action to exactly one criterion", () => {
    const linked = rubric.criteria.map((c) => c.actionId).filter((id): id is string => id !== null);
    const actionIds = rubric.expectedActions.map((a) => a.actionId).sort();
    expect([...linked].sort()).toEqual(actionIds);
  });

  it("has exactly one care-decision criterion worth the highest care rule", () => {
    const care = rubric.criteria.filter((c) => c.actionId === null);
    expect(care).toHaveLength(1);
    const maxRule = Math.max(...rubric.careDecisionRules.map((r) => r.points));
    expect(care[0]?.maxPoints).toBe(maxRule);
  });

  it("resolves every safety item to a consequence and known actions", () => {
    const consequenceIds = new Set(rubric.consequences.map((c) => c.consequenceId));
    const actionIds = new Set(rubric.expectedActions.map((a) => a.actionId));
    for (const item of rubric.criticalSafetyItems) {
      expect(consequenceIds.has(item.consequenceId)).toBe(true);
      if (item.trigger.type === "actions_not_detected") {
        for (const id of item.trigger.actionIds) expect(actionIds.has(id)).toBe(true);
      }
    }
  });
});
