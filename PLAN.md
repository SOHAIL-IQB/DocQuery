# DocQuery v2 — Redesign Plan

> **Resume here.** If work stops (usage limit, new session), read this file first, then
> `git log --oneline redesign/v2` to see the last finished step. Continue with the first
> unchecked box. Tick boxes and add a line to the Progress log after every step, then
> commit + push (`git push origin redesign/v2`).

## Goal
Complete redesign of DocQuery into a production-grade, fast, bug-free RAG SaaS that stands
out to interviewers: clean short code, TypeScript everywhere, standout features, cached and
measured, fully tested in the browser.

## Ground rules (do not break)
- Work only on branch **`redesign/v2`**. `main` is protected; finish with a PR. Never force-push main.
- **No Claude / AI / co-author attribution** in commits, PRs, comments (see global CLAUDE.md).
- Keep folder names **`backend/`** and **`frontend/`** — Render (backend) and Vercel (frontend) deploy from them.
- **Database stays backward compatible**: same db `docuquery`, same collections
  (`users`, `documents`, `documentchunks`, `chats`, `messages`), same field names. Only add optional fields.
  Old chunks have `embedding: number[]`; new ones store packed Float32 `vec: Buffer`. Both must load.
- Embeddings: `Xenova/all-MiniLM-L6-v2`, `dtype: 'q8'`, 384-d, normalized (same as v1 — stored vectors stay valid).
- No new required env vars. Existing: `MONGO_URI`, `JWT_SECRET`, `GROQ_API_KEY`, optional `GROQ_MODEL`, `CLIENT_URLS`.
  New optional: `GROQ_FAST_MODEL`, `LOG_LEVEL`.
- JWT payload stays `{ id }` so existing logins keep working.

## Architecture decisions
| Area | Decision | Why |
|---|---|---|
| Language | TypeScript, ESM. Backend runs `.ts` **natively** on Node ≥22.18 (type stripping, no build step); `tsc --noEmit` for checks | No build step on Render; erasable syntax only (no enums / parameter properties / namespaces) |
| Validation | zod at boundaries (`lib/validate.ts` → `parse()`, `parseId()`) | Typed input, consistent 400s |
| Errors | `AppError(status, code, message)` → `{ error: { code, message, details? } }` | One error shape everywhere |
| Success shape | `{ data }` (+ `nextCursor` on paginated lists) | Consistent |
| Logging | pino (pretty in dev, silent in tests) + request id | Production observability |
| Retrieval | **Hybrid**: exact cosine (in-memory Float32) + **BM25** keyword → **Reciprocal Rank Fusion** → per-document diversity cap | Exact numbers/names found by keyword, meaning found by vectors |
| Corpus cache | Per-user in-memory corpus (vectors + BM25 index), LRU by chunk count, versioned; invalidated on doc change | Library is bounded (20 docs × 400 chunks) → search in ms, no DB trip per question |
| Caches | Query-embedding LRU; **semantic answer cache** (cos ≥ 0.97, same scope + corpus version); auth user lookup LRU (30 s) | Repeat questions answer instantly |
| Conversation | Follow-up questions are **rewritten into standalone queries** (fast model) before search | Better retrieval for "what about the second one?" |
| LLM | Groq via OpenAI SDK; main `openai/gpt-oss-120b`, fast `openai/gpt-oss-20b`; automatic fallback chain | Speed + resilience |
| Citations | Page-aware passages for PDFs → citations show "page 4" | Verifiable answers |
| Realtime | SSE for answers (`POST /api/messages`) and document progress (`GET /api/events`) | No polling |
| Atlas $vectorSearch | Dropped (in-memory exact search is faster at this scale); documented in README | Less code, lower latency |
| Reranker | No cross-encoder (CPU-heavy on Render free tier); RRF + diversity instead | No lag |
| Dev DB | mongodb-memory-server when `MONGO_URI` empty (data in `backend/.data`) | Zero-setup dev |
| Dev server | `node --watch` (nodemon removed) | Fewer deps |

## API contract (all under `/api`, JSON `{ data }` / `{ error }`)
- `GET  /health` → `{ status, db, embedder, llm, uptime }`
- **Auth**: `POST /auth/register`, `POST /auth/login`, `POST /auth/demo` (instant demo workspace), `POST /auth/logout`
- **Account**: `GET /account`, `PATCH /account` (name, avatar), `POST /account/password`, `DELETE /account`
- **Insights**: `GET /insights` → totals, storage, 14-day activity, avg first-token/total latency, cache hit rate, feedback, top cited docs
- **Documents**: `GET /documents`, `POST /documents` (multipart `file`), `POST /documents/url` `{ url }`,
  `POST /documents/note` `{ title, content }`, `GET /documents/:id`, `PATCH /documents/:id` `{ fileName }`,
  `DELETE /documents/:id`, `POST /documents/:id/retry`
- **Events**: `GET /events` (SSE: `document`, `document.deleted`)
- **Chats**: `GET /chats?limit&cursor`, `POST /chats`, `GET /chats/:id` (chat + messages), `PATCH /chats/:id` `{ title?, isPinned? }`,
  `DELETE /chats/:id`, `GET /chats/:id/export` (Markdown), `POST /chats/:id/share`, `DELETE /chats/:id/share`
- **Messages**: `POST /messages` `{ chatId?, question, documentIds? }` → SSE events:
  `chat`, `status` (rewriting | searching | generating), `sources`, `token`, `followups`, `done` (saved message + metrics), `error`.
  `PATCH /messages/:id` `{ feedback: -1|0|1 }`
- **Search**: `GET /search?q=&documentIds=` → instant passage search (no LLM)
- **Shared**: `GET /shared/:shareId` (public, read-only chat)
- Chat list cursor = `<updatedAt ISO>_<id>` (opaque to the client; pass back `nextCursor`). Upload field name is `file`.
- Malformed ObjectIds → 404 before any query.

## Backend layout (`backend/`)
```
src/
  server.ts  app.ts
  config/   env.ts (zod env)  limits.ts
  lib/      logger db errors validate cache events sse safe-fetch (SSRF-safe URL fetch)
  middleware/ auth rate-limit upload error-handler request-log
  models/   user document chunk chat message
  ai/       embeddings (MiniLM + query LRU)  llm (Groq + fallback)
  rag/      extract chunker bm25 corpus retrieve prompt citations answer-cache enrich answer
  modules/  auth account documents (routes, service, ingest, url-import) chats messages search shared events demo
  types/    express.d.ts
tests/      setup.ts helpers.ts + *.test.ts (node:test, in-memory Mongo, no network)
```

## Standout features
1. Hybrid search (BM25 + vectors + RRF) with page-level citations
2. Semantic answer cache + query-embedding cache + in-memory corpus → instant repeats, ms retrieval
3. Conversational query rewriting for follow-ups
4. Live pipeline: SSE answer stages (rewriting → searching → generating), live document progress
5. Follow-up question suggestions after every answer
6. Import from **URL** (SSRF-protected) and **paste a note**, besides PDF/DOCX/TXT/MD
7. **One-click demo workspace** (sample docs preloaded, auto-expires in 24 h) — interviewers try it instantly
8. Share a chat via public read-only link; export chat as Markdown
9. Answer feedback (👍/👎) + **Insights dashboard** (activity, latency, cache hit rate, top sources)
10. Instant passage search in the command palette (⌘K)
11. Pinned chats, cursor-paginated chat list

## Frontend plan (`frontend/`)
- React 19 + Vite 7 + **TypeScript**, Tailwind v4, Radix (shadcn-style), motion, TanStack Query (client cache, optimistic updates), react-router 7, sonner, cmdk, react-markdown.
- Skills to use: `impeccable` (design direction, critique, polish, animate), `frontend-ui-engineering`, `21st` MCP (component references), `shadcn` MCP, `accessibility-engineering`, `performance-optimization`, `playwright-cli` / in-app browser for testing.
- Layout: `src/app` (router, providers), `src/components/ui`, `src/features/{landing,auth,chat,library,insights,settings,shared}`, `src/lib` (api client, sse, utils), `src/hooks`.
- Pages: Landing, Sign in/up (+ "Try the demo"), App shell (sidebar, ⌘K), Chat (stream, stages, citations side panel, follow-ups, feedback, share/export), Library (upload/URL/note, live progress, document detail), Insights (charts), Settings, Shared chat (public), 404.
- Quality bar: route code-splitting, no layout shift, 60fps motion with reduced-motion support, keyboard + screen reader friendly, dark/light, mobile.

## Steps
- [x] 1. Audit current code, create branch `redesign/v2`
- [x] 2. Backend foundation (TS config, env, logger, errors, validate, cache, events, sse, db, safe-fetch, models, ai/*)
- [x] 3. RAG engine (extract, chunker, bm25, corpus, retrieve, prompt/citations, answer-cache, enrich, answer)
- [x] 4. Middleware + modules: auth, account, documents (+ingest, url, note), events, chats, messages, search, shared, demo; app.ts/server.ts; delete old JS
- [x] 5. Backend tests (unit + integration), typecheck, `npm audit`, speed check
- [x] 6. Frontend: design direction (impeccable) + TS foundation (tokens, api client, query client, router)
- [x] 7. Frontend: landing, auth, app shell
- [x] 8. Frontend: chat, library, insights, settings, shared page
- [x] 9. Browser testing: every flow, no console errors, no lag, accessibility, performance
- [x] 10. Repo cleanup (root scripts, remove old files/frontend README), README rewrite, GitHub Actions CI
- [ ] 11. (Review + DESIGN.md done; PR #11 open — NEXT: CI green, Vercel preview check, ask the user before merging) Final verification (tests, build, audit), push, open PR (no attribution), check Vercel preview

## Progress log
- 2026-12-12 — Step 1 done. Backend deps installed (TS 7, zod 4, pino, lru-cache, linkedom, readability, mongodb-memory-server 12 — 0 vulns). Written: config/, lib/, models/, ai/, rag/{extract,chunker,bm25,corpus}.
- 2026-12-12 — Steps 2–3 done and type-checked: hybrid retrieval, semantic answer cache, query rewriting, follow-ups, insights, answer pipeline (`rag/answer.ts`).
- 2026-12-12 — Steps 4–5 done. All modules, app/server, demo workspace (2 sample docs, vectors cached per process). Old JS backend deleted. 37/37 tests (`npm test`, ~5 s), 0 vulns. Live check: retrieval 2–9 ms, first token ~0.9 s, cached repeat 1 ms. NOTE: old frontend is incompatible with the new API until steps 6–8 are done — do not merge before then.
- 2026-12-12 — Steps 6–8 done. Direction: galley proof with proofreader's marks (`.impeccable/surfaces/frontend-src.md`, PRODUCT.md). React 19 + TS + Tailwind v4 app: landing (live replay of real answers with pen leader lines, working demo ask), auth, shell + ⌘K, chat, library, insights, settings, shared. 16 frontend tests (vitest).
- 2026-12-12 — Step 9 partly done (browser). Fixed: landing handoff question dropped under StrictMode (deferred ask); stale aborted stream wiping a new answer; margin listing all 6 retrieved passages (now cited only, rest folded); slips/⌘K previews open at the supporting sentence and underline it (`features/chat/evidence.ts`); library column widths; sidebar title overflow; pluralisation; session lost on any server error (now retries with backoff, keeps token; 401 still signs out). Perf: removed unused `motion`, landing no longer loads markdown, tooltip/toaster off the boot path. STILL TO DO in step 9: dark mode + 320/768/1024 checks, keyboard/a11y pass, shared page + share/export/delete flows, auth page errors, impeccable detect, 21st check, finish reviewer, DESIGN.md.

- 2026-12-12 — Steps 9–10 done. Verified share → revoke (404 at once; cache header now `private, no-cache`), export (cited sources with the supporting sentence), delete, sign-out, auth errors (client-side required checks, focus to first invalid field, password min 8 on both sign-up and change). Dark mode and 375/768/1024/1440 checked. a11y: one type scale for small text (no text <12px), tailwind-merge taught the scale (it was stripping text colour), skip link, labelled account menu; scripted contrast/name/label/heading audit clean on all app pages in both themes; `impeccable detect` clean on source and rendered pages; 21st check clean. Model output now normalised (U+202F/U+2011 rendered "60days"). CI workflow, root `npm run check`, README rewritten. Tests: backend 41, frontend 22. Review captures: `node <scratchpad>/capture.mjs` pattern (Playwright from /opt/homebrew/lib/node_modules/@playwright/cli). NEXT: apply finish-review fixes, write DESIGN.md (impeccable-documenter), open PR, check Vercel preview, ask before merge.
- 2026-12-12 — Finish review (impeccable-finish-reviewer, 2 rounds) applied: landing opens on a finished proof in the first viewport (xl: headline + ask in the left margin, proof sheet in the main column with crop marks and a slug line), library full-width names + progress on phones, three inks only (no green; avatar plates red/blue/black), auth 375px overflow, ask field container query. Declined: crop marks on every app source slip (they would overlap stacked slips). DESIGN.md + .impeccable/design.json written from the shipped CSS. PR #11 (opened by the owner) is the v2 PR.
