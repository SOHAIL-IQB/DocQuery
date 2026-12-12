# Product

<!-- impeccable:product-schema 1 -->

> Written without an interview: the owner asked for unattended work. Facts below come from the codebase and the owner's
> request; lines marked _(inferred)_ are assumptions to confirm.

## Platform

web

## Users
- **Knowledge workers and students** with a pile of long documents (policies, reports, contracts, papers, manuals) who need a specific answer they can trust and verify quickly. _(inferred from the product's function)_
- **Hiring managers and interviewers** evaluating the project as the owner's portfolio piece: they arrive cold, have a few minutes, and judge both the product and its engineering. The owner named this audience explicitly.

## Product Purpose
DocQuery lets a person add their own documents (PDF, DOCX, TXT, Markdown, a web page by URL, or a pasted note) and ask questions in plain language. Answers stream in, are written only from those documents, and cite the exact passages, with page numbers for PDFs. Success: the answer is right, fast, and verifiable in one click.

## Positioning
Not "chat with your PDF". Every claim is pinned to a passage the reader can open; retrieval is hybrid (keyword BM25 + meaning vectors, fused) so exact figures, names and IDs are found as reliably as concepts; repeated questions return instantly from a semantic cache; the pipeline is visible while it works (rewriting the question, searching, writing). A cold visitor can try it in one click with a pre-loaded demo workspace, no sign-up.

## Operating Context
- Workflow: add documents → watch them process live (progress per document) → ask → read the streamed answer → open a citation to see the passage and page → ask a follow-up (suggested follow-ups offered) → share a read-only link or export Markdown.
- Library management: rename, delete, retry; per-document AI summary, key topics and suggested questions.
- Instant passage search (no AI) from a command palette.
- Insights: 14-day activity, average first-token and total latency, cache hit rate, feedback, most-cited documents.
- Used on laptops at a desk for focused reading; also checked on phones. _(inferred)_

## Capabilities and Constraints
- Limits: 10 MB per file, 50 MB and 20 documents per account, 400 passages per document, 4,000-character questions.
- Scanned / image-only PDFs are not supported (no OCR).
- Demo workspaces expire after 24 hours; demo users cannot change a password.
- Without an AI key the app quotes the most relevant passages instead of writing an answer.
- Backend on Render free tier (cold starts possible); frontend on Vercel.
- Stack: React 19 + Vite + TypeScript + Tailwind v4 (owner's request).

## Brand Commitments
- Name: **DocQuery**. No logo asset exists yet; the old UI's look is not binding (owner asked for a complete redesign).

## Evidence on Hand
- Real, measured behaviour from the running system: retrieval 2–9 ms, first token ≈ 0.9–1.4 s, cached repeat ≈ 1 ms (local measurements, 2026-12-12).
- Two sample documents shipped with the demo: "Northwind Remote Work Policy" and "Aurora Q3 2026 Product Report" (`backend/src/modules/demo/samples/`); both are fictional and must be labelled as sample data.
- No customers, testimonials, pricing or usage numbers exist. Do not invent any.

## Product Principles
1. **Verifiable over impressive**: every answer shows where it came from.
2. **Show the machine working**: stages, timings and sources are visible, not hidden behind a spinner.
3. **Zero-friction first minute**: one click into a working demo.
4. **Fast always**: no lag, instant feedback, cached repeats.
5. **Honest limits**: say clearly what isn't supported and why.

## Accessibility & Inclusion
WCAG 2.2 AA, keyboard-complete, respects reduced motion. _(owner asked for no bugs and full testing; standard inferred)_
