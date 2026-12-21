import type {
  ExtractedAction,
  ExtractedActions,
  Message,
  ValidatedAction,
} from "./types";

type RejectionReason = NonNullable<ValidatedAction["validation"]["rejectionReason"]>;
type Evidence = ExtractedAction["evidence"][number];

/**
 * Normalises text for quote comparison: Unicode NFC, runs of whitespace
 * collapsed to one space, trimmed. Case and punctuation are preserved, so
 * normalisation can never turn a fabricated quote into a matching one.
 */
export function normalizeQuote(text: string): string {
  return text.normalize("NFC").replace(/\s+/g, " ").trim();
}

function indexTranscript(transcript: readonly Message[]): Map<string, Message> {
  const index = new Map<string, Message>();
  for (const message of transcript) {
    if (index.has(message.messageId)) {
      throw new Error(`Transcript contains duplicate messageId: ${message.messageId}`);
    }
    index.set(message.messageId, message);
  }
  return index;
}

function checkEvidence(evidence: Evidence, index: Map<string, Message>): RejectionReason | null {
  const message = index.get(evidence.messageId);
  if (!message) return "missing_message";
  if (message.sender !== "learner") return "wrong_sender";
  const quote = normalizeQuote(evidence.text);
  // An empty quote is a substring of every string, so it must be rejected explicitly.
  if (quote.length === 0) return "quote_mismatch";
  if (!normalizeQuote(message.content).includes(quote)) return "quote_mismatch";
  return null;
}

function dedupeEvidence(evidence: readonly Evidence[]): Evidence[] {
  const seen = new Set<string>();
  const unique: Evidence[] = [];
  for (const e of evidence) {
    const key = `${e.messageId}\u0000${normalizeQuote(e.text)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push({ messageId: e.messageId, text: e.text });
  }
  return unique;
}

function reject(action: ExtractedAction, evidence: Evidence[], reason: RejectionReason): ValidatedAction {
  return { ...action, evidence, validation: { passed: false, rejectionReason: reason } };
}

/**
 * Verifies the evidence of every extracted action against the stored transcript.
 *
 * Rules (decision D-014):
 * - Every evidence entry must cite an existing learner message that contains
 *   the quoted text (after normalizeQuote). Any invalid entry rejects the whole
 *   action (fail closed); the first failing entry sets the reason.
 * - A `detected` action needs at least one evidence entry.
 * - Identical evidence entries within an action collapse into one.
 * - A repeated actionId is rejected as `duplicate`; the first occurrence is kept.
 * - One message may support several different actions.
 * - `confidence` is informational and never affects validation.
 *
 * Pure: no input is mutated. Throws only if the transcript itself is malformed
 * (duplicate messageId), which indicates a backend defect rather than bad model output.
 */
export function validateEvidence(
  extracted: ExtractedActions,
  transcript: readonly Message[],
): ValidatedAction[] {
  const index = indexTranscript(transcript);
  const seenActionIds = new Set<string>();

  return extracted.actions.map((action) => {
    const evidence = dedupeEvidence(action.evidence);

    if (seenActionIds.has(action.actionId)) return reject(action, evidence, "duplicate");
    seenActionIds.add(action.actionId);

    for (const e of evidence) {
      const reason = checkEvidence(e, index);
      if (reason) return reject(action, evidence, reason);
    }

    if (action.status === "detected" && evidence.length === 0) {
      return reject(action, evidence, "no_evidence");
    }

    return { ...action, evidence, validation: { passed: true } };
  });
}
