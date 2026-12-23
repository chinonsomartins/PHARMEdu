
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

type MockSession = {
  sessionId: string;
  scenarioId: string;
  status: SessionStatus;
  messages: ChatMessage[];
};

const mockSessions: Record<string, MockSession> = {};

let sessionCounter = 1;
let messageCounter = 1;

const now = () => new Date().toISOString();

export function createMockSession(
  scenarioId: string
): StartSessionResponse {
  const sessionId = `mock_session_${sessionCounter++}`;
  const timestamp = now();

  const openingMessage: ChatMessage = {
    messageId: `mock_message_${messageCounter++}`,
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
    messageId: `mock_message_${messageCounter++}`,
    role: "learner",
    content: message,
    createdAt: timestamp,
  };

  // Temporary UI-testing response.
  // Real patient dialogue will come from the backend and Bedrock.
  const patientReply: ChatMessage = {
    messageId: `mock_message_${messageCounter++}`,
    role: "patient",
    content: "I'm not sure, I don't remember.",
    createdAt: now(),
  };

  session.messages.push(learnerMessage, patientReply);

  return {
    sessionId,
    learnerMessage,
    patientReply,
    sessionStatus: session.status,
  };
}
