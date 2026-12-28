

import { markMockSessionSubmitted } from "../mocks/consultation.mock";

export type CareDecision =
  | "urgent_referral"
  | "routine_gp_appointment"
  | "recommend_otc_analgesia"
  | "reassure_self_care";

export interface RecommendationPayload {
  decision: CareDecision;
  reasoning: string;
}

export interface RecommendationResponse {
  submissionId: string;
  sessionId: string;
  status: "submitted";
}

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;
const USE_MOCK_DATA = import.meta.env.VITE_USE_MOCK_DATA !== "false";

/**
 * Submit the learner's final care recommendation.
 *
 * Mock mode is enabled by default.
 * The same request structure is used in mock and API mode.
 */
export async function submitRecommendation(
  sessionId: string,
  payload: RecommendationPayload
): Promise<RecommendationResponse> {
  if (!sessionId) {
    throw new Error("A valid consultation session is required.");
  }

  if (!payload.decision || !payload.reasoning.trim()) {
    throw new Error("Please complete both recommendation fields.");
  }

    if (USE_MOCK_DATA) {
    await new Promise((resolve) => window.setTimeout(resolve, 600));
    markMockSessionSubmitted(sessionId);

    return {
      submissionId: `mock-submission-${sessionId}`,
      sessionId,
      status: "submitted",
    };
  }

  if (!API_BASE_URL) {
    throw new Error("VITE_API_BASE_URL is missing.");
  }

  const response = await fetch(
    `${API_BASE_URL}/api/sessions/${encodeURIComponent(sessionId)}/recommendation`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        decision: payload.decision,
        reasoning: payload.reasoning.trim(),
      }),
    }
  );

  if (!response.ok) {
    throw new Error(
      `Could not submit recommendation (HTTP ${response.status}).`
    );
  }

  return (await response.json()) as RecommendationResponse;
}
