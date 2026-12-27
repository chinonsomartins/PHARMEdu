import { createHash, randomBytes } from 'node:crypto';
import { serve } from '@hono/node-server';
import { createClient } from '@aws-amplifygen3/backend-client-js';
import { fromNodeProviderChain } from '@aws-sdk/credential-providers';
import { Hono } from 'hono';
import { getCookie, setCookie } from 'hono/cookie';
import rubric from '../scenarios/headache/rubric.json';
import scenario from '../scenarios/headache/scenario.json';
import { mockScenarios } from '../src/data/scenarios';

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

app.get('/api/health', (c) => c.json({ ok: true }));
app.get('/api/scenarios', (c) => c.json({ scenarios: mockScenarios }));

app.post('/api/sessions', async (c) => {
  const body = await c.req.json<{ scenarioId?: string; message?: string }>().catch(() => null);
  const { scenarioId, version } = scenario.metadata;
  if (body?.scenarioId !== scenarioId) return c.json({ error: 'Unknown scenario' }, 400);

    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const recent = await db.from('sessions')
    .select('id', { count: 'exact', head: true })
    .gte('created_at', since);
  if (recent.error) return c.json({ error: 'Could not start session' }, 500);
  if ((recent.count ?? 0) >= DAILY_SESSION_CAP) {
    return c.json({ error: 'Daily practice limit reached. Try again tomorrow.' }, 429);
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
    return c.json({ error: 'Could not start session' }, 500);
  }

  const opening = await db.from('messages').insert({
    session_id: session.data.id,
    sequence_number: 1,
    sender: 'patient',
    content: scenario.openingMessage,
  }).select().single();
  if (opening.error) {
    console.error(opening.error);
    return c.json({ error: 'Could not start session' }, 500);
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
  if (!token) return c.json({ error: 'Session not found' }, 404);

  const session = await db.from('sessions').select('status')
    .eq('id', id).eq('guest_token_hash', hash(token)).maybeSingle();
  if (session.error || !session.data) return c.json({ error: 'Session not found' }, 404);
  if (session.data.status !== 'in_progress') return c.json({ error: 'Session is closed' }, 409);

  const body = await c.req.json<{ scenarioId?: string; message?: string }>().catch(() => null);
  const content = typeof body?.message === 'string' ? body.message.trim() : '';
  if (!content || content.length > 500) return c.json({ error: 'Message must be 1 to 500 characters' }, 400);

  const last = await db.from('messages').select('sequence_number')
    .eq('session_id', id).order('sequence_number', { ascending: false }).limit(1).single();
  if (last.error) return c.json({ error: 'Could not send message' }, 500);
  const n = Number(last.data.sequence_number);
  if ((n - 1) / 2 >= MAX_TURNS) return c.json({ error: 'Message limit reached' }, 429);

  const reply = "I'm not sure, I don't remember."; // Bedrock goes here later
  const saved = await db.from('messages').insert([
    { session_id: id, sequence_number: n + 1, sender: 'learner', content },
    { session_id: id, sequence_number: n + 2, sender: 'patient', content: reply },
  ]).select().order('sequence_number');
  if (saved.error) {
    console.error(saved.error);
    return c.json({ error: 'Could not send message' }, 500);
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
  if (!token) return c.json({ error: 'Session not found' }, 404);

  const body = await c.req.json<{ decision?: string; reasoning?: string }>().catch(() => null);
  const decision = body?.decision ?? '';
  const reasoning = typeof body?.reasoning === 'string' ? body.reasoning.trim() : '';
  if (!DECISIONS.includes(decision) || !reasoning || reasoning.length > 2000) {
    return c.json({ error: 'Invalid recommendation' }, 400);
  }

  const now = new Date().toISOString();
  const { data, error } = await db.from('sessions')
    .update({ care_decision: decision, care_reasoning: reasoning, status: 'submitted', submitted_at: now, updated_at: now })
    .eq('id', id).eq('guest_token_hash', hash(token)).eq('status', 'in_progress')
    .select('id').maybeSingle();
  if (error) {
    console.error(error);
    return c.json({ error: 'Could not submit' }, 500);
  }
  if (!data) return c.json({ error: 'Session not found or already submitted' }, 409);

  return c.json({ submissionId: id, sessionId: id, status: 'submitted' }, 201);
});

serve({ fetch: app.fetch, port: Number(process.env.PORT) || 3000 });
