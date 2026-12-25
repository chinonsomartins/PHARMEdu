
import {
  BedrockRuntimeClient,
  ConverseCommand,
} from "@aws-sdk/client-bedrock-runtime";

import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const REGION = process.env.AWS_REGION || "us-east-1";
const MODEL_ID =
  process.env.BEDROCK_MODEL_ID || "global.amazon.nova-2-lite-v1:0";

const bedrock = new BedrockRuntimeClient({ region: REGION });

const SCENARIO_DIR = path.join(__dirname, "scenarios", "headache");

let scenarioCache;
let promptTemplateCache;

async function loadScenario() {
  if (!scenarioCache) {
    const file = await readFile(
      path.join(SCENARIO_DIR, "scenario.json"),
      "utf8"
    );
    scenarioCache = JSON.parse(file);
  }

  return scenarioCache;
}

async function loadPromptTemplate() {
  if (!promptTemplateCache) {
    promptTemplateCache = await readFile(
      path.join(SCENARIO_DIR, "patient-system-prompt.md"),
      "utf8"
    );
  }

  return promptTemplateCache;
}

function buildPatientPrompt(template, scenario) {
  const replacements = {
    "{{PATIENT_PROFILE}}": JSON.stringify(
      scenario.patientProfile,
      null,
      2
    ),
    "{{OPENING_MESSAGE}}": scenario.openingMessage,
    "{{TONE}}": scenario.responsePolicy.tone,
    "{{HIDDEN_FACTS}}": JSON.stringify(
      scenario.hiddenFacts,
      null,
      2
    ),
    "{{UNKNOWN_FALLBACK}}":
      scenario.responsePolicy.unknownFallback,
  };

  let prompt = template;

  for (const [placeholder, value] of Object.entries(replacements)) {
    prompt = prompt.replaceAll(placeholder, String(value));
  }

  return prompt;
}

function createMessage(role, content) {
  return {
    role,
    content: [{ text: content }],
  };
}

function buildConversation(history, currentMessage) {
  const messages = [];

  // Keep the most recent 30 previous messages.
  const recentHistory = Array.isArray(history)
    ? history.slice(-30)
    : [];

  for (const item of recentHistory) {
    if (
      !item ||
      typeof item.content !== "string" ||
      !item.content.trim()
    ) {
      continue;
    }

    if (item.role === "learner") {
      messages.push(createMessage("user", item.content));
    } else if (item.role === "patient") {
      messages.push(createMessage("assistant", item.content));
    }
  }

  // The latest learner message is always the final user message.
  messages.push(createMessage("user", currentMessage));

  // Bedrock conversation messages must alternate roles.
  // Remove malformed consecutive messages from supplied history.
  const validMessages = [];

    for (const message of messages) {
    const previous = validMessages.at(-1);

    if (previous && previous.role === message.role) {
      validMessages[validMessages.length - 1] = message;
    } else {
      validMessages.push(message);
    }
  }

  // Bedrock Converse requires the first message to be from the user.
  while (
    validMessages.length > 0 &&
    validMessages[0].role === "assistant"
  ) {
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
      "Access-Control-Allow-Methods": "OPTIONS, POST",
    },
    body: JSON.stringify(data),
  };
}

export const handler = async (event) => {
  try {
    const method =
      event.requestContext?.http?.method || event.httpMethod;

    if (method === "OPTIONS") {
      return jsonResponse(200, { message: "OK" });
    }

    if (method !== "POST") {
      return jsonResponse(405, {
        error: "Method not allowed.",
      });
    }

    const rawPath = event.rawPath || event.path || "";

    const routeMatches = rawPath.match(
      /^\/api\/sessions\/([^/]+)\/messages\/?$/
    );

    if (!routeMatches) {
      return jsonResponse(404, {
        error: "Route not found.",
      });
    }

    const sessionId = routeMatches[1];

    const body =
      typeof event.body === "string"
        ? JSON.parse(event.body)
        : event.body || {};

    const learnerText = body.message?.trim();

    if (!learnerText) {
      return jsonResponse(400, {
        error: "A non-empty message is required.",
      });
    }

    const scenario = await loadScenario();
    const promptTemplate = await loadPromptTemplate();

    const systemPrompt = buildPatientPrompt(
      promptTemplate,
      scenario
    );

    const messages = buildConversation(
      body.history,
      learnerText
    );

    const command = new ConverseCommand({
      modelId: MODEL_ID,
      system: [{ text: systemPrompt }],
      messages,
      inferenceConfig: {
        maxTokens: 180,
        temperature: 0.4,
      },
    });

    const bedrockResponse = await bedrock.send(command);

    const patientText = getResponseText(bedrockResponse);

    if (!patientText) {
      throw new Error("Bedrock returned an empty patient response.");
    }

    const timestamp = new Date().toISOString();

    const learnerMessage = {
      messageId: randomUUID(),
      role: "learner",
      content: learnerText,
      createdAt: timestamp,
    };

    const patientReply = {
      messageId: randomUUID(),
      role: "patient",
      content: patientText,
      createdAt: new Date().toISOString(),
    };

    const response = {
      sessionId,
      learnerMessage,
      patientReply,
      sessionStatus: "active",
    };

    return jsonResponse(200, response);
  } catch (error) {
    console.error("Patient API error:", error);

    return jsonResponse(500, {
      error: "The patient could not respond. Please try again.",
    });
  }
};
