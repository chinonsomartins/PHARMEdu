# Clinical review request: headache-001 v0.1.0

**Status: all content is an unreviewed structural placeholder.** Please review as a pharmacist or clinical educator. This is an educational simulation, not a clinical decision-support tool.

## Files to review

- `scenarios/headache/scenario.json` (patient facts, reveal conditions)
- `scenarios/headache/rubric.json` (actions, weights, critical safety triggers, consequence text)

## Questions

1. Is this a realistic red-flag presentation that warrants urgent referral from a community pharmacy? Which national guideline should anchor it?
2. Are the patient facts internally consistent and plausible?
3. Is the red-flag question set (sudden severe onset, neck stiffness/fever, neurological symptoms, head injury) appropriate? Anything missing or unnecessary?
4. Are the domain weights (20/25/20/20/15) and per-action points defensible?
5. Are critical items CS-01, CS-02 and CS-03 correct, and are their triggers correct? Should any other omission be critical?
6. Care decision: is `urgent_referral` the only fully correct option? Should any other option earn partial credit?
7. Are the three consequence texts accurate and appropriately worded for learners?
8. Which acceptable learner phrasings should count for each action?

## Open issues for the reviewer

- **OI-01:** the patient currently has no facts for smoking, alcohol, pregnancy status or other routine screening topics. The patient must answer "I don't know" to these, which is unnatural. Which neutral facts should be added?
- **OI-02:** should regular-medicine facts include anything safety-relevant to this presentation?

## What we need back

A dated entry for `docs/CLINICAL_REVIEW_LOG.md`: reviewer role, scope reviewed, outcome (approved / approved with changes / rejected) and the required changes. Please do not edit the JSON directly; send comments and we will update the files.
