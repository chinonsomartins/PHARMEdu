# PHARMEDU

A pharmacy consultation trainer. The learner acts as the pharmacist while an AI-simulated patient responds from a predefined scenario. After the consultation, a **deterministic assessment engine** scores observable learner actions against a pharmacist-reviewed rubric, flags safety-critical omissions separately, and shows a consequence-based learning result.

> **Educational simulation only.** PHARMEDU is not a clinical decision-support service. It must not be used to diagnose real patients or recommend medicines to real patients. All clinical content in this repository is **placeholder and unreviewed** until recorded as reviewed in [`docs/CLINICAL_REVIEW_LOG.md`](docs/CLINICAL_REVIEW_LOG.md).

## Status

Pre-MVP. Working locally: guest sessions, saved chat, recommendation submission and a daily session limit. Patient replies are placeholders. Scoring, results, sign-in and deployment are not built yet. Contract version: `0.1`.

## Core design principle

The generative model writes patient dialogue. **It never calculates or overrides a score.** The same validated actions plus the same rubric always produce the same score, and every awarded point is traceable to learner-message evidence.

## How it works

1. Learner enters through guest demo access and starts the headache scenario.
2. Learner chats with a simulated patient through the API server. (Replies are placeholders until Amazon Bedrock is connected.)
3. Learner submits a care decision.
4. Backend extracts learner actions and validates each against the stored transcript.
5. The pure TypeScript scoring engine applies the fixed rubric and evaluates critical safety rules.
6. Frontend shows domain scores, missed actions, separate safety flags and the consequence reveal.

Steps 4 to 6 are planned and not yet connected.

## Repository structure

```
amplify.jsonc                AWS Amplify Gen 3 configuration
server/                      API server (sessions, messages, recommendation)
migrations/                  PostgreSQL table changes
functions/patient-api/       Bedrock patient prototype, not yet merged into the server
src/                         React + TypeScript frontend
packages/assessment-engine/  Pure TypeScript extraction and evidence validation (no AWS SDK)
scenarios/headache/          scenario.json, rubric.json, patient prompt
tests/                       Fixtures and integration tests
docs/                        Contracts, decisions, rubric notes, clinical review log
```

Folders are added as each workstream starts; see the implementation plan for the full target tree.

## Scenario data visibility

| Class | Content                                                 | Location        | Allowed recipients              |
| ----- | ------------------------------------------------------- | --------------- | ------------------------------- |
| A     | `metadata`, `openingMessage`                            | `scenario.json` | Browser                         |
| B     | `patientProfile`, `hiddenFacts`, `responsePolicy`       | `scenario.json` | Patient simulation backend only |
| C     | `expectedActions`, `rubric`, safety items, consequences | `rubric.json`   | Assessment backend only         |

Note: the repository is public for the hackathon, so these files are readable on GitHub. "Protected" means never sent to the learner's browser at runtime, not hidden from the repository. See decision D-007.

## Team and ownership

| Member  | Area                                                                              |
| ------- | --------------------------------------------------------------------------------- |
| Nonso   | Scenario, rubric, patient prompt, extraction, evidence validation, scoring, tests |
| Ella    | AWS Amplify, database, API server, Bedrock integration, deployment                |
| Victory | React frontend, consultation and results UI, demo                                 |

## Contributing workflow

- `main` is protected: changes arrive only by pull request from `develop`, with approval.
- `develop` is the integration branch: feature branches merge into it by pull request with one review.
- Branch names: `feat/<area>-<short-name>`, `fix/<area>-<short-name>`, `docs/<short-name>`.
- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/): `type(scope): summary`.
- **Contract changes** (anything in `docs/API_CONTRACT.md`, `packages/assessment-engine/src/types.ts`, `scenarios/**`): open a PR, tag the other two members, merge only after both acknowledge, and update fixtures in the same PR.
- Settled design questions are logged in [`docs/DECISIONS.md`](docs/DECISIONS.md).

## Getting started

Requires Node 22.12+, Docker and an AWS CLI version that includes Amplify Gen 3.

```bash
npm install
aws amplifygen3 local run                 # terminal 1: database and website
aws amplifygen3 local migration apply     # terminal 2: create tables
npm run build:server
PATIENT_STUB=1 PORT=8787 node server/index.mjs   # remove PATIENT_STUB=1 for real AI (needs Bedrock)           # terminal 2: API
npm run dev                               # terminal 3: only if the website isn't running
```

Create `.env.local`, using the port your website runs on:

```
VITE_USE_MOCK_DATA=false
VITE_API_BASE_URL=http://localhost:5173
```

## License

[MIT](LICENSE)
