export type ScenarioSummary = {
  scenarioId: string;
  title: string;
  category: string;
  difficulty: number;
  estimatedMinutes: number;
  available: boolean;
  description: string;
};

/** Learner-facing data only. Never place hidden patient facts or rubric data here. */
export const mockScenarios: ScenarioSummary[] = [
  {
    scenarioId: "headache-001",
    title: "Headache Consultation",
    category: "Consultation",
    difficulty: 2,
    estimatedMinutes: 10,
    available: true,
    description: "Practise gathering patient information and identifying important safety concerns.",
  },
];
