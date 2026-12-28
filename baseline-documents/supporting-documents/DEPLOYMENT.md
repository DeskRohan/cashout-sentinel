# Deployment (Prompt 19 completes/verifies this)
Frontend: Firebase Hosting. Database/Auth: Cloud Firestore + Firebase Authentication (Spark free plan; note quotas, Blaze only if limits are hit). Scoring service: free-tier host (e.g. Render) with honest sleep/wake behaviour. Env vars per .env.example; deploy rules + indexes with the app; verify production with an empty database.
