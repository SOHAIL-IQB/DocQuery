---
version: 1
slug: "frontend-src"
primary_target: "frontend/src"
related_targets: []
---

# Landing + app shell — DocQuery

Scope: landing page `/` (Persuade) and the app world it hands off to (Operate: chat, library, insights, settings, shared chat).
Audience: cold visitors (interviewers/hiring managers, knowledge workers). Job: understand in seconds that answers are verifiable, then try it.
Action: one-click demo workspace (ask a sample question from the landing itself); secondary: sign up / sign in.
Proof: the real product at work (streamed answer, citations with page numbers, measured timings). Sample docs are fictional and labelled.
Constraints: no invented customers, pricing or metrics; build is code-led (no image generation on this machine).

## Direction contract
THESIS: The answer is a galley proof. DocQuery treats every response like a typeset proof that an editor has marked up: claims carry proof marks that lead to the exact source passage in the margin. Refuses the category default of a dark gradient hero with a glowing chat bubble.
OWN-WORLD: Cool proof-paper white ground, exactly three inks (sapeur raise): black type, non-photo blue for layout guides, rules, crop and registration marks and selection, proof red for marks, citations and the one primary action. Typeset columns on a visible baseline grid, hand-drawn SVG proof marks (circles, carets, leader lines, marginal flags), ruled margins, slug lines with measurements in tabular figures.
STORY: Visitor sees a question asked as an author's query in the margin, watches the answer set itself line by line, sees proof marks circle each claim and lead to the page it came from, understands "every claim is checkable", then asks a sample question themselves and lands in a live demo workspace.
FIRST VIEWPORT: One galley sheet spanning the viewport inside crop marks. Left margin: product name and the headline set large. Main column: a live, replaying proof (question flag, streamed answer, red circles on figures, leader lines to source slips in the right margin with file + page). Under the headline: a working question field with sample questions; submitting opens the demo with that question. Slug line at the foot with measured timings.
FORM: Galley proof with proofreader's marks, candidate 6 of 7 (seed:e9b0955e8afed445). Raises: collider event display → relevance drawn as mark weight; jacquard → every sentence traceable to its passage, nothing unattributed; sapeur plate → strict three-ink discipline. Signature interaction: proof marks draw on as citations arrive and leaders connect claim to margin slip. Motion grammar: pen-stroke draw-on (stroke-dashoffset, ease-out-expo), type setting line by line; nothing bounces.
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
