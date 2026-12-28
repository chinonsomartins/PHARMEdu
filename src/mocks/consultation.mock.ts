
import type { CareDecision } from "../services/recommendationApi";

export type ChatMessage = {
  messageId: string;
  role: "learner" | "patient";
  content: string;
  createdAt: string;
};

export type SessionStatus =
  | "active"
  | "submitted"
  | "completed"
  | "expired";

export type StartSessionResponse = {
  sessionId: string;
  scenarioId: string;
  status: SessionStatus;
  startedAt: string;
  openingMessage: ChatMessage;
};

export type SendMessageResponse = {
  sessionId: string;
  learnerMessage: ChatMessage;
  patientReply: ChatMessage;
  sessionStatus: SessionStatus;
};

export type MockSession = {
  sessionId: string;
  scenarioId: string;
    status: SessionStatus;
  messages: ChatMessage[];
  decision?: CareDecision;
};
// Mock sessions are kept in sessionStorage so a page refresh does not lose them.
const STORAGE_KEY = "pharmedu_mock_sessions";

function loadSessions(): Record<string, MockSession> {
  try {
    return JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "{}");
  } catch {
    return {};
  }
}

const mockSessions = loadSessions();

function saveSessions() {
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(mockSessions));
}

const createId = (prefix: string) =>
  `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

const now = () => new Date().toISOString();

export function getMockSession(sessionId: string): MockSession {
  const session = mockSessions[sessionId];

  if (!session) {
    throw new Error("This consultation session is unavailable.");
  }

  return { ...session, messages: [...session.messages] };
}


export function markMockSessionSubmitted(
  sessionId: string,
  decision: CareDecision
) {
  const session = mockSessions[sessionId];
  if (!session || session.status !== "active") {
    throw new Error("This consultation can no longer be submitted.");
  }

  session.status = "submitted";
  session.decision = decision;
  saveSessions();
}

export function createMockSession(
  scenarioId: string
): StartSessionResponse {
  const sessionId = createId("mock_session");
  const timestamp = now();

  const openingMessage: ChatMessage = {
    messageId: createId("mock_message"),
    role: "patient",
    content:
      "Hi, I've got a really bad headache and I'm not sure what to take for it.",
    createdAt: timestamp,
  };

  mockSessions[sessionId] = {
    sessionId,
    scenarioId,
    status: "active",
        messages: [openingMessage],
  };

  return {
    sessionId,
    scenarioId,
    status: "active",
    startedAt: timestamp,
    openingMessage,
  };
}

export function createMockReply(
  sessionId: string,
  message: string
): SendMessageResponse {
  const session = mockSessions[sessionId];

  if (!session || session.status !== "active") {
    throw new Error("This consultation session is unavailable.");
  }

  const timestamp = now();

  
  const learnerMessage: ChatMessage = {
    messageId: createId("mock_message"),
    role: "learner",
    content: message,
    createdAt: timestamp,
  };

  // Temporary UI-testing response.
  // Real patient dialogue will come from the backend and Bedrock.
    // Real patient dialogue will come from the backend and Bedrock.
  const patientReply: ChatMessage = {
    messageId: createId("mock_message"),
    role: "patient",
    content: "I'm not sure, I don't remember.",
    createdAt: now(),
  };

  session.messages.push(learnerMessage, patientReply);
  saveSessions();

  return {
    sessionId,
    learnerMessage,
    patientReply,
    sessionStatus: session.status,
  };
}
