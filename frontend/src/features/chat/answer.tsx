import { memo, useMemo } from 'react';
import Markdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { CitationRing } from '@/components/ui/marks';
import type { Source } from '@/lib/types';
import { linkCitations } from './evidence';

interface AnswerProps {
  content: string;
  sources: Source[];
  activeCitation?: number | null;
  onCite?: (index: number) => void;
  streaming?: boolean;
}


function AnswerImpl({ content, sources, activeCitation, onCite, streaming }: AnswerProps) {
  const components = useMemo<Components>(
    () => ({
      a: ({ href, children }) => {
        const n = href?.startsWith('#cite-') ? Number(href.slice(6)) : 0;
        if (!n) return <a href={href} target="_blank" rel="noreferrer">{children}</a>;
        const source = sources[n - 1];
        if (!source) return <sup className="text-ink-faint">[{n}]</sup>;
        return (
          <button
            type="button"
            onClick={() => onCite?.(n - 1)}
            className="mx-px cursor-pointer align-baseline"
            aria-label={`Source ${n}: ${source.fileName}${source.page ? `, page ${source.page}` : ''}`}
          >
            <CitationRing n={n} weight={source.score} active={activeCitation === n - 1} animate={streaming} />
          </button>
        );
      },
    }),
    [sources, activeCitation, onCite, streaming],
  );

  return (
    <div className={streaming ? 'galley is-streaming' : 'galley'}>
      <Markdown remarkPlugins={[remarkGfm]} components={components}>
        {linkCitations(content)}
      </Markdown>
    </div>
  );
}

export const Answer = memo(AnswerImpl);
