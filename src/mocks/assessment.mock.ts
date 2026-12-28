import type { AssessmentResult } from "../services/assessmentApi";
 
export const mockAssessment: AssessmentResult = {
  assessmentId: "mock-assessment-headache-001",
  sessionId: "mock-session-001",
  scenarioId: "headache-001",
  status: "completed",
  score: {
    total: 76,
    max: 100,
    percentage: 76,
  },
  domainScores: [
    {
      domainId: "information_gathering",
      label: "Information gathering",
      score: 17,
      maxScore: 20,
    },
    {
      domainId: "symptom_assessment",
      label: "Symptom assessment",
      score: 19,
      maxScore: 25,
    },
    {
      domainId: "medical_medication_history",
      label: "Medical and medication history",
      score: 16,
      maxScore: 20,
    },
    {
      domainId: "red_flag_screening",
      label: "Red-flag screening",
      score: 13,
      maxScore: 20,
    },
    {
      domainId: "care_decision",
      label: "Care decision",
      score: 11,
      maxScore: 15,
    },
  ],
  missedItems: [
    {
      actionId: "ask_head_injury",
      label: "Ask about recent head injury",
      domainId: "red_flag_screening",
      pointsAwarded: 0,
      maxPoints: 4,
    },
  ],
  safetyFlags: [
    {
      safetyItemId: "CS-02",
      severity: "high",
      title: "A relevant red-flag screening question was missed",
      consequenceId: "CON-02",
    },
  ],
  consequences: [
    {
      consequenceId: "CON-02",
      title: "A potentially important cause of headache may not be recognised",
      explanation:
        "If a relevant red flag such as recent head injury is not explored, the pharmacist may fail to identify information that changes the urgency of referral. The concern is the missed opportunity to recognise a potentially serious presentation, not a claim that a particular complication has occurred.",
      learningPoint:
        "Ask about recent head injury and assess other relevant red flags before deciding that a headache is suitable for self-care.",
    },
  ],
  feedback: [
    {
      type: "strength",
      message:
        "You gathered useful information about the patient's symptoms and explored parts of the medication history.",
    },
    {
      type: "improvement",
      message:
        "Make your red-flag screening more systematic. Remember to ask about recent head injury and other warning symptoms relevant to the presentation.",
    },
    {
      type: "general",
      message:
        "Use the information gathered during the consultation to explain why your selected care pathway is appropriate.",
    },
  ],
  careDecision: {
    submitted: "recommend_otc_analgesia",
    expected: "urgent_referral",
    correct: false,
  },
  evidence: [
    {
      actionId: "ask_duration",
      detected: true,
      messageIds: ["mock-message-learner-001"],
    },
    {
      actionId: "ask_head_injury",
      detected: false,
      messageIds: [],
    },
  ],
  assessedAt: "2026-12-28T10:00:00.000Z",
};