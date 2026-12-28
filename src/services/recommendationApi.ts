

import { markMockSessionSubmitted } from "../mocks/consultation.mock";
import { apiRequest } from "./apiClient";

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
  sessionId: string;
  assessmentId: string;
  sessionStatus: "submitted";
  submittedAt: string;
}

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
    markMockSessionSubmitted(sessionId, payload.decision);

    return {
      sessionId,
      assessmentId: `mock-assessment-${sessionId}`,
      sessionStatus: "submitted",
      submittedAt: new Date().toISOString(),
    };
  }

  return apiRequest<RecommendationResponse>(
    `/api/sessions/${encodeURIComponent(sessionId)}/recommendation`,
    {
      method: "POST",
      body: JSON.stringify({
        recommendation: {
          decision: payload.decision,
          reason: payload.reasoning.trim(),
          medication: null,
        },
      }),
    }
  );
}