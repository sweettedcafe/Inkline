import { BookChapter, BookPage, BookRecord, HighlightRecord, makeSafeId, sanitizeString, FIELD_LIMITS } from '../types';

export interface ParsedPDFResult {
  book: BookRecord;
  extractedHighlights: HighlightRecord[];
}

/**
 * Splits raw page text into comfortable reading rows (sentences or short paragraphs)
 * so the focus-row highlighter works smoothly on both desktop hover and mobile touch.
 */
function splitIntoReadingRows(rawText: string): string[] {
  const normalized = rawText
    .replace(/\r\n/g, '\n')
    .replace(/\s{2,}/g, ' ')
    .trim();

  if (!normalized) return [];

  // Break into sentence-like chunks roughly 90–220 characters for smooth row focus
  const sentences = normalized.match(/[^.!?]+[.!?]+(?:\s|$)|[^.!?]+$/g) ?? [normalized];
  const rows: string[] = [];
  let buffer = '';

  for (const rawSentence of sentences) {
    const sentence = rawSentence.trim();
    if (!sentence) continue;
    if (!buffer) {
      buffer = sentence;
    } else if (buffer.length + sentence.length < 185) {
      buffer = `${buffer} ${sentence}`;
    } else {
      rows.push(buffer);
      buffer = sentence;
    }
  }
  if (buffer) rows.push(buffer);

  return rows.filter((r) => r.length > 0);
}

/**
 * Parses an uploaded PDF completely on-device using pdfjs-dist so raw book files
 * never leave the reader's device (RA 10173 data minimization compliance).
 * Automatically extracts page text, groups into chapters, and pulls any embedded
 * PDF highlight annotations when present.
 */
export async function parsePdfFileLocally(
  file: File,
  onProgress?: (pct: number, status: string) => void,
): Promise<ParsedPDFResult> {
  onProgress?.(5, 'Loading PDF reader engine...');

  const pdfjsLib = await import('pdfjs-dist');
  // Use Vite-friendly worker URL for pdfjs-dist v4/v5
  pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.mjs',
    import.meta.url,
  ).toString();

  const arrayBuffer = await file.arrayBuffer();
  onProgress?.(15, 'Reading PDF structure...');

  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const pdfDoc = await loadingTask.promise;

  // Attempt metadata extraction
  let metaTitle = file.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ').trim();
  let metaAuthor = 'Unknown Author';
  let metaYear = new Date().getFullYear().toString();

  try {
    const meta = await pdfDoc.getMetadata();
    const info = meta?.info as Record<string, unknown> | undefined;
    if (info?.Title && typeof info.Title === 'string' && info.Title.trim().length > 1) {
      metaTitle = info.Title.trim();
    }
    if (info?.Author && typeof info.Author === 'string' && info.Author.trim().length > 1) {
      metaAuthor = info.Author.trim();
    }
    if (info?.CreationDate && typeof info.CreationDate === 'string') {
      const yearMatch = info.CreationDate.match(/(\d{4})/);
      if (yearMatch) metaYear = yearMatch[1];
    }
  } catch {
    // Graceful metadata fallback
  }

  const maxPagesToParse = Math.min(pdfDoc.numPages, 120);
  const pages: BookPage[] = [];
  const bookId = makeSafeId('pdf');
  const extractedHighlights: HighlightRecord[] = [];
  const nowIso = new Date().toISOString();

  for (let p = 1; p <= maxPagesToParse; p++) {
    const pct = 15 + Math.round((p / maxPagesToParse) * 75);
    onProgress?.(pct, `Extracting page ${p} of ${maxPagesToParse}...`);

    const page = await pdfDoc.getPage(p);
    const textContent = await page.getTextContent();

    const textItems = textContent.items
      .map((item) => ('str' in item ? item.str : ''))
      .join(' ');

    const rows = splitIntoReadingRows(textItems);
    pages.push({
      pageNumber: p,
      rows: rows.length > 0 ? rows : ['(This page contains scanned imagery or no selectable text.)'],
    });

    // Extract PDF Highlight / Text / Underline annotations automatically
    try {
      const annotations = await page.getAnnotations();
      for (const annot of annotations) {
        const subtype = annot?.subtype as string | undefined;
        const contents = typeof annot?.contents === 'string' ? annot.contents.trim() : '';
        if (
          (subtype === 'Highlight' || subtype === 'Underline' || subtype === 'Text') &&
          contents.length > 8
        ) {
          extractedHighlights.push({
            id: makeSafeId('hl'),
            bookId,
            bookTitle: sanitizeString(metaTitle, FIELD_LIMITS.TITLE_MAX),
            bookAuthor: sanitizeString(metaAuthor, FIELD_LIMITS.AUTHOR_MAX),
            publicationYear: sanitizeString(metaYear, FIELD_LIMITS.YEAR_MAX),
            chapterTitle: `Section ${Math.ceil(p / 5)}`,
            pageNumber: p,
            rowIndex: 0,
            quoteText: sanitizeString(contents, FIELD_LIMITS.QUOTE_MAX),
            noteText: 'Automatically extracted from PDF annotation.',
            highlightColor: 'amber',
            isFavorite: false,
            collectionIds: [],
            citationStyle: 'editorial',
            createdAt: nowIso,
            updatedAt: nowIso,
          });
        }
      }
    } catch {
      // Ignore unreadable annotation dictionaries
    }
  }

  onProgress?.(95, 'Organizing chapters...');

  // Group pages into neat chapters (detect headings or chunk every 5 pages)
  const chapters: BookChapter[] = [];
  const pagesPerChapter = pages.length <= 8 ? Math.max(1, Math.ceil(pages.length / 2)) : 5;

  for (let i = 0; i < pages.length; i += pagesPerChapter) {
    const chunk = pages.slice(i, i + pagesPerChapter);
    const chapterIndex = chapters.length;
    const firstRow = chunk[0]?.rows[0] ?? '';
    const headingMatch = firstRow.match(/^(chapter\s+[\wivxlc]+[:.\s—-]*[^.]{0,50})/i);
    const chapterTitle = headingMatch
      ? sanitizeString(headingMatch[1], FIELD_LIMITS.CHAPTER_TITLE_MAX)
      : `Chapter ${chapterIndex + 1} · Pages ${chunk[0].pageNumber}–${chunk[chunk.length - 1].pageNumber}`;

    chapters.push({
      index: chapterIndex,
      title: chapterTitle,
      startPage: chunk[0].pageNumber,
      endPage: chunk[chunk.length - 1].pageNumber,
      pages: chunk,
    });
  }

  const book: BookRecord = {
    id: bookId,
    title: sanitizeString(metaTitle || 'Uploaded PDF', FIELD_LIMITS.TITLE_MAX),
    author: sanitizeString(metaAuthor || 'Unknown Author', FIELD_LIMITS.AUTHOR_MAX),
    publicationYear: sanitizeString(metaYear, FIELD_LIMITS.YEAR_MAX),
    category: 'Uploaded PDF',
    description: `Locally imported from ${file.name} (${pdfDoc.numPages} page${pdfDoc.numPages === 1 ? '' : 's'}). Parsed privately on your device.`,
    totalChapters: Math.max(1, chapters.length),
    completedChapters: 0,
    totalPages: Math.max(1, pages.length),
    currentPage: 1,
    currentChapterIndex: 0,
    bookmarkPage: 1,
    bookmarkChapterIndex: 0,
    bookmarkRowIndex: 0,
    status: 'reading',
    isPreloaded: false,
    sourceType: 'pdf',
    fileName: sanitizeString(file.name, FIELD_LIMITS.FILENAME_MAX),
    chapters,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  onProgress?.(100, 'Ready to read');
  return { book, extractedHighlights };
}
