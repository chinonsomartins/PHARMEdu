export type ScenarioSummary = {
  scenarioId: string;
  title: string;
  category: string;
  difficulty: number;
  estimatedMinutes: number;
    available: boolean;
  description: string;
  introduction?: string;
  learningObjectives?: string[];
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
    introduction:
      "An adult woman visits a community pharmacy seeking help with a headache that started earlier today.",
    learningObjectives: [
      "Gather information about the headache, including its onset, duration and severity.",
      "Explore associated symptoms and how the condition has progressed.",
      "Establish the patient's medication and allergy history.",
      "Screen for important safety concerns.",
      "Make and justify an appropriate care decision.",
    ],
  },
];
