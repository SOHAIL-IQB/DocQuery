import { ArrowRight, BarChart3, Download, Link2, Pin, TextSearch } from 'lucide-react';
import { useEffect } from 'react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { CitationRing, Kbd, Logo, PenUnderline, QueryFlag } from '@/components/ui/marks';
import { useAuth } from '@/lib/auth';
import { AskDemo } from './ask-demo';
import { ProofDemo } from './proof-demo';
import { Glyph, type GLYPHS } from './proof-glyphs';

const REPO = 'https://github.com/SOHAIL-IQB/DocQuery';
const SHEET = 'mx-auto w-full max-w-[76rem] px-5 sm:px-8';
const GALLEY_GRID = 'grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-3 sm:grid-cols-[3rem_minmax(0,1fr)] lg:grid-cols-[7rem_minmax(0,41rem)_17rem] lg:gap-x-10 lg:justify-center';

const MECHANISMS: Array<{ glyph: keyof typeof GLYPHS; title: string; body: string; spec: React.ReactNode }> = [
  {
    glyph: 'runOn',
    title: 'Keyword and meaning, searched together',
    body: 'A question about “INV-2041” needs the exact string. A question about “working from abroad” needs the idea. DocQuery runs both on every question, keyword ranking and meaning vectors, then fuses the two rankings so neither kind of question falls through.',
    spec: <>BM25 + MiniLM-L6 vectors<br />reciprocal rank fusion, k = 60<br />search in 2–9 ms on a local run</>,
  },
  {
    glyph: 'ring',
    title: 'Every claim carries its mark',
    body: 'Citations sit inside the answer, not in a list at the bottom. Click a mark to open the passage beside it; PDFs keep their page numbers. A heavier ring means a closer match.',
    spec: (
      <span className="flex items-center gap-4 text-[1rem]">
        <span className="inline-flex items-center gap-1.5"><CitationRing n={1} weight={0.9} animate={false} /><span className="font-mono text-label">close</span></span>
        <span className="inline-flex items-center gap-1.5"><CitationRing n={2} weight={0.2} animate={false} /><span className="font-mono text-label">loose</span></span>
      </span>
    ),
  },
  {
    glyph: 'stet',
    title: 'Asked before, answered at once',
    body: 'Answers are cached by meaning, scoped to the documents you asked about, and dropped the moment one of them changes. Ask the same thing in other words and it comes back instantly, with the same sources.',
    spec: <>first ask · 1.87 s<br />reworded · 1 ms</>,
  },
  {
    glyph: 'caret',
    title: 'Follow-ups read in context',
    body: 'Short follow-ups are rewritten into full questions before the search runs, so “and what about churn?” finds the churn figures from the report you were just discussing.',
    spec: <>“and what about churn?”<br /><span className="text-blue">→ What was the churn rate at the end of Q3 2026?</span></>,
  },
  {
    glyph: 'para',
    title: 'You watch it work',
    body: 'The answer streams with its stages: reading the question, searching, setting the text. New documents report live progress while they are read and indexed. Nothing hides behind a spinner.',
    spec: <>Server-Sent Events<br />first word ≈ 0.6–1.6 s</>,
  },
];

const FORMATS = [
  ['PDF', 'Text with page numbers, so citations say “p. 4”. Scanned, image-only PDFs aren’t supported.'],
  ['Word', '.docx body text.'],
  ['Text & Markdown', 'Everything, as written.'],
  ['Web page', 'The readable article from any public link. Private network addresses are refused.'],
  ['Note', 'Anything you paste: meeting notes, emails, transcripts.'],
];

const EXTRAS = [
  { icon: Link2, title: 'Share a read-only link', body: 'Questions, answers and cited passages. Never your files.' },
  { icon: Download, title: 'Export to Markdown', body: 'The whole chat with its sources, ready for a doc or a ticket.' },
  { icon: TextSearch, title: <>Search every passage <span className="ml-1 inline-flex gap-0.5 align-middle"><Kbd>⌘</Kbd><Kbd>K</Kbd></span></>, body: 'Instant hybrid search across the library, no AI call needed.' },
  { icon: BarChart3, title: 'Insights', body: 'Questions per day, answer speed, cache hits and the documents cited most.' },
  { icon: Pin, title: 'Pinned, paged chats', body: 'Keep the important threads on top; older ones load as you scroll.' },
];

function Nav() {
  const { user } = useAuth();
  return (
    <header className={`${SHEET} flex h-16 items-center gap-6`}>
      <Link to="/" aria-label="DocQuery home"><Logo /></Link>
      <nav aria-label="Main" className="ml-auto hidden items-center gap-6 text-small text-ink-soft md:flex">
        <a href="#how" className="hover:text-ink">How it works</a>
        <a href="#formats" className="hover:text-ink">Formats</a>
        <a href={REPO} target="_blank" rel="noreferrer" className="hover:text-ink">GitHub</a>
      </nav>
      {user ? (
        <Button asChild variant="primary" size="sm" className="ml-auto md:ml-0"><Link to="/app">Open DocQuery <ArrowRight /></Link></Button>
      ) : (
        <div className="ml-auto flex items-center gap-2 md:ml-0">
          <Button asChild variant="ghost" size="sm"><Link to="/signin">Sign in</Link></Button>
          <Button asChild size="sm" className="hidden sm:inline-flex"><Link to="/signup">Create account</Link></Button>
        </div>
      )}
    </header>
  );
}

/** Non-photo-blue layout guides behind the stacked hero (on wide screens the proof sheet carries its own). */
function Guides() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden lg:block xl:hidden">
      <div className={`${SHEET} h-full`}>
        <div className={`${GALLEY_GRID} h-full`}>
          <div />
          <div className="border-x border-guide/45" />
          <div className="border-l border-guide/45" />
        </div>
      </div>
    </div>
  );
}

export default function LandingPage() {
  useEffect(() => {
    document.title = 'DocQuery — answers you can check';
  }, []);

  return (
    <div className="min-h-dvh overflow-x-clip">
      <Nav />
      <main>
        <section className="relative border-y border-rule bg-paper-raised py-14 sm:py-20" aria-labelledby="hero-title">
          <Guides />
          <div className={`${SHEET} relative`}>
            {/* Stacked below xl. From xl the headline and ask sit in the left margin and the proof takes the main column. */}
            <div className={`${GALLEY_GRID} gap-y-10 xl:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] xl:gap-x-16 xl:gap-y-8`}>
              <div className="hidden lg:block xl:hidden" />
              <div className="col-span-2 grid gap-6 lg:col-span-1 xl:col-start-1 xl:row-start-1 xl:self-start">
                <h1 id="hero-title" className="text-[clamp(2.75rem,7vw,5.4rem)] leading-[0.98] font-semibold tracking-[-0.035em] xl:text-[4.25rem]">
                  Answers you can <PenUnderline delay={500}>check</PenUnderline>.
                </h1>
                <p className="max-w-[34rem] text-[1.15rem] leading-relaxed text-ink-soft xl:text-body-sm">
                  DocQuery reads your PDFs, Word files, web pages and notes, then answers questions in plain language. Every claim is marked with the passage it came from, down to the page.
                </p>
              </div>
              <p className="hidden self-end font-mono text-label leading-relaxed text-ink-faint lg:block xl:hidden">
                PDF · DOCX · TXT · MD<br />web pages · notes<br />free to try, no card
              </p>

              <div className="flex justify-start pt-3 lg:justify-end xl:hidden"><QueryFlag /></div>
              <div className="min-w-0 xl:col-start-1 xl:row-start-2"><AskDemo id="hero-ask" /></div>
              <div className="hidden lg:block xl:hidden" />

              <div className="col-span-2 border-t border-dashed border-guide lg:col-span-3 xl:hidden" aria-hidden="true" />
              <ProofDemo />
            </div>
          </div>
        </section>

        <section id="how" className="scroll-mt-6 py-20 sm:py-28" aria-labelledby="how-title">
          <div className={SHEET}>
            <div className={GALLEY_GRID}>
              <div className="hidden lg:block" />
              <h2 id="how-title" className="col-span-2 max-w-xl text-[clamp(2rem,4vw,2.9rem)] leading-[1.05] font-semibold tracking-[-0.03em] lg:col-span-1">Why the answers hold up</h2>
            </div>
            <ol className="mt-12 grid gap-y-12">
              {MECHANISMS.map((m) => (
                <li key={m.title} className={`${GALLEY_GRID} gap-y-3`}>
                  <div className="flex lg:justify-end"><Glyph name={m.glyph} /></div>
                  <div className="grid gap-2">
                    <h3 className="text-[1.3rem] leading-snug font-semibold tracking-tight">{m.title}</h3>
                    <p className="max-w-[38rem] font-serif text-[1.06rem] leading-[1.7] text-ink-soft">{m.body}</p>
                  </div>
                  <p className="col-start-2 border-l border-guide pl-4 font-mono text-label leading-relaxed text-ink-faint lg:col-start-3 lg:mt-1.5">{m.spec}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="formats" className="scroll-mt-6 border-y border-rule bg-paper-sunk py-20 sm:py-24" aria-labelledby="formats-title">
          <div className={`${SHEET} grid gap-10 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-16`}>
            <div className="grid content-start gap-3">
              <h2 id="formats-title" className="text-[clamp(2rem,4vw,2.9rem)] leading-[1.05] font-semibold tracking-[-0.03em]">Feed it what you read</h2>
              <p className="text-ink-soft">Files are split into passages and indexed in seconds, with progress you can watch.</p>
              <p className="font-mono text-label text-ink-faint">10 MB per file · 20 documents · 50 MB per workspace</p>
            </div>
            <table className="w-full border-collapse text-left">
              <caption className="sr-only">Supported formats</caption>
              <tbody>
                {FORMATS.map(([name, keeps]) => (
                  <tr key={name} className="border-b border-rule-strong first:border-t">
                    <th scope="row" className="w-36 py-4 pr-4 align-top text-[1.05rem] font-semibold">{name}</th>
                    <td className="py-4 align-top font-serif text-[1.02rem] leading-relaxed text-ink-soft">{keeps}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="py-20 sm:py-28" aria-labelledby="extras-title">
          <div className={SHEET}>
            <h2 id="extras-title" className="max-w-xl text-[clamp(2rem,4vw,2.9rem)] leading-[1.05] font-semibold tracking-[-0.03em]">Then pass the proof along</h2>
            <ul className="mt-12 grid border-t border-rule sm:grid-cols-2 lg:grid-cols-3">
              {EXTRAS.map(({ icon: Icon, title, body }, i) => (
                <li key={i} className="grid content-start gap-2 border-b border-rule py-6 sm:pr-8">
                  <Icon className="size-5 text-blue" aria-hidden="true" />
                  <h3 className="font-semibold">{title}</h3>
                  <p className="text-body-sm text-ink-soft">{body}</p>
                </li>
              ))}
              <li className="grid content-start gap-2 border-b border-rule py-6">
                <h3 className="font-semibold">Open source</h3>
                <p className="text-body-sm text-ink-soft">React 19, TypeScript, Express 5, MongoDB and Groq. Read the code, or run it yourself.</p>
                <a href={REPO} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-body-sm font-medium text-blue hover:underline">View on GitHub <ArrowRight className="size-4" aria-hidden="true" /></a>
              </li>
            </ul>
          </div>
        </section>

        <section className="border-t border-rule bg-paper-raised py-20 sm:py-28" aria-labelledby="close-title">
          <div className={`${SHEET} grid max-w-[44rem] gap-8`}>
            <h2 id="close-title" className="text-[clamp(2.25rem,5vw,3.6rem)] leading-[1.02] font-semibold tracking-[-0.035em]">
              Ask your first question. <span className="text-ink-faint">Check the answer.</span>
            </h2>
            <AskDemo id="close-ask" compact />
            <p className="text-sm text-ink-soft">
              Want to keep your documents? <Link to="/signup" className="font-medium text-blue underline-offset-4 hover:underline">Create a free account</Link>.
            </p>
          </div>
        </section>
      </main>
      <footer className={`${SHEET} flex flex-wrap items-center gap-x-6 gap-y-2 py-8 font-mono text-label text-ink-faint`}>
        <span>DocQuery · {new Date().getFullYear()}</span>
        <span>Sample documents in the demo are fictional.</span>
        <a href={REPO} target="_blank" rel="noreferrer" className="ml-auto hover:text-ink">github.com/SOHAIL-IQB/DocQuery</a>
      </footer>
    </div>
  );
}
