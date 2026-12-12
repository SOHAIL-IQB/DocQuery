import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Source } from '@/lib/types';
import { Answer } from './answer';
import { SourceList } from './source-slip';

const source = (i: number): Source => ({ documentId: `d${i}`, fileName: `Doc ${i}.md`, chunkIndex: i, score: 0.5, chunkText: `Passage number ${i}.` });
const sources = [0, 1, 2, 3, 4].map(source);

afterEach(cleanup);

describe('Answer', () => {
  it('renders [n] marks as buttons that select the source', () => {
    const onCite = vi.fn();
    render(<Answer content="Fact one [1]. Fact two [2]." sources={sources} onCite={onCite} />);
    fireEvent.click(screen.getByRole('button', { name: /Source 2/ }));
    expect(onCite).toHaveBeenCalledWith(1);
  });
});

describe('SourceList', () => {
  it('shows only cited passages and folds the rest behind a toggle', () => {
    render(<SourceList sources={sources} content="Fact [2]." active={null} onSelect={() => {}} />);
    expect(screen.getByText('Cited · 1 of 5')).toBeTruthy();
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: '+ 4 more searched' }));
    expect(screen.getAllByRole('listitem')).toHaveLength(5);
  });

  it('keeps the three best matches in view before anything is cited', () => {
    render(<SourceList sources={sources} content="" active={null} onSelect={() => {}} />);
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
  });
});
