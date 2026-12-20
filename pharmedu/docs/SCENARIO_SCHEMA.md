# Scenario schema (v0.1)

Types: `packages/assessment-engine/src/types.ts` (`Scenario`, `Rubric`). Data: `scenarios/<name>/`.

## Files and visibility

| File | Content | Class | Recipient |
|---|---|---|---|
| `scenario.json` > `metadata`, `openingMessage` | Display data | A | Browser |
| `scenario.json` > `patientProfile`, `hiddenFacts`, `responsePolicy` | Patient portrayal | B | Patient-prompt Lambda only |
| `rubric.json` | Actions, criteria, safety items, consequences | C | Assessment Lambda only |
| `patient-system-prompt.md` | Prompt template | B | Patient-prompt Lambda only |

Class C content must never be placed in the patient prompt. The repo is public, so this separation is a runtime rule, not secrecy (decision D-007).

## Hidden facts

Each entry: `factId`, `topic`, `truth`, `revealWhen`, `allowedVariants`.

- `truth` is the only source of clinical content the patient may use.
- `revealWhen` is a natural-language condition the model reads. Write it as the learner's intent ("asks about allergies"), not as keywords.
- `allowedVariants` guide wording only. Meaning, numbers and details must not change.
- `factId` is for tests and tracing. It is **not** sent to the model.

## Rendering the patient prompt

The Lambda reads `patient-system-prompt.md` and substitutes:

| Placeholder | Source |
|---|---|
| `{{PATIENT_PROFILE}}` | `patientProfile` as short prose (age, sex, background, presenting complaint) |
| `{{OPENING_MESSAGE}}` | `openingMessage` |
| `{{TONE}}` | `responsePolicy.tone` |
| `{{UNKNOWN_FALLBACK}}` | `responsePolicy.unknownFallback` |
| `{{HIDDEN_FACTS}}` | One bullet per fact: `topic`, `truth`, "Reveal only when: `revealWhen`", "Example wording: `allowedVariants`". No `factId`. |

`responsePolicy.boundaries` is mirrored in the template's Boundaries section. If you change one, change the other in the same PR.

The learner's text goes in the **user** turn only, never into the system prompt.

## Adding or changing a fact

1. Edit `scenario.json`. Keep `factId` stable.
2. If it is assessable, add or update the action in `rubric.json` and the matching criterion.
3. Add or update a case in `tests/prompt/prompt-test-set.json`.
4. Bump `version` / `rubricVersion` and note it in `docs/DECISIONS.md` if it changes a contract.
5. Add a row to `docs/CLINICAL_REVIEW_LOG.md` once reviewed.

## Versioning

Scenario, rubric, prompt and extractor versions are stored with each result so that a score can be reproduced.
