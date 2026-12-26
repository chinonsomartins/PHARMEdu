
export interface AssessmentResponse {
  assessmentId: string;
  sessionId: string;
  status: "completed";
}

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;
const USE_MOCK_DATA = import.meta.env.VITE_USE_MOCK_DATA !== "false";

/**
 * Starts assessment of the learner's consultation.
 *
 * The backend evaluates the consultation transcript
 * together with the submitted care recommendation.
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

  if (!API_BASE_URL) {
    throw new Error("VITE_API_BASE_URL is missing.");
  }

  const response = await fetch(
    `${API_BASE_URL}/api/sessions/${encodeURIComponent(sessionId)}/assessment`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
    }
  );

  if (!response.ok) {
    throw new Error(
      `Assessment could not be completed (HTTP ${response.status}).`
    );
  }

  return (await response.json()) as AssessmentResponse;
}
