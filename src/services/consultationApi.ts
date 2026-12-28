
import {
  createMockReply,
  createMockSession,
  getMockSession,
  type MockSession,
  type StartSessionResponse,
    type SendMessageResponse,
} from "../mocks/consultation.mock";
import { apiRequest } from "./apiClient";
export type { ChatMessage } from "../mocks/consultation.mock";

const USE_MOCK_DATA = import.meta.env.VITE_USE_MOCK_DATA !== "false";

export type StartSessionRequest = {
  scenarioId: string;
};

export type SendMessageRequest = {
  message: string;
};

export async function startSession(
  data: StartSessionRequest
): Promise<StartSessionResponse> {
  if (USE_MOCK_DATA) {
    await new Promise((resolve) => setTimeout(resolve, 400));
    return createMockSession(data.scenarioId);
   }

  return apiRequest<StartSessionResponse>("/api/sessions", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export type SessionDetails = MockSession;

/** Live mode: details and messages come from two contract endpoints. */
export async function getSession(
  sessionId: string
): Promise<SessionDetails> {
  if (USE_MOCK_DATA) {
    return getMockSession(sessionId);
  }

  const path = `/api/sessions/${encodeURIComponent(sessionId)}`;

  const [session, transcript] = await Promise.all([
    apiRequest<Omit<SessionDetails, "messages">>(path),
    apiRequest<{ messages: SessionDetails["messages"] }>(
      `${path}/transcript`
    ),
  ]);

  return { ...session, messages: transcript.messages };
}

export async function sendMessage(
  sessionId: string,
  data: SendMessageRequest
): Promise<SendMessageResponse> {
  if (USE_MOCK_DATA) {
    await new Promise((resolve) => setTimeout(resolve, 700));
    return createMockReply(sessionId, data.message);
  }

  return apiRequest<SendMessageResponse>(
    `/api/sessions/${encodeURIComponent(sessionId)}/messages`,
    {
      method: "POST",
      body: JSON.stringify(data),
    }
  );
}
