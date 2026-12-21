import { CitationStyle } from '../types';

export interface CitationInput {
  quoteText: string;
  bookTitle: string;
  bookAuthor: string;
  publicationYear: string;
  chapterTitle?: string;
  pageNumber?: number;
}

/**
 * Formats a quotation cleanly with proper typographical quotation marks
 * and plagiarism-safe attribution according to the selected style.
 */
export function formatProperQuote(quoteText: string): string {
  const cleaned = quoteText
    .trim()
    .replace(/^["'“”‘’]+/, '')
    .replace(/["'“”‘’]+$/, '');
  return `“${cleaned}”`;
}

export function formatAttributionLine(
  input: CitationInput,
  style: CitationStyle,
): string {
  const author = input.bookAuthor.trim() || 'Unknown Author';
  const title = input.bookTitle.trim() || 'Untitled Work';
  const year = input.publicationYear.trim() || 'n.d.';
  const page = input.pageNumber ? `p. ${input.pageNumber}` : '';

  switch (style) {
    case 'apa': {
      // APA 7th Ed. in-text & reference summary
      const parts = author.split(' ');
      const last = parts.length > 1 ? parts[parts.length - 1] : author;
      return `(${last}, ${year}${page ? `, ${page}` : ''}) — ${title}`;
    }
    case 'mla': {
      // MLA 9th Ed.
      const parts = author.split(' ');
      const last = parts.length > 1 ? parts[parts.length - 1] : author;
      return `${last}${input.pageNumber ? ` ${input.pageNumber}` : ''}. ${title}, ${year}.`;
    }
    case 'chicago': {
      // Chicago Notes-Bibliography style
      return `${author}, ${title} (${year})${page ? `, ${page}` : ''}.`;
    }
    case 'editorial':
    default: {
      const meta = [year !== 'n.d.' ? year : '', page].filter(Boolean).join(' · ');
      return `— ${author}, ${title}${meta ? ` (${meta})` : ''}`;
    }
  }
}

export function formatFullShareCaption(
  input: CitationInput,
  style: CitationStyle,
  noteText?: string,
): string {
  const quoted = formatProperQuote(input.quoteText);
  const attribution = formatAttributionLine(input, style);
  const parts = [quoted, '', attribution];
  if (noteText && noteText.trim()) {
    parts.push('', `Reader note: ${noteText.trim()}`);
  }
  parts.push('', 'Shared via Inkline');
  return parts.join('\n');
}

export const CITATION_STYLE_LABELS: Record<CitationStyle, string> = {
  editorial: 'Editorial',
  apa: 'APA 7th',
  mla: 'MLA 9th',
  chicago: 'Chicago',
};
