---
name: DocQuery
description: Answers you can check, set as a galley proof with proofreader's marks.
colors:
  paper: "oklch(0.985 0.004 235)"
  paper-sunk: "oklch(0.962 0.007 235)"
  paper-raised: "oklch(1 0 0)"
  ink: "oklch(0.21 0.012 255)"
  ink-soft: "oklch(0.42 0.016 255)"
  ink-faint: "oklch(0.53 0.014 255)"
  guide: "oklch(0.82 0.085 222)"
  rule: "oklch(0.9 0.03 225)"
  rule-strong: "oklch(0.78 0.05 228)"
  blue: "oklch(0.5 0.13 238)"
  blue-wash: "oklch(0.94 0.035 225)"
  red: "oklch(0.56 0.205 28)"
  red-strong: "oklch(0.5 0.2 27)"
  red-wash: "oklch(0.95 0.03 28)"
  on-red: "oklch(0.99 0.004 28)"
  carbon-paper: "oklch(0.185 0.012 255)"
  carbon-paper-sunk: "oklch(0.155 0.012 255)"
  carbon-paper-raised: "oklch(0.225 0.013 255)"
  carbon-ink: "oklch(0.94 0.006 235)"
  carbon-ink-soft: "oklch(0.76 0.012 240)"
  carbon-ink-faint: "oklch(0.64 0.012 240)"
  carbon-guide: "oklch(0.5 0.08 228)"
  carbon-rule: "oklch(0.29 0.02 245)"
  carbon-rule-strong: "oklch(0.4 0.04 235)"
  carbon-blue: "oklch(0.76 0.11 225)"
  carbon-blue-wash: "oklch(0.27 0.04 240)"
  carbon-red: "oklch(0.7 0.17 30)"
  carbon-red-strong: "oklch(0.64 0.18 29)"
  carbon-red-wash: "oklch(0.28 0.05 28)"
  carbon-on-red: "oklch(0.16 0.02 28)"
typography:
  display:
    fontFamily: "Schibsted Grotesk Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(2.75rem, 7vw, 5.4rem)"
    fontWeight: 600
    lineHeight: 0.98
    letterSpacing: "-0.035em"
  title:
    fontFamily: "Schibsted Grotesk Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    letterSpacing: "-0.025em"
  body:
    fontFamily: "Schibsted Grotesk Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.6
    fontFeature: "'ss01', 'cv11'"
  galley:
    fontFamily: "Source Serif 4 Variable, ui-serif, Georgia, serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.7
  passage:
    fontFamily: "Source Serif 4 Variable, ui-serif, Georgia, serif"
    fontSize: "0.875rem"
    lineHeight: 1.6
  meta:
    fontFamily: "Schibsted Grotesk Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.8125rem"
    lineHeight: 1.5
  label:
    fontFamily: "JetBrains Mono Variable, ui-monospace, SF Mono, monospace"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1.45
    letterSpacing: "0.025em"
    fontFeature: "'tnum'"
rounded:
  xs: "2px"
  sm: "3px"
  md: "5px"
spacing:
  control-sm: "32px"
  control-md: "40px"
  control-lg: "48px"
  sheet-gutter: "20px"
  sheet-gutter-sm: "32px"
  sheet-max: "76rem"
  app-max: "78rem"
  sidebar: "256px"
components:
  button-primary:
    backgroundColor: "{colors.red}"
    textColor: "{colors.on-red}"
    rounded: "{rounded.sm}"
    height: "40px"
    padding: "0 16px"
  button-primary-hover:
    backgroundColor: "{colors.red-strong}"
  button-secondary:
    backgroundColor: "{colors.paper-raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    height: "40px"
    padding: "0 16px"
  button-secondary-hover:
    backgroundColor: "{colors.paper-sunk}"
  button-ghost:
    textColor: "{colors.ink-soft}"
    rounded: "{rounded.sm}"
    height: "40px"
    padding: "0 16px"
  button-ghost-hover:
    backgroundColor: "{colors.paper-sunk}"
    textColor: "{colors.ink}"
  button-danger:
    textColor: "{colors.red}"
    rounded: "{rounded.sm}"
  button-link:
    textColor: "{colors.blue}"
  input:
    backgroundColor: "{colors.paper-raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    height: "40px"
    padding: "0 12px"
  panel:
    backgroundColor: "{colors.paper-raised}"
    rounded: "{rounded.md}"
    padding: "20px"
  dialog:
    backgroundColor: "{colors.paper-raised}"
    rounded: "{rounded.md}"
    padding: "24px"
  tooltip:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.sm}"
    padding: "4px 8px"
  query-flag:
    textColor: "{colors.blue}"
    typography: "{typography.label}"
    rounded: "{rounded.xs}"
    height: "24px"
  kbd:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink-faint}"
    typography: "{typography.label}"
    rounded: "{rounded.xs}"
    height: "20px"
  nav-item:
    textColor: "{colors.ink-soft}"
    rounded: "{rounded.sm}"
    height: "36px"
    padding: "0 12px"
  nav-item-active:
    backgroundColor: "{colors.paper-sunk}"
    textColor: "{colors.ink}"
---

# Design System: DocQuery

## Overview

**Creative North Star: "The Galley Proof"**

Every answer is a typeset proof an editor has marked up. The page is cool proof paper; answers are set in a serif galley column; claims carry hand-drawn red rings that lead to source slips pinned in the margin; measurements print in a mono slug line at the foot. The interface is the press room around that sheet: quiet grotesk chrome, hairline rules, non-photo-blue guides and labels.

Density is that of a working document, not a marketing page: hairlines instead of cards, flat paper instead of layered glass, and one red action per view. Light ("proof") and dark ("carbon", the `.dark` class) are the same three inks on a different ground; every token flips together, so a component written against tokens works in both without branching.

The build rejects the category default of a dark gradient hero with a glowing chat bubble. Decoration exists only when it is a proofreading device (crop marks, registration mark, rings, carets, leader lines, slug lines).

**Key Characteristics:**
- Exactly three inks: black type, non-photo blue, proof red. No other hue.
- Sharp corners (2–5px), hairline borders, flat paper.
- Serif for what the documents say; grotesk for what the app says; mono for labels and numbers.
- Motion is a pen drawing or type being set, eased out-expo; nothing bounces.

## Colors

Three inks on proof paper; neutrals carry a faint cool cast (hue 235–255) so the paper never reads as warm cream.

### Primary
- **Proof Red** (`red`, carbon `carbon-red`): proof marks, citation rings, the streaming caret, the text-input caret, error text, and the single primary action on a view. `red-strong` is its hover; `red-wash` fills an active ring or highlights an active source slip; `on-red` is text set on red.

### Secondary
- **Non-Photo Blue** (`blue`): links, focus outline, mono section labels, the author's-query flag, pinned markers, progress fills, the "cached" tag. `blue-wash` is selection background and the demo banner ground.
- **Guide Blue** (`guide`): layout guides, crop marks, dashed column rules, blockquote rules. Never text.

### Neutral
- **Proof Paper** (`paper`): page ground. **Sunk** (`paper-sunk`): hover fills, active nav, code, skeletons, progress tracks. **Raised** (`paper-raised`): sheets, panels, inputs, dialogs.
- **Ink** (`ink`): primary text. **Ink Soft** (`ink-soft`): secondary text, ledes, inactive nav. **Ink Faint** (`ink-faint`): placeholders, slug lines, metadata; the lightest ink allowed for text.
- **Rule** (`rule`) / **Rule Strong** (`rule-strong`): hairline dividers and panel borders / control borders, table heads, scrollbars.

### Named Rules
**The Three Inks Rule.** Black, non-photo blue, proof red. Status, charts, avatars and success states are made from these and the neutrals; never introduce green, amber, purple or a gradient.

**The One Red Action Rule.** Red fill is reserved for the one primary action in a view (New chat, send, Create account, Open DocQuery). Everything else is secondary, ghost or link.

**The Contrast Floor Rule.** Text meets 4.5:1 on its ground in both proof and carbon. `ink-faint` is the floor for text; `guide` and `rule` are never used for text.

## Typography

**UI Font:** Schibsted Grotesk Variable (ui-sans-serif fallback), with `ss01` and `cv11` on the body.
**Reading Font:** Source Serif 4 Variable (Georgia fallback), optical sizing on.
**Label/Mono Font:** JetBrains Mono Variable (ui-monospace fallback).

**Character:** A crisp newsroom grotesk runs the app; the serif is reserved for the documents' own words, so the reader always knows which voice is speaking.

### Hierarchy
- **Display** (600, clamp 2.75–5.4rem, 0.98, -0.035em): the landing headline only.
- **Title** (600, `text-lg`, tight tracking): dialog and page titles. Headings use `text-wrap: balance`.
- **Body** (400, 15px `text-body-sm` / 14px `text-sm`, 1.6): UI copy, lists, panel ledes; paragraphs use `text-wrap: pretty`.
- **Galley** (serif 400, 17px, 1.7): streamed answers (`.galley`), with grotesk semibold headings inside, square bullets, blue underlined links, tabular tables.
- **Passage** (serif, 14px `text-small`): quoted source text in slips and document summaries.
- **Meta** (13px `text-meta`): secondary UI text, field labels, hints, errors, chat list items.
- **Label** (mono, 12px `text-label`): slugs, metrics, kbd keys, section labels.

### Named Rules
**The 12px Floor Rule.** Nothing functional is set below 12px. Use the scale tokens `text-label` (12), `text-meta` (13), `text-small` (14), `text-body-sm` (15); do not write arbitrary pixel sizes.

**The Blue Label Rule.** Section headings inside panels, margins, sidebars and table heads are mono, 12px, uppercase, `tracking-wide`, in `blue`, and they are the heading element itself (`h2`/`h3`/`th`). They never sit as an eyebrow above a larger heading.

**The Tabular Figures Rule.** Every measurement, count, timing, page number and citation number uses tabular figures (`.tabular` or `font-variant-numeric: tabular-nums`), usually in mono `ink-faint`, joined with " · ".

## Layout

The landing is one galley sheet: a centred container (`76rem`, 20px gutters, 32px from `sm`) on a three-column galley grid (7rem margin / up to 41rem text / 17rem margin at `lg`), collapsing to a 2.5–3rem flag column plus text below `lg`. At `xl` the headline and ask field move into a left margin column and the live proof takes the main column.

The app is a fixed-height shell: a 256px sidebar from `md` (a left drawer below it), a top bar, and a scrolling content column capped at `78rem`. Chat rows use the same galley logic: a 3rem flag column for the AQ flag, the answer column, and from `xl` a 19rem right margin for source slips. Below `xl` slips fall under the answer.

Spacing follows the Tailwind 4px scale. Controls are 32 / 40 / 48px tall. Section separators are hairline `rule` borders or dashed `guide` rules, not whitespace-only blocks. Breakpoints are Tailwind defaults (`sm` 640, `md` 768, `lg` 1024, `xl` 1280); every screen is checked at 375 and 1440.

## Elevation & Depth

Flat paper by default. Depth comes from tonal steps (`paper-sunk` < `paper` < `paper-raised`) and hairline borders. One shadow exists, **sheet** (`--shadow-sheet`: a 1–2px contact shadow plus a long soft drop, deeper in carbon), and it is used only on surfaces that are literally a sheet laid on the desk: the landing proof sheet and ask card, the composer, the auth card, dialogs and drawers. Overlays dim with `ink` at 25–30%.

### Named Rules
**The One Sheet Rule.** Panels, list rows, slips and cards get a border, not a shadow. Only a floating sheet gets `shadow-sheet`. An active source slip is marked with a 3px `red-wash` ring, not elevation.

## Shapes

Sharp, print-like corners: `rounded-xs` (2px) for kbd keys, tags, flags, code and skeletons; `rounded-sm` (3px) for buttons, inputs, nav items, tooltips, slips; `rounded-md` (5px) for panels and dialogs. Full rounding appears only on progress tracks and status dots. Borders are 1px hairlines.

The signature forms are press devices: the **registration mark** (logo and loader), **crop marks** (the `crop-marks` utility draws four 14px guide-blue corner marks outside a `position: relative` host), hand-drawn SVG **proof glyphs** (caret, ring, stet, run-on, paragraph) stroked in red at 1.6px with round caps.

## Components

### Buttons
Compact and decisive; a button is a stamped instruction, not a pill.
- **Shape:** gently squared (3px), medium weight, 16px icons, `whitespace-nowrap`.
- **Sizes:** `sm` 32px / 13px text, `md` 40px / 14px (default), `lg` 48px / 15px, `icon` 36px, `icon-sm` 28px.
- **Primary:** red fill, `on-red` text, hover `red-strong`, press nudges down 1px. One per view.
- **Secondary (default):** raised paper, `rule-strong` border; hover sunk fill and `ink-faint` border.
- **Ghost:** `ink-soft` text, sunk fill on hover. **Danger:** red text, 40% red border, `red-wash` hover. **Link:** blue, underline on hover.
- **Disabled:** 50% opacity, no pointer events. Transitions 150ms on colour and transform only.

### Inputs / Fields
- **Style:** raised paper, `rule-strong` 1px border, 3px radius, 40px tall, 15px text; textareas min 112px, relaxed leading. Caret is red.
- **Focus:** border turns `blue` with a 2px `blue/20` ring. Global `:focus-visible` is a 2px blue outline offset 2px.
- **Error / Disabled:** `aria-invalid` turns the border red with a `red/15` ring and a 13px red message wired by `aria-describedby`; disabled is 60% opacity. Labels are 13px medium `ink-soft` above the control (the `Field` wrapper).

### Panels / Containers
- **Corner Style:** 5px. **Background:** `paper-raised`. **Border:** 1px `rule`. **Shadow:** none. **Padding:** 20px, content gap 12px, headed by a blue mono label.

### Navigation
- Sidebar items 36px tall, 14px `ink-soft` with a 16px line icon; hover and active share the sunk fill, active adds `ink` and medium weight. Chat list items are 13px. Live counts are red mono tabular with a pulsing red dot. Landing nav is 14px `ink-soft` links, hover to `ink`. Below `md` the sidebar is a drawer from the left.

### Dialogs, Sheets, Tooltips
- **Dialog:** centred, max 32rem, raised paper, 5px radius, `rule` border, `shadow-sheet`, 24px padding, enters with `sheet-in` (220ms out-expo). Detail views slide in from the right (`sheet-right`, 260ms).
- **Tooltip:** `ink` ground, `paper` text, 12px, 3px radius, 300ms delay.

### Proof Marks (signature)
- **Citation Ring:** a hand-drawn red ring around a tabular citation number; stroke 1.1–2.2px scaled by passage relevance (heavier ring, closer match); filled `red-wash` when active; draws on with `pen-stroke`.
- **Pen Underline:** a loose 2.4px red stroke under one key phrase, drawn on over 780ms.
- **Query Flag (AQ):** mono 12px blue "AQ" in a 24px box with a 40% blue border; marks every question.
- **Source Slip:** a passage clipped in the margin: raised paper, `rule` border, ring + file name + mono "passage n · match n%", serif quote.
- **Slug line:** mono 12px `ink-faint` tabular measurements under an answer ("search 6 ms · first word 1.0 s · total 1.7 s"), with a blue-wash "cached" tag when relevant.
- **Kbd:** 20px mono key, 2px radius, `rule-strong` border.
- **Loader:** the registration mark rotating slowly (1.6s), no accent; skeletons pulse in `paper-sunk`.

### Galley streaming
While an answer streams, `.galley.is-streaming` appends a 2px red caret to the last line, blinking in steps. Answers appear line by line as text is set.

### Motion
- **Easing:** `ease-out-expo` (`cubic-bezier(0.16, 1, 0.3, 1)`) for every entrance and draw-on; plain ease-out only for fades. `ease-in-out-quart` is available for paired transitions.
- **Vocabulary:** `pen-draw` (stroke-dashoffset, 620ms default, `--len` / `--pen-ms` / `--pen-delay`), `fade-in`, `rise-in` (6px), `pop-in` (-4px, 0.98), `sheet-in`, `drawer-in`, `sheet-right`. Durations 120–400ms.
- **Reduced motion:** all animation and transition durations collapse to 1ms and pen strokes render fully drawn; the final state appears at once.

## Do's and Don'ts

### Do:
- **Do** build every colour from the tokens (`paper*`, `ink*`, `guide`, `rule*`, `blue*`, `red*`) so proof and carbon both work without extra code.
- **Do** put the single primary action in red fill and make every other action secondary, ghost or link.
- **Do** head panels, margins and table columns with the blue mono uppercase label as the heading element itself.
- **Do** set measurements, counts and page numbers in mono tabular figures, joined with " · ".
- **Do** set document text (answers, passages, summaries) in the serif, and app chrome in the grotesk.
- **Do** separate regions with hairline `rule` borders or dashed `guide` rules, and reserve `shadow-sheet` for floating sheets.
- **Do** animate with pen-stroke draw-on or line-by-line setting on `ease-out-expo`, and verify the reduced-motion final state.

### Don't:
- **Don't** introduce a fourth hue, a gradient, or a coloured status palette (no green success, no amber warning).
- **Don't** set any functional text below 12px or use `guide`/`rule` as a text colour.
- **Don't** round corners beyond 5px or use pill buttons; full rounding is only for progress tracks and dots.
- **Don't** use bounce, spring overshoot or elastic easing.
- **Don't** stack an eyebrow label above a heading; the blue label is the heading.
- **Don't** add shadows to panels, list rows or slips.
