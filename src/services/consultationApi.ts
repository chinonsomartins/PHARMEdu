
import {
    createMockReply,
  createMockSession,
  getMockSession,
  type MockSession,
  type StartSessionResponse,
  type SendMessageResponse,
} from "../mocks/consultation.mock";
export type { ChatMessage } from "../mocks/consultation.mock";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;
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

  if (!API_BASE_URL) {
    throw new Error("VITE_API_BASE_URL is missing.");
  }

  const response = await fetch(`${API_BASE_URL}/api/sessions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    throw new Error("Could not start consultation.");
  }

  return response.json() as Promise<StartSessionResponse>;
}

export type SessionDetails = MockSession;

/** PROPOSED: GET /api/sessions/{sessionId}. Confirm with the backend engineer. */
export async function getSession(
  sessionId: string
): Promise<SessionDetails> {
  if (USE_MOCK_DATA) {
    return getMockSession(sessionId);
  }

  if (!API_BASE_URL) {
    throw new Error("VITE_API_BASE_URL is missing.");
  }

  const response = await fetch(
    `${API_BASE_URL}/api/sessions/${encodeURIComponent(sessionId)}`
  );

  if (!response.ok) {
    throw new Error("Could not load this consultation.");
  }

  return response.json() as Promise<SessionDetails>;
}

export async function sendMessage(
  sessionId: string,
  data: SendMessageRequest
): Promise<SendMessageResponse> {
  if (USE_MOCK_DATA) {
    await new Promise((resolve) => setTimeout(resolve, 700));
    return createMockReply(sessionId, data.message);
  }

  if (!API_BASE_URL) {
    throw new Error("VITE_API_BASE_URL is missing.");
  }

  const response = await fetch(
    `${API_BASE_URL}/api/sessions/${encodeURIComponent(sessionId)}/messages`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    }
  );

  if (!response.ok) {
    throw new Error("Could not send your message.");
  }

  return response.json() as Promise<SendMessageResponse>;
}
