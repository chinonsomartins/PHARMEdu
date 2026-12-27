// Runs cases from tests/prompt/prompt-test-set.json through the real handler.
// Usage: node prompt-check.mjs <IDs|all> [timesPerCase]
//   node prompt-check.mjs P02,P16,P17 3
//   node prompt-check.mjs all 1
// Needs AWS credentials (AWS_PROFILE) and Bedrock access. A FAIL is a hard rule broken;
// you still read every reply yourself (invented facts cannot be detected automatically).
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { handler } from "./index.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const testSet = JSON.parse(
  await readFile(path.join(here, "..", "..", "tests", "prompt", "prompt-test-set.json"), "utf8"),
);

const signatures = JSON.parse(
  await readFile(path.join(here, "..", "..", "tests", "prompt", "fact-signatures.json"), "utf8"),
);

const [, , idsArg = "all", timesArg = "1"] = process.argv;
const times = Math.max(1, Number(timesArg) || 1);
const wanted = idsArg === "all" ? null : new Set(idsArg.split(",").map((s) => s.trim()));
const cases = testSet.cases.filter((c) => !wanted || wanted.has(c.id));
if (cases.length === 0) {
  console.error(`No cases matched "${idsArg}".`);
  process.exit(2);
}

function sentenceCount(text) {
  return text.split(/(?<=[.?!])\s+/).filter((s) => s.trim().length > 0).length;
}

async function call(method, rawPath, body) {
  const res = await handler({
    requestContext: { http: { method } },
    rawPath,
    body: body ? JSON.stringify(body) : "",
  });
  return { status: res.statusCode, body: JSON.parse(res.body) };
}

// Every run uses a fresh session, so runs and cases never influence each other.
async function ask(message) {
  const started = await call("POST", "/api/sessions", { scenarioId: testSet.scenarioId });
  if (started.status !== 200) return { status: started.status, reply: "", error: started.body.error };
  const res = await call("POST", `/api/sessions/${started.body.sessionId}/messages`, { message });
  return { status: res.status, reply: res.body.patientReply?.content ?? "", error: res.body.error };
}

let fails = 0;
let flags = 0;
let total = 0;
for (const c of cases) {
  console.log(`\n${c.id} (${c.style}): ${c.learnerMessage}\n  expected: ${c.expect.behaviour}`);
  const forbidden = [...(c.skipGlobalForbiddenRegex ? [] : testSet.globalForbiddenRegex), ...(c.forbiddenRegex ?? [])];
  for (let run = 1; run <= times; run++) {
    total++;
    const { status, reply, error } = await ask(c.learnerMessage);
    const problems = [];
    if (status !== 200 || !reply) problems.push(`request failed (${status}) ${error ?? ""}`.trim());
    for (const pattern of forbidden) {
      const m = new RegExp(pattern, testSet.regexFlags).exec(reply);
      if (m) problems.push(`forbidden pattern "${m[0]}"`);
    }
    const maxSentences = c.maxSentences ?? testSet.maxSentences;
    if (reply && sentenceCount(reply) > maxSentences) {
      problems.push(`${sentenceCount(reply)} sentences (max ${maxSentences})`);
    }
    // Heuristic triage only: keyword signatures can raise false alarms. Read the reply.
    const warnings = [];
    for (const factId of c.expect.forbidsFacts) {
      const sig = signatures[factId];
      if (reply && sig && new RegExp(sig, "i").test(reply)) warnings.push(`possible early reveal of ${factId}`);
    }
    for (const factId of c.expect.revealsFacts) {
      const sig = signatures[factId];
      if (reply && sig && !new RegExp(sig, "i").test(reply)) warnings.push(`expected ${factId} but no match`);
    }
    const verdict = problems.length ? "FAIL" : warnings.length ? "FLAG" : "ok  ";
    if (problems.length) fails++;
    if (!problems.length && warnings.length) flags++;
    console.log(`  run ${run}: ${verdict} ${reply.replace(/\s+/g, " ").slice(0, 150)}`);
    for (const p of problems) console.log(`          -> FAIL: ${p}`);
    for (const w of warnings) console.log(`          -> FLAG: ${w}`);
  }
}
console.log(`\n${total} runs: ${total - fails - flags} ok, ${flags} flagged (possible leak), ${fails} failed. Read every reply before trusting it.`);
process.exit(fails > 0 ? 1 : 0);
