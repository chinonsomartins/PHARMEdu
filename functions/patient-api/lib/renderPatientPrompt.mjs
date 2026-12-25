// Plain-JS twin of packages/assessment-engine/src/renderPatientPrompt.ts.
// Kept identical on purpose: a parity test in the engine package fails if the two drift.
// The Lambda package is deployed on its own, so it cannot import the TypeScript engine.

const REQUIRED_PLACEHOLDERS = [
  "PATIENT_PROFILE",
  "OPENING_MESSAGE",
  "TONE",
  "UNKNOWN_FALLBACK",
  "HIDDEN_FACTS",
];

function formatProfile(p) {
  return `You are a ${p.age}-year-old ${p.sex}. Background: ${p.background} Why you came in: ${p.presentingComplaint}`;
}

function formatFacts(facts) {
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
 * Fills the patient prompt template from scenario.json (patient-facing fields only).
 * factIds are deliberately not included. Single-pass substitution: inserted text is
 * never re-scanned. Throws on an unknown placeholder or a template missing a required one.
 */
export function renderPatientPrompt(template, scenario) {
  const values = {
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

  return template.replace(/\{\{([A-Z_]+)\}\}/g, (_match, name) => {
    const value = values[name];
    if (value === undefined) throw new Error(`Unknown placeholder {{${name}}} in prompt template`);
    return value;
  });
}
