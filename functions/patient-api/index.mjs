import {
  BedrockRuntimeClient,
  ConverseCommand,
} from "@aws-sdk/client-bedrock-runtime";

import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";

import { renderPatientPrompt } from "./lib/renderPatientPrompt.mjs";
import { createMemorySessionStore } from "./lib/sessionStore.mjs";
import { listScenarioSummaries } from "./lib/catalog.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const REGION = process.env.AWS_REGION || "us-east-1";
const MODEL_ID =
  process.env.BEDROCK_MODEL_ID || "global.amazon.nova-2-lite-v1:0";
const SCENARIO_DIR = path.join(__dirname, "scenarios", "headache");

const MAX_MESSAGE_CHARS = 1000;
const MAX_LEARNER_MESSAGES = 40;
const HISTORY_WINDOW = 30;

function createMessage(role, content) {
  return { role, content: [{ text: content }] };
}

// history: stored messages, oldest first, each { role: "learner" | "patient", content }
function buildConversation(history, currentMessage) {
  const messages = [];

  const recentHistory = Array.isArray(history)
    ? history.slice(-HISTORY_WINDOW)
    : [];

  for (const item of recentHistory) {
    if (!item || typeof item.content !== "string" || !item.content.trim()) {
      continue;
    }

    if (item.role === "learner") {
      messages.push(createMessage("user", item.content));
    } else if (item.role === "patient") {
      messages.push(createMessage("assistant", item.content));
    }
  }

  messages.push(createMessage("user", currentMessage));

  const validMessages = [];

  for (const message of messages) {
    const previous = validMessages.at(-1);

    if (previous && previous.role === message.role) {
      validMessages[validMessages.length - 1] = message;
    } else {
      validMessages.push(message);
    }
  }

  while (validMessages.length > 0 && validMessages[0].role === "assistant") {
    validMessages.shift();
  }

  return validMessages;
}

function getResponseText(response) {
  const content = response.output?.message?.content ?? [];

  return content
    .filter((block) => typeof block.text === "string")
    .map((block) => block.text)
    .join(" ")
    .trim();
}

function jsonResponse(statusCode, data) {
  return {
    statusCode,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": process.env.APP_ORIGIN || "*",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
      "Access-Control-Allow-Methods": "OPTIONS, GET, POST",
    },
    body: JSON.stringify(data),
  };
}

function parseJsonBody(event) {
  if (event.body === undefined || event.body === null || event.body === "") return {};
  if (typeof event.body !== "string") return event.body;
  try {
    const parsed = JSON.parse(event.body);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function createHandler({
  bedrock = new BedrockRuntimeClient({ region: REGION }),
  store = createMemorySessionStore(),
  modelId = MODEL_ID,
  scenarioDir = SCENARIO_DIR,
} = {}) {
  let scenarioCache;
  let promptTemplateCache;

  async function loadScenario() {
    scenarioCache ??= JSON.parse(await readFile(path.join(scenarioDir, "scenario.json"), "utf8"));
    return scenarioCache;
  }

  async function loadPromptTemplate() {
    promptTemplateCache ??= await readFile(path.join(scenarioDir, "patient-system-prompt.md"), "utf8");
    return promptTemplateCache;
  }

  async function startSession(event) {
    const body = parseJsonBody(event);
    if (body === null) return jsonResponse(400, { error: "The request body must be valid JSON." });

    const scenario = await loadScenario();
    if (typeof body.scenarioId !== "string" || body.scenarioId !== scenario.metadata.scenarioId) {
      return jsonResponse(404, { error: "Unknown scenario." });
    }

    const startedAt = new Date().toISOString();
    const openingMessage = {
      messageId: randomUUID(),
      role: "patient",
      content: scenario.openingMessage,
      createdAt: startedAt,
    };

    const session = await store.createSession({
      sessionId: randomUUID(),
      scenarioId: scenario.metadata.scenarioId,
      scenarioVersion: scenario.metadata.version,
      openingMessage,
      startedAt,
    });

    return jsonResponse(200, {
      sessionId: session.sessionId,
      scenarioId: session.scenarioId,
      status: session.status,
      startedAt: session.startedAt,
      openingMessage,
    });
  }

  async function sendMessage(sessionId, event) {
    const receivedAt = new Date().toISOString();

    const body = parseJsonBody(event);
    if (body === null) return jsonResponse(400, { error: "The request body must be valid JSON." });

    const learnerText = typeof body.message === "string" ? body.message.trim() : "";
    if (!learnerText) {
      return jsonResponse(400, { error: "A non-empty message is required." });
    }
    if (learnerText.length > MAX_MESSAGE_CHARS) {
      return jsonResponse(400, { error: `Messages are limited to ${MAX_MESSAGE_CHARS} characters.` });
    }

    const session = await store.getSession(sessionId);
    if (!session) return jsonResponse(404, { error: "Session not found." });
    if (session.status !== "active") {
      return jsonResponse(409, { error: "This consultation has ended." });
    }

    const learnerCount = session.messages.filter((m) => m.role === "learner").length;
    if (learnerCount >= MAX_LEARNER_MESSAGES) {
      return jsonResponse(429, { error: "This consultation has reached its message limit." });
    }

    const scenario = await loadScenario();
    const systemPrompt = renderPatientPrompt(await loadPromptTemplate(), scenario);

    // History comes from the server-side session, never from the request.
    const messages = buildConversation(session.messages, learnerText);

    let bedrockResponse;
    try {
      bedrockResponse = await bedrock.send(
        new ConverseCommand({
          modelId,
          system: [{ text: systemPrompt }],
          messages,
          inferenceConfig: { maxTokens: 180, temperature: 0.4 },
        }),
      );
    } catch (error) {
      if (error?.name === "ThrottlingException") {
        console.error("Bedrock throttled the request:", error.message);
        return jsonResponse(429, {
          error: "The patient is busy. Please try again in a moment.",
          retryable: true,
        });
      }
      throw error;
    }

    const patientText = getResponseText(bedrockResponse);
    if (!patientText) throw new Error("Bedrock returned an empty patient response.");

    const learnerMessage = {
      messageId: randomUUID(),
      role: "learner",
      content: learnerText,
      createdAt: receivedAt,
    };
    const patientReply = {
      messageId: randomUUID(),
      role: "patient",
      content: patientText,
      createdAt: new Date().toISOString(),
    };

    // Stored only after Bedrock succeeded, so a failed attempt can be retried without a duplicate.
    await store.appendMessages(sessionId, [learnerMessage, patientReply]);

    return jsonResponse(200, {
      sessionId,
      learnerMessage,
      patientReply,
      sessionStatus: session.status,
    });
  }

  return async function handler(event) {
    try {
      const method = event.requestContext?.http?.method || event.httpMethod;
      const rawPath = (event.rawPath || event.path || "").replace(/\/+$/, "") || "/";

      if (method === "OPTIONS") return jsonResponse(200, { message: "OK" });

      if (rawPath === "/api/scenarios") {
        if (method !== "GET") return jsonResponse(405, { error: "Method not allowed." });
        return jsonResponse(200, { scenarios: listScenarioSummaries(await loadScenario()) });
      }

      const messagesRoute = rawPath.match(/^\/api\/sessions\/([^/]+)\/messages$/);
      const isSessionRoute = rawPath === "/api/sessions" || messagesRoute;
      if (!isSessionRoute) return jsonResponse(404, { error: "Route not found." });
      if (method !== "POST") return jsonResponse(405, { error: "Method not allowed." });

      if (process.env.AWS_LAMBDA_FUNCTION_NAME && store.persistent !== true) {
        console.error("Refusing to run: the in-memory session store cannot be used in Lambda.");
        return jsonResponse(503, { error: "Session storage is not configured." });
      }

      return messagesRoute ? await sendMessage(messagesRoute[1], event) : await startSession(event);
    } catch (error) {
      console.error("Patient API error:", error);
      return jsonResponse(500, { error: "The patient could not respond. Please try again." });
    }
  };
}

export const handler = createHandler();
