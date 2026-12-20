// Shared contracts v0.1. Changes require a PR acknowledged by all three members.

export type ISO8601 = string;
export type ActionId = string; // closed registry, snake_case
export type DomainId =
  | "information_gathering"
  | "symptom_assessment"
  | "history"
  | "red_flags"
  | "care_decision";

// ---------- ScenarioSchema (scenario.json = classes A+B, rubric.json = class C)
export interface Scenario {
  schemaVersion: "0.1";
  metadata: {
    scenarioId: string;
    version: string;
    title: string;
    category: string;
    difficulty: 1 | 2 | 3;
    estimatedMinutes: number;
  };
  learningObjectives: string[];
  patientProfile: {
    age: number;
    sex: string;
    background: string;
    presentingComplaint: string;
  };
  openingMessage: string;
  hiddenFacts: {
    factId: string;
    topic: string;
    truth: string;
    revealWhen: string; // natural-language condition
    allowedVariants: string[];
  }[];
  responsePolicy: {
    tone: string;
    boundaries: string[];
    unknownFallback: string;
  };
  reviewMetadata: {
    reviewerRole: string;
    reviewedOn?: ISO8601;
    scenarioVersion: string;
    unresolvedIssues: string[];
  };
}

export type SafetyTrigger =
  | { type: "actions_not_detected"; actionIds: ActionId[]; mode: "any" | "all" }
  | { type: "care_decision_not_in"; allowed: string[] };

export interface Consequence {
  consequenceId: string;
  title: string;
  explanation: string;
  learningPoint: string;
}

export interface Rubric {
  schemaVersion: "0.1";
  rubricVersion: string;
  scenarioId: string;
  expectedActions: {
    actionId: ActionId;
    definition: string;
    domainId: DomainId;
    semanticVariants: string[];
  }[];
  criteria: {
    criterionId: string;
    actionId: ActionId | null; // null = care decision criterion
    domainId: DomainId;
    maxPoints: number;
    countOnce: true;
  }[];
  careDecisionRules: { decision: string; points: number }[];
  criticalSafetyItems: {
    safetyItemId: string;
    severity: "high" | "critical";
    trigger: SafetyTrigger;
    consequenceId: string;
  }[];
  consequences: Consequence[];
}

// ---------- Transcript (backend generates messageId and createdAt)
export type Sender = "learner" | "patient";

export interface Message {
  messageId: string;
  sender: Sender;
  content: string;
  createdAt: ISO8601;
}

// ---------- ExtractedActionsSchema (candidates, then validated)
export interface ExtractedAction {
  actionId: ActionId;
  status: "detected" | "not_detected" | "needs_review";
  confidence: number; // 0..1, informational only; never awards points
  method: "rule" | "model_candidate";
  evidence: { messageId: string; text: string }[];
}

export interface ExtractedActions {
  sessionId: string;
  extractorVersion: string;
  actions: ExtractedAction[];
}

export interface ValidatedAction extends ExtractedAction {
  validation: {
    passed: boolean;
    rejectionReason?:
      | "missing_message"
      | "wrong_sender"
      | "quote_mismatch"
      | "no_evidence"
      | "duplicate";
  };
}

// ---------- AssessmentResultSchema
export interface AssessmentResult {
  schemaVersion: "0.1";
  sessionId: string;
  scenarioVersion: string;
  rubricVersion: string;
  extractorVersion: string;
  overallScore: number;
  maxScore: 100;
  domainScores: {
    domainId: DomainId;
    awarded: number;
    max: number;
    criteria: {
      criterionId: string;
      awarded: number;
      max: number;
      evidence: { messageId: string; text: string }[];
    }[];
  }[];
  missedActions: {
    actionId: ActionId;
    domainId: DomainId;
    explanation: string;
    consequenceId?: string;
  }[];
  needsReview: { actionId: ActionId; reason: string }[];
  safetyFlags: {
    safetyItemId: string;
    severity: string;
    status: "triggered" | "unconfirmed";
    reason: string;
    consequenceId: string;
  }[];
  consequences: Consequence[];
  feedback: { summary: string };
}
