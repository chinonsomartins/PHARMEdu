
export interface AssessmentResponse {
  assessmentId: string;
  sessionId: string;
  status: "completed";
}

import { apiRequest } from "./apiClient";
import { mockAssessment } from "../mocks/assessment.mock";
import { getMockSession } from "../mocks/consultation.mock";
import type { CareDecision } from "./recommendationApi";

const USE_MOCK_DATA = import.meta.env.VITE_USE_MOCK_DATA !== "false";
/**
 * Gets the assessment result.
 *
 * Submitting the recommendation is what starts the assessment.
 */
export async function runAssessment(
  sessionId: string
): Promise<AssessmentResponse> {
  if (!sessionId) {
    throw new Error("A valid consultation session is required.");
  }

  if (USE_MOCK_DATA) {
    await new Promise((resolve) => window.setTimeout(resolve, 2500));

    return {
      assessmentId: `mock-assessment-${sessionId}`,
      sessionId,
      status: "completed",
    };
    }

  const result = await apiRequest<AssessmentResponse>(
    `/api/sessions/${encodeURIComponent(sessionId)}/assessment`
  );

  if (result.status !== "completed") {
    throw new Error("Your assessment is still being processed. Try again.");
  }

    return result;
}

export interface AssessmentResult {
  assessmentId: string;
  sessionId: string;
  scenarioId: string;
  status: "completed";
  score: {
    total: number;
    max: number;
    percentage: number;
  };
  domainScores: Array<{
    domainId: string;
    label: string;
    score: number;
    maxScore: number;
  }>;
  missedItems: Array<{
    actionId: string;
    label: string;
    domainId: string;
    pointsAwarded: number;
    maxPoints: number;
  }>;
  safetyFlags: Array<{
    safetyItemId: string;
    severity: "high" | "critical";
    title: string;
    consequenceId: string;
  }>;
  consequences: Array<{
    consequenceId: string;
    title: string;
    explanation: string;
    learningPoint: string;
  }>;
  feedback: Array<{
    type: "strength" | "improvement" | "general";
    message: string;
  }>;
  careDecision: {
    submitted: CareDecision;
    expected: CareDecision;
    correct: boolean;
  };
  evidence: Array<{
    actionId: string;
    detected: boolean;
    messageIds: string[];
  }>;
  assessedAt: string;
}

export async function getAssessment(
  sessionId: string
): Promise<AssessmentResult> {
  if (!USE_MOCK_DATA) {
    return apiRequest<AssessmentResult>(
      `/api/sessions/${encodeURIComponent(sessionId)}/assessment`
    );
  }

  await new Promise((resolve) => window.setTimeout(resolve, 500));

  const { decision } = getMockSession(sessionId);

  if (!decision) {
    throw new Error("Submit your recommendation before viewing results.");
  }

  return {
    ...mockAssessment,
    sessionId,
    careDecision: {
      ...mockAssessment.careDecision,
      submitted: decision,
      correct: decision === mockAssessment.careDecision.expected,
    },
  };
}