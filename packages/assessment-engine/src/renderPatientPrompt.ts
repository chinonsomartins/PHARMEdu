import type { Scenario } from "./types";

const REQUIRED_PLACEHOLDERS = [
  "PATIENT_PROFILE",
  "OPENING_MESSAGE",
  "TONE",
  "UNKNOWN_FALLBACK",
  "HIDDEN_FACTS",
] as const;

function formatProfile(p: Scenario["patientProfile"]): string {
  return `You are a ${p.age}-year-old ${p.sex}. Background: ${p.background} Why you came in: ${p.presentingComplaint}`;
}

function formatFacts(facts: Scenario["hiddenFacts"]): string {
  return facts
    .map((f) => {
      const examples = f.allowedVariants.map((v) => `"${v}"`).join(" / ");
      return [
        `- Topic: ${f.topic}`,
        `  Truth: ${f.truth}`,
        `  Reveal only when: ${f.revealWhen}`,
        `  Example wording: ${examples}`,
      ].join("\n");
    })
    .join("\n\n");
}

/**
 * Fills the patient prompt template from scenario.json (classes A and B only).
 *
 * - factId is deliberately NOT included (D-012).
 * - Rubric content cannot reach the prompt: the function never receives it.
 * - Substitution is single-pass, so inserted text is never re-scanned, and
 *   special replacement patterns such as "$&" stay literal.
 * - Throws on an unknown placeholder or a template that lacks a required one.
 *
 * The learner's text must be sent as the user turn, never inside this prompt.
 */
export function renderPatientPrompt(template: string, scenario: Scenario): string {
  const values: Record<string, string> = {
    PATIENT_PROFILE: formatProfile(scenario.patientProfile),
    OPENING_MESSAGE: scenario.openingMessage,
    TONE: scenario.responsePolicy.tone,
    UNKNOWN_FALLBACK: scenario.responsePolicy.unknownFallback,
    HIDDEN_FACTS: formatFacts(scenario.hiddenFacts),
  };

  for (const name of REQUIRED_PLACEHOLDERS) {
    if (!template.includes(`{{${name}}}`)) {
      throw new Error(`Prompt template is missing required placeholder {{${name}}}`);
    }
  }

  return template.replace(/\{\{([A-Z_]+)\}\}/g, (_match, name: string) => {
    const value = values[name];
    if (value === undefined) throw new Error(`Unknown placeholder {{${name}}} in prompt template`);
    return value;
  });
}
