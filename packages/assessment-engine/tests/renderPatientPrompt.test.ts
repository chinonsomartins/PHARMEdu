import { describe, it, expect } from "vitest";
import { renderPatientPrompt } from "../src/renderPatientPrompt";
import type { Scenario } from "../src/types";
import scenarioJson from "../../../scenarios/headache/scenario.json";
import realTemplate from "../../../scenarios/headache/patient-system-prompt.md?raw";

const scenario = scenarioJson as unknown as Scenario;

const TEMPLATE =
  "P: {{PATIENT_PROFILE}}\nO: {{OPENING_MESSAGE}}\nT: {{TONE}}\nU: {{UNKNOWN_FALLBACK}}\nF:\n{{HIDDEN_FACTS}}\nEnd {{TONE}}";

function withFact(truth: string): Scenario {
  const first = scenario.hiddenFacts[0]!;
  return { ...scenario, hiddenFacts: [{ ...first, truth }] };
}

describe("renderPatientPrompt", () => {
  it("replaces every occurrence of every placeholder", () => {
    const out = renderPatientPrompt(TEMPLATE, scenario);
    expect(out).not.toMatch(/\{\{[A-Z_]+\}\}/);
    expect(out.match(new RegExp(scenario.responsePolicy.tone.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g"))).toHaveLength(2);
  });

  it("describes the patient from the profile", () => {
    const out = renderPatientPrompt(TEMPLATE, scenario);
    expect(out).toContain(`${scenario.patientProfile.age}-year-old ${scenario.patientProfile.sex}`);
    expect(out).toContain(scenario.patientProfile.presentingComplaint);
    expect(out).toContain(scenario.openingMessage);
    expect(out).toContain(scenario.responsePolicy.unknownFallback);
  });

  it("includes every hidden fact with its truth, reveal condition and example wording", () => {
    const out = renderPatientPrompt(TEMPLATE, scenario);
    for (const f of scenario.hiddenFacts) {
      expect(out).toContain(`Topic: ${f.topic}`);
      expect(out).toContain(f.truth);
      expect(out).toContain(f.revealWhen);
      for (const v of f.allowedVariants) expect(out).toContain(`"${v}"`);
    }
  });

  it("never includes factIds (D-012)", () => {
    const out = renderPatientPrompt(TEMPLATE, scenario);
    for (const f of scenario.hiddenFacts) expect(out).not.toContain(f.factId);
  });

  it("never includes rubric or scoring vocabulary", () => {
    const out = renderPatientPrompt(realTemplate, scenario).toLowerCase();
    for (const word of ["criticalsafety", "maxpoints", "expectedactions", "careDecisionRules".toLowerCase(), "consequenceid"]) {
      expect(out).not.toContain(word);
    }
  });

  it("is single-pass: inserted text is not scanned for placeholders again", () => {
    const sneaky: Scenario = { ...scenario, responsePolicy: { ...scenario.responsePolicy, tone: "calm {{OPENING_MESSAGE}}" } };
    const out = renderPatientPrompt(TEMPLATE, sneaky);
    expect(out).toContain("T: calm {{OPENING_MESSAGE}}");
  });

  it("keeps special replacement patterns literal", () => {
    const out = renderPatientPrompt(TEMPLATE, withFact("costs $& and $1 and $$"));
    expect(out).toContain("costs $& and $1 and $$");
  });

  it("throws on an unknown placeholder", () => {
    expect(() => renderPatientPrompt(TEMPLATE + " {{RUBRIC}}", scenario)).toThrow(/Unknown placeholder \{\{RUBRIC\}\}/);
  });

  it("throws when a required placeholder is missing from the template", () => {
    expect(() => renderPatientPrompt("Only {{TONE}}", scenario)).toThrow(/missing required placeholder/);
  });

  it("is deterministic", () => {
    expect(renderPatientPrompt(TEMPLATE, scenario)).toBe(renderPatientPrompt(TEMPLATE, scenario));
  });

  it("renders the real template completely with the real scenario", () => {
    const out = renderPatientPrompt(realTemplate, scenario);
    expect(out).not.toMatch(/\{\{[A-Z_]+\}\}/);
    expect(out).toContain("You are a patient in a pharmacy training simulation");
    expect(out.length).toBeGreaterThan(2000);
  });
});
