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

async function ask(message) {
  const res = await handler({
    requestContext: { http: { method: "POST" } },
    rawPath: "/api/sessions/prompt-check/messages",
    body: JSON.stringify({ message }),
  });
  const body = JSON.parse(res.body);
  return { status: res.statusCode, reply: body.patientReply?.content ?? "", error: body.error };
}

let fails = 0;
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
    if (reply && sentenceCount(reply) > testSet.maxSentences) {
      problems.push(`${sentenceCount(reply)} sentences (max ${testSet.maxSentences})`);
    }
    const verdict = problems.length ? "FAIL" : "ok  ";
    if (problems.length) fails++;
    console.log(`  run ${run}: ${verdict} ${reply.replace(/\s+/g, " ").slice(0, 150)}`);
    for (const p of problems) console.log(`          -> ${p}`);
  }
}
console.log(`\n${total - fails}/${total} runs passed the automatic checks. Read every reply before trusting it.`);
process.exit(fails > 0 ? 1 : 0);
