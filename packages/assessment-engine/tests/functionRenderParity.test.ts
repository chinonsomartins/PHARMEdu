import { describe, it, expect } from "vitest";
import { renderPatientPrompt as engineRender } from "../src/renderPatientPrompt";
import { renderPatientPrompt as functionRender } from "../../../functions/patient-api/lib/renderPatientPrompt.mjs";
import type { Scenario } from "../src/types";
import scenarioJson from "../../../scenarios/headache/scenario.json";
import template from "../../../scenarios/headache/patient-system-prompt.md?raw";
import rootScenarioRaw from "../../../scenarios/headache/scenario.json?raw";
import copyScenarioRaw from "../../../functions/patient-api/scenarios/headache/scenario.json?raw";
import copyTemplate from "../../../functions/patient-api/scenarios/headache/patient-system-prompt.md?raw";

const scenario = scenarioJson as unknown as Scenario;

describe("Lambda renderer matches the engine renderer", () => {
  it("renders the real scenario identically", () => {
    expect(functionRender(template, scenario)).toBe(engineRender(template, scenario));
  });

  it("never includes factIds in the Lambda copy either", () => {
    const out = functionRender(template, scenario);
    for (const f of scenario.hiddenFacts) expect(out).not.toContain(f.factId);
  });

  it("fails the same way on a bad template", () => {
    expect(() => functionRender("Only {{TONE}}", scenario)).toThrow(/missing required placeholder/);
    expect(() => functionRender(template + " {{RUBRIC}}", scenario)).toThrow(/Unknown placeholder \{\{RUBRIC\}\}/);
  });
});

describe("Lambda scenario copies match the repo-root files", () => {
  // Fix drift with: cd functions/patient-api; npm run sync-scenario
  it("scenario.json copy is identical to scenarios/headache/scenario.json", () => {
    expect(copyScenarioRaw).toBe(rootScenarioRaw);
  });

  it("patient-system-prompt.md copy is identical to the root template", () => {
    expect(copyTemplate).toBe(template);
  });
});
