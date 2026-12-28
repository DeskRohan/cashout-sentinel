# CashOut Sentinel — Start Here
1. Extract this ZIP; open the `cashout-sentinel/` folder in Antigravity.
2. Read `FILE-STRUCTURE.md` and `baseline-documents/00-BASELINE-INDEX.md`.
3. Firebase setup checklist (prompt pack PDF): create project, enable Email/Password, Firestore production mode, register web app.
4. Your Firebase web config is already added in `.env` (project: cashout-sentinel) and `.firebaserc`. `.env` is git-ignored — never commit it or any service-account key. Set `VITE_USE_EMULATORS=false` when you want the real Firebase project instead of emulators.
5. Paste Prompt 0, then one prompt at a time with its testing checklist. Any item fails: stop, send Muse the failure report, get fix prompt, re-run same checklist.
Baseline documents are master copies — do not edit them during the build. Working docs live in `docs/`.
