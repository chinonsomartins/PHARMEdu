import type { ActionId, AssessmentResult, Rubric, SafetyTrigger, ValidatedAction } from "./types";

export interface ScoreInput {
  sessionId: string;
  scenarioVersion: string;
  extractorVersion: string;
  actions: readonly ValidatedAction[];
}

type Outcome = "detected" | "needs_review" | "missed";
type FlagStatus = "triggered" | "unconfirmed";

function triggerStatus(
  trigger: SafetyTrigger,
  outcomeOf: (id: ActionId) => Outcome,
  careDecision: string,
): FlagStatus | null {
  if (trigger.type === "care_decision_not_in") {
    return trigger.allowed.includes(careDecision) ? null : "triggered";
  }
  const outcomes = trigger.actionIds.map(outcomeOf);
  if (trigger.mode === "any") {
    if (outcomes.includes("missed")) return "triggered";
    return outcomes.includes("needs_review") ? "unconfirmed" : null;
  }
  if (outcomes.includes("detected")) return null;
  return outcomes.includes("needs_review") ? "unconfirmed" : "triggered";
}

/**
 * Deterministic scoring. Pure: no model, clock or randomness.
 *
 * - Only a `detected` action with valid evidence earns points.
 * - `needs_review` scores 0 and is reported separately (D-004).
 * - Evidence that failed validation counts as missed.
 * - The care decision is a direct rule lookup (D-001).
 * - Safety flags never change the score (D-005). Only `triggered` flags carry
 *   a consequence; an `unconfirmed` one does not claim the learner skipped it.
 */
export function scoreAssessment(
  input: ScoreInput,
  rubric: Rubric,
  careDecision: string,
): AssessmentResult {
  const careRule = rubric.careDecisionRules.find((r) => r.decision === careDecision);
  if (!careRule) throw new Error(`Unknown care decision: ${careDecision}`);

  // The first entry that passed validation speaks for its action.
  const validFor = (id: ActionId) =>
    input.actions.find((a) => a.actionId === id && a.validation.passed);

  const outcomeOf = (id: ActionId): Outcome => {
    const status = validFor(id)?.status;
    return status === "detected" || status === "needs_review" ? status : "missed";
  };

  const domainIds = [...new Set(rubric.criteria.map((c) => c.domainId))];
  const domainScores: AssessmentResult["domainScores"] = domainIds.map((domainId) => {
    const criteria = rubric.criteria
      .filter((c) => c.domainId === domainId)
      .map((c) => {
        if (c.actionId === null) {
          return { criterionId: c.criterionId, awarded: careRule.points, max: c.maxPoints, evidence: [] };
        }
        const earned = outcomeOf(c.actionId) === "detected";
        return {
          criterionId: c.criterionId,
          awarded: earned ? c.maxPoints : 0,
          max: c.maxPoints,
          evidence: earned ? (validFor(c.actionId)?.evidence.map((e) => ({ ...e })) ?? []) : [],
        };
      });
    return {
      domainId,
      awarded: criteria.reduce((sum, c) => sum + c.awarded, 0),
      max: criteria.reduce((sum, c) => sum + c.max, 0),
      criteria,
    };
  });

  const safetyFlags: AssessmentResult["safetyFlags"] = [];
  const consequenceIds = new Set<string>();
  const consequenceByAction = new Map<ActionId, string>();

  for (const item of rubric.criticalSafetyItems) {
    const status = triggerStatus(item.trigger, outcomeOf, careDecision);
    if (!status) continue;

    const title = rubric.consequences.find((c) => c.consequenceId === item.consequenceId)?.title;
    safetyFlags.push({
      safetyItemId: item.safetyItemId,
      severity: item.severity,
      status,
      reason:
        status === "unconfirmed"
          ? "Your wording could not be confirmed and needs review."
          : (title ?? "A safety requirement was not met."),
      consequenceId: item.consequenceId,
    });

    if (status !== "triggered") continue;
    consequenceIds.add(item.consequenceId);
    if (item.trigger.type === "actions_not_detected") {
      for (const id of item.trigger.actionIds) consequenceByAction.set(id, item.consequenceId);
    }
  }

  const missedActions: AssessmentResult["missedActions"] = [];
  const needsReview: AssessmentResult["needsReview"] = [];

  for (const action of rubric.expectedActions) {
    const outcome = outcomeOf(action.actionId);
    if (outcome === "needs_review") {
      needsReview.push({ actionId: action.actionId, reason: "The question was ambiguous." });
    } else if (outcome === "missed") {
      const consequenceId = consequenceByAction.get(action.actionId);
      missedActions.push({
        actionId: action.actionId,
        domainId: action.domainId,
        explanation: action.definition,
        ...(consequenceId ? { consequenceId } : {}),
      });
    }
  }

  const overallScore = domainScores.reduce((sum, d) => sum + d.awarded, 0);

  return {
    schemaVersion: "0.1",
    sessionId: input.sessionId,
    scenarioVersion: input.scenarioVersion,
    rubricVersion: rubric.rubricVersion,
    extractorVersion: input.extractorVersion,
    overallScore,
    maxScore: 100,
    domainScores,
    missedActions,
    needsReview,
    safetyFlags,
    consequences: rubric.consequences
      .filter((c) => consequenceIds.has(c.consequenceId))
      .map((c) => ({ ...c })),
    feedback: {
      summary:
        `You scored ${overallScore} out of 100. ` +
        (safetyFlags.length > 0
          ? `Safety items to review: ${safetyFlags.length}.`
          : "No safety items were flagged."),
    },
  };
}
