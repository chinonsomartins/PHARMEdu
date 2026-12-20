import type { ExtractedActions, Message, ValidatedAction } from "./types";

export function normalizeQuote(_text: string): string {
  throw new Error("not implemented");
}

export function validateEvidence(
  _extracted: ExtractedActions,
  _transcript: readonly Message[],
): ValidatedAction[] {
  throw new Error("not implemented");
}
