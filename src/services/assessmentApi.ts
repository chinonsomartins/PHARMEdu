
export interface AssessmentResponse {
  assessmentId: string;
  sessionId: string;
  status: "completed";
}

import { apiRequest } from "./apiClient";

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