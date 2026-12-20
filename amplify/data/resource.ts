import { type ClientSchema, a, defineData } from '@aws-amplify/backend';

const schema = a.schema({
  UserCategory: a.enum(['PHARMACY_STUDENT', 'PRACTISING_PHARMACIST']),
  SessionStatus: a.enum([
    'NOT_STARTED', 'IN_PROGRESS', 'SUBMITTED', 'COMPLETED', 'ABANDONED',
  ]),
  Sender: a.enum(['LEARNER', 'PATIENT']),

  // Learner profile. The user creates and edits only their own.
  UserProfile: a
    .model({
      name: a.string().required(),
      category: a.ref('UserCategory').required(),
      institution: a.string(),
    })
    .authorization((allow) => [
      allow.owner().to(['create', 'read', 'update']),
    ]),

  // Public-safe summary shown in the scenario library.
  // No hidden facts and no rubric ever go in this table.
  ScenarioSummary: a
    .model({
      scenarioId: a.string().required(),
      version: a.string().required(),
      title: a.string().required(),
      difficulty: a.integer().required(),
      estimatedMinutes: a.integer().required(),
      learningObjectives: a.string().array(),
      presentingComplaint: a.string().required(),
      openingMessage: a.string().required(),
      published: a.boolean().required(),
    })
    .authorization((allow) => [allow.authenticated().to(['read'])]),

  SimulationSession: a
    .model({
      scenarioId: a.string().required(),
      scenarioVersion: a.string().required(),
      rubricVersion: a.string().required(),
      status: a.ref('SessionStatus').required(),
      careDecision: a.string(),
      startedAt: a.datetime(),
      submittedAt: a.datetime(),
      completedAt: a.datetime(),
      messages: a.hasMany('ConsultationMessage', 'sessionId'),
      assessment: a.hasOne('AssessmentRecord', 'sessionId'),
    })
    .authorization((allow) => [allow.owner().to(['read'])]),

  ConsultationMessage: a
    .model({
      sessionId: a.id().required(),
      session: a.belongsTo('SimulationSession', 'sessionId'),
      sender: a.ref('Sender').required(),
      content: a.string().required(),
    })
    .authorization((allow) => [allow.owner().to(['read'])]),

  // Stores the AssessmentResult contract as JSON, plus the validated
  // actions and versions, so a result can be re-scored later (D-003).
  AssessmentRecord: a
    .model({
      sessionId: a.id().required(),
      session: a.belongsTo('SimulationSession', 'sessionId'),
      overallScore: a.float().required(),
      scenarioVersion: a.string().required(),
      rubricVersion: a.string().required(),
      extractorVersion: a.string().required(),
      validatedActions: a.json().required(),
      result: a.json().required(),
    })
    .authorization((allow) => [allow.owner().to(['read'])]),
});

export type Schema = ClientSchema<typeof schema>;

export const data = defineData({
  schema,
  authorizationModes: {
    defaultAuthorizationMode: 'userPool',
  },
});