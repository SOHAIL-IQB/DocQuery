/** Proof-reader's marks, drawn as small strokes: used as the landing page's section glyphs. */
const common = { fill: 'none', stroke: 'var(--red)', strokeWidth: 1.6, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

export const GLYPHS = {
  // Caret: insert
  caret: <path d="M5 19 12 6l7 13" {...common} />,
  // Ring: a marked passage
  ring: <path d="M12.6 3.4c4.8.2 8.1 3.6 7.9 8.6-.2 4.8-4 8.5-8.8 8.4-4.6-.1-8.2-3.8-8-8.5.2-4.7 3.6-8.3 8.4-8.4 1.4 0 2.6.3 3.7.8" {...common} />,
  // Stet dots: keep as is
  stet: <g {...common}><path d="M3.5 17.5c3-1.2 14-1.2 17 0" /><circle cx="7" cy="12" r="0.9" fill="var(--red)" /><circle cx="12" cy="12" r="0.9" fill="var(--red)" /><circle cx="17" cy="12" r="0.9" fill="var(--red)" /></g>,
  // Run-on: join lines
  runOn: <path d="M4 7h10c3.5 0 5 1.8 5 4.5S17.5 16 14 16H6" {...common} />,
  // Paragraph mark: new paragraph / live
  para: <g {...common}><path d="M10 20V4h6M14 4v16" /><path d="M10 4C6.5 4 5 6 5 8.5S6.5 13 10 13" /></g>,
};

export function Glyph({ name, className }: { name: keyof typeof GLYPHS; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className ?? 'size-7'}>
      {GLYPHS[name]}
    </svg>
  );
}
