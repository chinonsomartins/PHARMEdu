// Manual smoke test against the REAL model. Starts one session, then asks each question in order,
// so you can check the patient remembers the conversation.
//   node ask-local.mjs "When did your headache start?" "Where does it hurt?"
// Needs AWS credentials (AWS_PROFILE). Not an automated test: it is named so `npm test` does not run it.
import { handler } from "./index.mjs";

async function call(method, rawPath, body) {
  const res = await handler({
    requestContext: { http: { method } },
    rawPath,
    body: body ? JSON.stringify(body) : "",
  });
  return { status: res.statusCode, json: JSON.parse(res.body) };
}

const questions = process.argv.length > 2 ? process.argv.slice(2) : ["When did your headache start?"];

const started = await call("POST", "/api/sessions", { scenarioId: "headache-001" });
if (started.status !== 200) {
  console.error("Could not start a session:", started.status, started.json);
  process.exit(1);
}
console.log(`Patient (opening): ${started.json.openingMessage.content}`);

for (const question of questions) {
  const res = await call("POST", `/api/sessions/${started.json.sessionId}/messages`, { message: question });
  console.log(`\nYou:     ${question}`);
  if (res.status !== 200) {
    console.log(`Error ${res.status}: ${res.json.error}`);
    process.exit(1);
  }
  console.log(`Patient: ${res.json.patientReply.content}`);
}
