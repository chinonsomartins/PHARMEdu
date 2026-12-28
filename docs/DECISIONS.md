# Decision log

Append-only. One entry per decision. Status: Proposed, Accepted, Superseded.

| ID | Date | Decision | Status |
|---|---|---|---|
| D-001 | 2026-12-20 | `scoreAssessment` takes `careDecision` as a third argument; care decision is scored by direct rule lookup, not extraction. | Proposed |
| D-002 | 2026-12-20 | Extraction depends on an injected `CandidateClassifier` interface. The engine stays pure; Ella supplies the Bedrock implementation. | Proposed |
| D-003 | 2026-12-20 | Persist extractor output, `extractorVersion` and `rubricVersion` per result. Reproducibility means re-scoring stored validated actions. | Proposed |
| D-004 | 2026-12-20 | `needs_review` scores 0 points, is reported separately and is never counted as `detected`. On a critical item it yields an `unconfirmed` flag. | Proposed |
| D-005 | 2026-12-20 | Critical safety flags are evaluated separately and do not deduct from the numeric score. | Proposed |
| D-006 | 2026-12-20 | The test-fixture list in the implementation plan (section 6) is authoritative over the repo tree. | Proposed |
| D-007 | 2026-12-20 | Repo is public for the hackathon, so `rubric.json` is publicly readable. Accepted for the demo; revisit before any real use. | Proposed |
| D-008 | 2026-12-20 | Branching: feature branches into `develop` (1 review); `develop` into `main` (1 approval, no direct pushes). | Proposed |
| D-009 | 2026-12-20 | License: MIT (OSI-approved). | Proposed |
| D-010 | 2026-12-20 | Critical-item trigger type is `actions_not_detected` with `mode: any \| all`, replacing the single-action trigger (needed for CS-02). | Proposed |
| D-013 | 2026-12-20 | Engine package is standalone (own package.json, no root workspace dependency) and consumed by Lambda via relative import with no build step. Root package.json is owned by Ella and Victory. | Proposed |
| D-011 | 2026-12-20 | If a learner message shows a real person with real symptoms, the patient steps out of role once with a simulation/no-medical-advice notice. | Proposed |
| D-012 | 2026-12-20 | factId is used for tests and tracing only and is not sent to the model; learner text goes only in the user turn. | Proposed |
| D-014 | 2026-12-20 | Evidence validation: each entry must cite an existing learner message containing the quote (case-sensitive, after NFC and whitespace normalisation); any invalid entry rejects the whole action; detected needs at least one entry; identical entries collapse; a repeated actionId is rejected as duplicate; one message may support several actions. | Proposed |
| D-015 | 2026-12-20 | Contract additions: Message and Sender types, and no_evidence as a validation rejection reason. | Proposed |
| D-016 | 2026-12-21 | Rule extraction: only learner asks count (question mark or question opening; statements never count); evidence is the sentence; a strong match gives detected and an ambiguous-only match gives needs_review; asking whether onset was sudden credits ask_sudden_severe_onset only; any of neck stiffness, fever or rash credits ask_neck_stiffness_fever; confidence is informational. | Proposed |
| D-017 | 2026-12-25 | The patient Lambda keeps a plain-JS twin of renderPatientPrompt and a copy of the scenario files; parity and identity tests in the engine package fail if either drifts. | Proposed |
| D-018 | 2026-12-27 | Scoring: evidence that fails validation counts as missed; only triggered safety flags carry a consequence; an unknown care decision is rejected. | Proposed |