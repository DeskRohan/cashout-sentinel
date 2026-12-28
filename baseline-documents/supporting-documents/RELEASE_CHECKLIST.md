# Release Checklist (Prompt 20 completes/verifies this)
- [ ] Full test suite green (Vitest, pytest, Playwright on emulators)
- [ ] Grep: no seed/mock/dummy/TODO, no hardcoded passwords
- [ ] Firestore Rules reviewed line by line; unauthenticated and wrong-role access denied
- [ ] Empty-database first run shows onboarding/empty states, zero fake numbers
- [ ] Import -> score -> heatmap -> alert -> resolve verified with own dataset
- [ ] Exports match on-screen counts; accounts masked everywhere
- [ ] Production URL verified; .env and service-account key not in git
