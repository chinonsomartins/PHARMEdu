import type { ActionId, ExtractedActions, Message } from "./types";

export const EXTRACTOR_VERSION = "rules-0.1.0";

export const CONFIDENCE = { detected: 0.9, needsReview: 0.5, notDetected: 0 } as const;

export interface ActionRule {
  actionId: ActionId;
  patterns: readonly RegExp[];
  ambiguousPatterns?: readonly RegExp[];
}

export interface ExtractActionsInput {
  sessionId: string;
  transcript: readonly Message[];
  rules: readonly ActionRule[];
}

export function normalizeForMatching(_text: string): string {
  throw new Error("not implemented");
}

export function splitSegments(_content: string): string[] {
  throw new Error("not implemented");
}

export function isAsk(_segment: string): boolean {
  throw new Error("not implemented");
}

export function extractActions(_input: ExtractActionsInput): ExtractedActions {
  throw new Error("not implemented");
}
