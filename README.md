# DocQuery

**Answers you can check.** Upload PDFs, Word files, web pages or notes, then ask questions. Each claim in the answer is marked with a numbered citation that opens the exact passage (and page) it came from, with the supporting sentence underlined.

[Live app](https://docqueryai.vercel.app) · try the demo workspace, no sign-up needed

![DocQuery answering a question with a cited source passage](docs/screenshot.png)

## What it does

- **Cited answers, streamed.** Answers stream word by word over Server-Sent Events. Each `[n]` mark links to its source slip in the margin, which opens at the sentence that supports the claim.
- **Hybrid search.** BM25 keyword scoring and MiniLM vector similarity are merged with Reciprocal Rank Fusion, so exact figures and names are found as reliably as paraphrases.
- **Follow-ups that work.** "What about Q4?" is rewritten into a standalone query before searching.
- **Live pipeline.** The stage line shows rewriting → searching → writing as it happens; document indexing progress is pushed live.
- **Fast repeats.** Semantic answer cache (cosine ≥ 0.97 within the same scope and library version), query-embedding cache and an in-memory per-user corpus. Local measurements: search 2–9 ms, first word about 0.9 s, cached repeat about 1 ms.
- **Many sources.** PDF (page-aware), DOCX, TXT, Markdown, a web page by URL (SSRF-protected fetch) or a pasted note.
- **Passage search.** `⌘K` searches every passage instantly, without calling the model.
- **Share and export.** Read-only public links that can be revoked at once; Markdown export that quotes the evidence for each cited source.
- **Insights.** Activity, latency, cache hit rate, feedback and most-cited documents.
- **Demo workspace.** One click creates a workspace with two fictional sample documents; it is deleted after 24 hours.

## Stack

| Layer | Tech |
| --- | --- |
| Frontend | React 19, TypeScript, Vite 7, Tailwind CSS v4, TanStack Query, React Router, Radix UI, cmdk |
| Backend | Node.js ≥ 22.18 running TypeScript natively (no build step), Express 5, Mongoose 9, zod, pino |
| AI | `Xenova/all-MiniLM-L6-v2` embeddings on the server (Transformers.js); Groq `openai/gpt-oss-120b` for answers and `gpt-oss-20b` for rewriting, with automatic fallback |
| Tests | `node:test` with in-memory MongoDB (backend), Vitest + Testing Library (frontend), GitHub Actions |

## Run it locally

Requires **Node.js 22.18 or newer**. No MongoDB install is needed: in development a local database starts automatically (data in `backend/.data`).

```bash
git clone https://github.com/SOHAIL-IQB/DocQuery.git
cd DocQuery
npm run setup
cp backend/.env.example backend/.env
npm run dev
```

The API runs on `:5001` and the web app on `http://localhost:5173`. Add a free `GROQ_API_KEY` to `backend/.env` for written answers; without one, answers quote the best passages.

| Script | What it does |
| --- | --- |
| `npm run dev` | API and web app with reload |
| `npm test` | Backend and frontend test suites |
| `npm run check` | Lint, type-check, tests and production build (what CI runs) |

### Environment (`backend/.env`)

| Variable | Needed | Notes |
| --- | --- | --- |
| `MONGO_URI` | production | Leave empty in development for the built-in local database |
| `JWT_SECRET` | production | Any long random string |
| `GROQ_API_KEY` | for written answers | [console.groq.com/keys](https://console.groq.com/keys) |
| `GROQ_MODEL`, `GROQ_FAST_MODEL` | no | Model overrides |
| `CLIENT_URLS` | no | Extra comma-separated CORS origins |
| `LOG_LEVEL` | no | `trace` … `silent` |

The frontend reads `VITE_API_BASE_URL` at build time. In development it defaults to `/api`, which Vite proxies to the API.

## How an answer is made

1. **Rewrite.** A follow-up question is turned into a standalone query by the fast model.
2. **Retrieve.** The question is embedded (cached), scored against the user's in-memory corpus by cosine and BM25, fused with RRF, and capped per document for diversity.
3. **Check the cache.** A semantically identical earlier question in the same scope returns its stored answer immediately.
4. **Write.** The top passages go to the model with numbered labels; the answer streams back and invalid citation numbers are dropped.
5. **Save.** The message stores its sources, timings and suggested follow-ups.

## Project layout

```
backend/src
  ai/          embeddings, LLM client with fallback
  rag/         extract, chunker, bm25, corpus, retrieve, prompt, answer cache, evidence, answer
  modules/     auth, account, documents, events, chats, messages, search, shared, demo
  lib/ middleware/ models/ config/
frontend/src
  app/         router, providers
  features/    landing, auth, chat, library, insights, settings, shared, shell
  components/  ui primitives (button, dialog, field, proof marks)
  lib/ hooks/ styles/
```

API responses use one shape: `{ data }` on success and `{ error: { code, message, details? } }` on failure.

## Limits

Per account: 20 documents, 10 MB per file, 50 MB in total, 400 passages per document, 4,000 characters per question.

## License

MIT
