
export const mockRecommendation = {
  sessionId: "mock-session-001",

  decision: "recommend_otc_analgesia",

  reasoning:
    "The patient reports a headache that started earlier today. I would first assess the severity, associated symptoms, medication history and allergies. If no red flags or contraindications are identified, an appropriate OTC analgesic may be considered alongside self-care advice.",

  submittedAt: "2026-12-26T10:00:00.000Z",
};

export const mockRecommendationResponse = {
  submissionId: "mock-submission-001",
  sessionId: "mock-session-001",
  status: "submitted" as const,
};
