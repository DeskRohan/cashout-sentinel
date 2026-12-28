# CashOut Sentinel — File Structure (prompt pack)
```
cashout-sentinel/
|-- README-START-HERE.md        # start order
|-- README.md / PROJECT_CONTEXT.md
|-- .env.example / .gitignore
|-- firebase.json               # Hosting + emulators
|-- firestore.rules             # deny-by-default starter; Prompt 3 = role rules
|-- firestore.indexes.json
|-- progress-tracker.csv / failure-report-template.md
|-- baseline-documents/         # ALL baseline + supporting documents (master copies)
|   |-- 00-BASELINE-INDEX.md
|   |-- 01-SIH26184-Complete-Project-Details.pdf
|   |-- 02-CashOut-Sentinel-Antigravity-Prompt-Pack.pdf
|   |-- supporting-documents/   # Appendix A-H + data model/risk/security/etc.
|   |-- csv-synthetic-appendix-f/   # 5 synthetic CSVs, testing only
|   `-- csv-templates-headers-only/ # header-only import templates
|-- docs/                       # working copies Antigravity reads/updates
|   |-- SIH26184-Complete-Project-Details.pdf
|   `-- DATA_MODEL.md RISK_ENGINE.md ML_ROADMAP.md SECURITY.md
|       DEPLOYMENT.md STAGE2_ROADMAP.md RELEASE_CHECKLIST.md
|-- frontend/
|   `-- src/
|       |-- lib/firebase.ts     # Firebase init from env
|       |-- services/schemas.ts # shared Zod CSV schemas (all Firestore calls here)
|       |-- pages/ components/ hooks/ utils/
|   `-- public/
|-- backend-scoring/            # FastAPI stateless scoring service
|   |-- requirements.txt
|   `-- app/main.py, app/risk/
|-- scripts/set-admin-claim.mjs # trusted role promotion
|-- data/templates/ data/raw/ data/processed/
|-- tests/unit/ tests/api/ tests/e2e/ tests/test-cases.md
`-- .github/workflows/
```
Stage 2 (after 2-3 months): Java Spring Boot + SQL backend replaces backend-scoring/Firestore data layer; frontend, CSV schemas, risk rules and checklists stay.
