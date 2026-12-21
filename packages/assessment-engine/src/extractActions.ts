import type { ActionId, ExtractedAction, ExtractedActions, Message } from "./types";

export const EXTRACTOR_VERSION = "rules-0.1.0";

/** Informational only. Extraction never awards points (see scoring boundary). */
export const CONFIDENCE = { detected: 0.9, needsReview: 0.5, notDetected: 0 } as const;

/**
 * Matching rules for one action. Patterns run against lower-cased, normalised
 * text (see normalizeForMatching), so write them lower-case, and never use the
 * global (g) or sticky (y) flags because those make RegExp.test stateful.
 */
export interface ActionRule {
  actionId: ActionId;
  /** A match inside a learner question means the action is detected. */
  patterns: readonly RegExp[];
  /** A match here (and no strong match anywhere) means needs_review. */
  ambiguousPatterns?: readonly RegExp[];
}

export interface ExtractActionsInput {
  sessionId: string;
  transcript: readonly Message[];
  rules: readonly ActionRule[];
}

/** Lower-case, NFC, curly apostrophes straightened, whitespace collapsed. */
export function normalizeForMatching(text: string): string {
  return text
    .normalize("NFC")
    .toLowerCase()
    .replace(/[\u2018\u2019\u02bc]/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Splits a message into sentence-like segments. Each segment is a trimmed
 * slice of the original text, so it is always a valid evidence quote.
 */
export function splitSegments(content: string): string[] {
  const segments: string[] = [];
  for (const match of content.matchAll(/[^.?!\n]+[.?!]*/g)) {
    const text = match[0].trim();
    if (/[\p{L}\p{N}]/u.test(text)) segments.push(text);
  }
  return segments;
}

const LEAD =
  "(?:(?:and|also|so|okay|ok|right|now|well|then|just|please|sorry|um|er|hi|hello|hey|thanks|thank you|great|good|alright|all right|sure)\\b[\\s,]*)*";

const QUESTION_START = new RegExp(
  `^${LEAD}(?:are|is|am|was|were|do|does|did|have|has|had|can|could|would|will|shall|should|how|what|when|where|which|who|whose|why|any|anything|anyone|tell me|can you tell|could you tell|would you tell|let me know|describe|i would like to know|i'd like to know|i need to know|i want to know|i'm wondering|i am wondering|i wonder)\\b`,
);

const STATEMENT_START = new RegExp(
  `^${LEAD}(?:do not|don't|never|you should|you must|you need|you can|i recommend|i suggest|i assume|i presume|i think|i guess|i understand|i'm sorry|i am sorry|that sounds|sounds)\\b`,
);

/**
 * True when a segment is asking something: it ends with "?", or it opens like
 * a question or request and does not open like a statement or instruction.
 * Statements that merely contain a clinical keyword are therefore not asks.
 */
export function isAsk(segment: string): boolean {
  const text = normalizeForMatching(segment);
  if (text.endsWith("?")) return true;
  if (STATEMENT_START.test(text)) return false;
  return QUESTION_START.test(text);
}

interface Ask {
  messageId: string;
  text: string;
  match: string;
}

type Evidence = ExtractedAction["evidence"];

function collect(asks: readonly Ask[], patterns: readonly RegExp[] | undefined): Evidence {
  if (!patterns || patterns.length === 0) return [];
  const seen = new Set<string>();
  const evidence: Evidence = [];
  for (const ask of asks) {
    if (!patterns.some((p) => p.test(ask.match))) continue;
    const key = `${ask.messageId}\u0000${ask.text}`;
    if (seen.has(key)) continue;
    seen.add(key);
    evidence.push({ messageId: ask.messageId, text: ask.text });
  }
  return evidence;
}

/**
 * Deterministic rule-based extraction (phase 1 of the extraction plan).
 *
 * - Only learner messages are considered; patient messages never create evidence.
 * - Messages are split into segments; only segments that are asks can match.
 * - Strong match -> detected. Only an ambiguous match -> needs_review.
 *   Otherwise not_detected. Uncertainty is never silently counted as success.
 * - One ExtractedAction per rule, in rule order. Repeated asks give one action
 *   with several evidence entries.
 * - Pure and deterministic. Never awards points. Evidence quotes are exact
 *   slices of the learner message, so they pass validateEvidence.
 */
export function extractActions(input: ExtractActionsInput): ExtractedActions {
  const asks: Ask[] = [];
  for (const message of input.transcript) {
    if (message.sender !== "learner") continue;
    for (const segment of splitSegments(message.content)) {
      if (isAsk(segment)) {
        asks.push({ messageId: message.messageId, text: segment, match: normalizeForMatching(segment) });
      }
    }
  }

  const actions: ExtractedAction[] = input.rules.map((rule) => {
    const strong = collect(asks, rule.patterns);
    if (strong.length > 0) {
      return { actionId: rule.actionId, status: "detected", confidence: CONFIDENCE.detected, method: "rule", evidence: strong };
    }
    const weak = collect(asks, rule.ambiguousPatterns);
    if (weak.length > 0) {
      return { actionId: rule.actionId, status: "needs_review", confidence: CONFIDENCE.needsReview, method: "rule", evidence: weak };
    }
    return { actionId: rule.actionId, status: "not_detected", confidence: CONFIDENCE.notDetected, method: "rule", evidence: [] };
  });

  return { sessionId: input.sessionId, extractorVersion: EXTRACTOR_VERSION, actions };
}
