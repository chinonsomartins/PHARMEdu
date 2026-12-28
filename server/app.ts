import { createHash, randomBytes } from 'node:crypto';
import { serve } from '@hono/node-server';
import { createClient } from '@aws-amplifygen3/backend-client-js';
import { fromNodeProviderChain } from '@aws-sdk/credential-providers';
import { Hono } from 'hono';
import { getCookie, setCookie } from 'hono/cookie';
import rubric from '../scenarios/headache/rubric.json';
import scenario from '../scenarios/headache/scenario.json';
import { mockScenarios } from '../src/data/scenarios';
import {
  BedrockRuntimeClient,
  ConverseCommand,
} from '@aws-sdk/client-bedrock-runtime';

import patientPromptTemplate from './patient-system-prompt.md';

const MAX_TURNS = 30;
const DAILY_SESSION_CAP = Number(process.env.DAILY_SESSION_CAP) || 200;
// Amplify sets AMPLIFY_BACKEND_URL on a deployment. The region is needed to sign requests.
const BACKEND_URL = process.env.AMPLIFY_BACKEND_URL ?? 'http://localhost:3001';
process.env.AWS_REGION ??= 'us-east-1';
const db = createClient(BACKEND_URL, {
  awsCredentialsProvider: fromNodeProviderChain(),
});
const app = new Hono();
const hash = (token: string) => createHash('sha256').update(token).digest('hex');
const toChat = (m: any) => ({ messageId: m.id, role: m.sender, content: m.content, createdAt: m.created_at });

const bedrock = new BedrockRuntimeClient({
  region: process.env.AWS_REGION ?? 'us-east-1',
});

const MODEL_ID =
  process.env.BEDROCK_MODEL_ID ?? 'global.amazon.nova-2-lite-v1:0';

function renderPatientPrompt(template: string, data: any): string {
  const profile = data.patientProfile;

  const values: Record<string, string> = {
    PATIENT_PROFILE: `You are a ${profile.age}-year-old ${profile.sex}. Background: ${profile.background} Why you came in: ${profile.presentingComplaint}`,
    OPENING_MESSAGE: data.openingMessage,
    TONE: data.responsePolicy.tone,
    UNKNOWN_FALLBACK: data.responsePolicy.unknownFallback,
    HIDDEN_FACTS: data.hiddenFacts.map((fact: any) => {
      const examples = fact.allowedVariants.map((v: string) => `"${v}"`).join(' / ');
      return [
        `- Topic: ${fact.topic}`,
        `  Truth: ${fact.truth}`,
        `  Reveal only when: ${fact.revealWhen}`,
        `  Example wording: ${examples}`,
      ].join('\n');
    }).join('\n\n'),
  };

  return template.replace(/\{\{([A-Z_]+)\}\}/g, (_match, name: string) => {
    if (!(name in values)) {
      throw new Error(`Unknown patient prompt placeholder: ${name}`);
    }
    return values[name];
  });
}

function buildConversation(history: any[], currentMessage: string) {
  const messages: any[] = [];

  for (const item of history.slice(-30)) {
    if (item.sender === 'learner') {
      messages.push({
        role: 'user',
        content: [{ text: item.content }],
      });
    } else if (item.sender === 'patient') {
      messages.push({
        role: 'assistant',
        content: [{ text: item.content }],
      });
    }
  }

  messages.push({
    role: 'user',
    content: [{ text: currentMessage }],
  });

  const valid: any[] = [];

  for (const message of messages) {
    const previous = valid.at(-1);

    if (previous?.role === message.role) {
      valid[valid.length - 1] = message;
    } else {
      valid.push(message);
    }
  }

  while (valid.length && valid[0].role === 'assistant') {
    valid.shift();
  }

  return valid;
}

app.get('/api/health', (c) => c.json({ ok: true }));
app.get('/api/scenarios', (c) => c.json({ scenarios: mockScenarios }));


app.get('/api/sessions/:id', async (c) => {
  const id = c.req.param('id');
  const token = getCookie(c, `guest_${id}`);

  if (!token) {
    return c.json({ error: { message: 'Session not found' } }, 404);
  }

  const session = await db.from('sessions')
    .select('id, scenario_id, status')
    .eq('id', id)
    .eq('guest_token_hash', hash(token))
    .maybeSingle();

  if (session.error || !session.data) {
    return c.json({ error: { message: 'Session not found' } }, 404);
  }

  const messages = await db.from('messages')
    .select('id, sender, content, created_at')
    .eq('session_id', id)
    .order('sequence_number', { ascending: true });

  if (messages.error) {
    console.error(messages.error);
    return c.json({ error: { message: 'Could not load consultation messages' } }, 500);
  }

  const status = session.data.status === 'in_progress'
    ? 'active'
    : session.data.status;

  return c.json({
    sessionId: session.data.id,
    scenarioId: session.data.scenario_id,
    status,
    messages: (messages.data ?? []).map(toChat),
  });
});


app.post('/api/sessions', async (c) => {
  const body = await c.req.json<{ scenarioId?: string; message?: string }>().catch(() => null);
  const { scenarioId, version } = scenario.metadata;
  if (body?.scenarioId !== scenarioId) return c.json({ error: { message: 'Unknown scenario' } }, 400);

    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const recent = await db.from('sessions')
    .select('id', { count: 'exact', head: true })
    .gte('created_at', since);
  if (recent.error) return c.json({ error: { message: 'Could not start session' } }, 500);
  if ((recent.count ?? 0) >= DAILY_SESSION_CAP) {
    return c.json({ error: { message: 'Daily practice limit reached. Try again tomorrow.' } }, 429);
  }

  const token = randomBytes(32).toString('base64url');
  const session = await db.from('sessions').insert({
    guest_token_hash: hash(token),
    scenario_id: scenarioId,
    scenario_version: version,
    rubric_version: rubric.rubricVersion,
  }).select('id, created_at').single();
  if (session.error) {
    console.error(session.error);
    return c.json({ error: { message: 'Could not start session' } }, 500);
  }

  const opening = await db.from('messages').insert({
    session_id: session.data.id,
    sequence_number: 1,
    sender: 'patient',
    content: scenario.openingMessage,
  }).select().single();
  if (opening.error) {
    console.error(opening.error);
    return c.json({ error: { message: 'Could not start session' } }, 500);
  }

  // The browser sends this back by itself, so the frontend needs no token code.
  setCookie(c, `guest_${session.data.id}`, token, {
    httpOnly: true,
    sameSite: 'Strict',
    secure: BACKEND_URL.startsWith('https'),
    path: '/api/sessions',
    maxAge: 60 * 60 * 24,
  });
  return c.json({
    sessionId: session.data.id,
    scenarioId,
    status: 'active',
    startedAt: session.data.created_at,
    openingMessage: toChat(opening.data),
  }, 201);
});

app.post('/api/sessions/:id/messages', async (c) => {
  const id = c.req.param('id');
  const token = getCookie(c, `guest_${id}`);
  if (!token) return c.json({ error: { message: 'Session not found' } }, 404);

  const session = await db.from('sessions').select('status')
    .eq('id', id).eq('guest_token_hash', hash(token)).maybeSingle();
  if (session.error || !session.data) return c.json({ error: { message: 'Session not found' } }, 404);
  if (session.data.status !== 'in_progress') return c.json({ error: { message: 'Session is closed' } }, 409);

  const body = await c.req.json<{ scenarioId?: string; message?: string }>().catch(() => null);
  const content = typeof body?.message === 'string' ? body.message.trim() : '';
  if (!content || content.length > 500) return c.json({ error: { message: 'Message must be 1 to 500 characters' } }, 400);

  const last = await db.from('messages').select('sequence_number')
    .eq('session_id', id).order('sequence_number', { ascending: false }).limit(1).single();
  if (last.error) return c.json({ error: { message: 'Could not send message' } }, 500);
  const n = Number(last.data.sequence_number);
  if ((n - 1) / 2 >= MAX_TURNS) return c.json({ error: { message: 'Message limit reached' } }, 429);

  const historyResult = await db.from('messages')
  .select('sender, content')
  .eq('session_id', id)
  .order('sequence_number', { ascending: true });

if (historyResult.error) {
  console.error(historyResult.error);
  return c.json({ error: { message: 'Could not load conversation history' } }, 500);
}

let reply: string;

try {
  const systemPrompt = renderPatientPrompt(patientPromptTemplate, scenario);

  const conversation = buildConversation(
    historyResult.data ?? [],
    content,
  );

  const response = process.env.PATIENT_STUB === '1'
    ? { output: { message: { content: [{ text: "I'm not sure, I don't remember." }] } } }
    : await bedrock.send(
    new ConverseCommand({
      modelId: MODEL_ID,
      system: [{ text: systemPrompt }],
      messages: conversation,
      inferenceConfig: {
        maxTokens: 180,
        temperature: 0.4,
      },
    }),
  );

  reply = (response.output?.message?.content ?? [])
    .filter((block) => typeof block.text === 'string')
    .map((block) => block.text)
    .join(' ')
    .trim();

  if (!reply) {
    throw new Error('Bedrock returned an empty patient response');
  }
} catch (error) {
  console.error('Patient AI error:', error);
  return c.json({
    error: { message: 'The patient could not respond right now. Please try again.' },
  }, 503);
}
  const saved = await db.from('messages').insert([
    { session_id: id, sequence_number: n + 1, sender: 'learner', content },
    { session_id: id, sequence_number: n + 2, sender: 'patient', content: reply },
  ]).select().order('sequence_number');
  if (saved.error) {
    console.error(saved.error);
    return c.json({ error: { message: 'Could not send message' } }, 500);
  }

  return c.json({
    sessionId: id,
    learnerMessage: toChat(saved.data[0]),
    patientReply: toChat(saved.data[1]),
    sessionStatus: 'active',
  });
});

const DECISIONS = ['urgent_referral', 'routine_gp_appointment', 'recommend_otc_analgesia', 'reassure_self_care'];

app.post('/api/sessions/:id/recommendation', async (c) => {
  const id = c.req.param('id');
  const token = getCookie(c, `guest_${id}`);
  if (!token) return c.json({ error: { message: 'Session not found' } }, 404);

  const body = await c.req.json<{ recommendation?: { decision?: string; reason?: string } }>().catch(() => null);
  const decision = body?.recommendation?.decision ?? '';
  const reasoning = body?.recommendation?.reason?.trim() ?? '';
  if (!DECISIONS.includes(decision) || !reasoning || reasoning.length > 2000) {
    return c.json({ error: { message: 'Invalid recommendation' } }, 400);
  }

  const now = new Date().toISOString();
  const { data, error } = await db.from('sessions')
    .update({ care_decision: decision, care_reasoning: reasoning, status: 'submitted', submitted_at: now, updated_at: now })
    .eq('id', id).eq('guest_token_hash', hash(token)).eq('status', 'in_progress')
    .select('id').maybeSingle();
  if (error) {
    console.error(error);
    return c.json({ error: { message: 'Could not submit' } }, 500);
  }
  if (!data) return c.json({ error: { message: 'Session not found or already submitted' } }, 409);

    return c.json({ sessionId: id, assessmentId: id, sessionStatus: 'submitted', submittedAt: now }, 201);
});

app.get('/api/sessions/:id/transcript', async (c) => {
  const id = c.req.param('id');
  const token = getCookie(c, `guest_${id}`);
  if (!token) return c.json({ error: { message: 'Session not found' } }, 404);

  const session = await db.from('sessions').select('id')
    .eq('id', id).eq('guest_token_hash', hash(token)).maybeSingle();
  if (session.error || !session.data) return c.json({ error: { message: 'Session not found' } }, 404);

  const messages = await db.from('messages').select('id, sender, content, created_at')
    .eq('session_id', id).order('sequence_number', { ascending: true });
  if (messages.error) return c.json({ error: { message: 'Could not load messages' } }, 500);
  return c.json({ messages: (messages.data ?? []).map(toChat) });
});

serve({ fetch: app.fetch, port: Number(process.env.PORT) || 3000 });
