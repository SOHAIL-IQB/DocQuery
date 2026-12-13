# Contributing

Thanks for your interest in DocQuery. Bug reports, ideas and pull requests are welcome.

## Getting set up

```bash
npm run setup                       # installs root, backend and frontend dependencies
cp backend/.env.example backend/.env
npm run dev                         # API on :5001, web app on :5173
```

No MongoDB install is needed for development: with `MONGO_URI` empty, a local database starts
automatically (data in `backend/.data`). Without a `GROQ_API_KEY`, answers quote the best passages
instead of writing a summary.

## Making a change

1. Branch from `main` (`main` is protected; changes land through pull requests).
2. Keep the change focused, and add or update tests in `backend/tests` for API behaviour.
3. Run `npm run check` (lint, backend tests and production build) before opening the PR.
4. Describe what changed and how you checked it in the PR template.

## Code style

- Two-space indentation and LF line endings (see `.editorconfig`).
- The frontend lints with ESLint and must pass with zero warnings.
- API responses and errors follow the existing controller patterns in `backend/controllers`.
