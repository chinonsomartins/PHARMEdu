// In-memory session store, for LOCAL DEVELOPMENT ONLY.
// A deployed Lambda cannot rely on memory: containers are recycled and run in parallel, so sessions
// would vanish or split. The handler refuses to run session routes in Lambda while this store is in use
// (see `persistent` below). Replace it with a database-backed store that has the same four methods.

const MAX_SESSIONS = 500;

export function createMemorySessionStore() {
  const sessions = new Map();

  return {
    persistent: false,

    async createSession({ sessionId, scenarioId, scenarioVersion, openingMessage, startedAt }) {
      const session = {
        sessionId,
        scenarioId,
        scenarioVersion,
        status: "active",
        startedAt,
        messages: [structuredClone(openingMessage)],
      };
      sessions.set(sessionId, session);
      if (sessions.size > MAX_SESSIONS) sessions.delete(sessions.keys().next().value);
      return structuredClone(session);
    },

    async getSession(sessionId) {
      const session = sessions.get(sessionId);
      return session ? structuredClone(session) : undefined;
    },

    async appendMessages(sessionId, messages) {
      const session = sessions.get(sessionId);
      if (!session) throw new Error("Session not found.");
      session.messages.push(...structuredClone(messages));
    },
  };
}
