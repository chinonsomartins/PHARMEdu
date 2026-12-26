// Learner-facing scenario summaries (browser-safe, spoiler-free).
// scenario.json's own title describes the clinical case ("red-flag variant") and must NEVER be sent to a
// browser. Display text lives here until the scenario schema gets a spoiler-free display block.

const DISPLAY = {
  "headache-001": {
    title: "Headache Consultation",
    category: "Consultation",
    description: "Practise gathering patient information and identifying important safety concerns.",
  },
};

export function listScenarioSummaries(scenario) {
  const meta = scenario.metadata;
  const display = DISPLAY[meta.scenarioId];
  if (!display) return [];
  return [
    {
      scenarioId: meta.scenarioId,
      title: display.title,
      category: display.category,
      difficulty: meta.difficulty,
      estimatedMinutes: meta.estimatedMinutes,
      available: true,
      description: display.description,
    },
  ];
}
