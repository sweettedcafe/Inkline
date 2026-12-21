import {
  BookChapter,
  BookPage,
  BookRecord,
  FIELD_LIMITS,
  makeSafeId,
  sanitizeString,
} from '../types';

export interface OnlineBookResult {
  identifier: string;
  title: string;
  author: string;
  publicationYear: string;
  downloads: number;
  coverUrl: string;
  description?: string;
}

interface ArchiveDoc {
  identifier: string;
  title?: string | string[];
  creator?: string | string[];
  year?: number | string;
  downloads?: number;
  description?: string | string[];
}

interface ArchiveFile {
  name: string;
  format?: string;
  size?: string | number;
}

function firstString(val: string | string[] | number | undefined, fallback = ''): string {
  if (Array.isArray(val)) return String(val[0] ?? fallback).trim();
  if (val === undefined || val === null) return fallback;
  return String(val).trim();
}

/**
 * Searches Internet Archive's CORS-enabled public-domain text & PDF catalog.
 * Zero backend proxy or API keys required — works directly on Vercel and offline PWAs.
 */
export async function searchOnlineBooks(query: string): Promise<OnlineBookResult[]> {
  const cleaned = query.trim();
  if (!cleaned) return [];

  const encodedQ = encodeURIComponent(
    `mediatype:texts AND format:("Text PDF" OR "Additional Text PDF") AND language:eng AND (${cleaned})`,
  );
  const url = `https://archive.org/advancedsearch.php?q=${encodedQ}&fl[]=identifier,title,creator,year,downloads,description&sort[]=downloads+desc&output=json&rows=12`;

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error('Could not reach the online book catalog. Please try again.');
  }
  const data = (await res.json()) as { response?: { docs?: ArchiveDoc[] } };
  const docs = data?.response?.docs ?? [];

  return docs
    .filter((d) => Boolean(d.identifier))
    .map((d) => ({
      identifier: d.identifier,
      title: sanitizeString(firstString(d.title, d.identifier), FIELD_LIMITS.TITLE_MAX),
      author: sanitizeString(
        firstString(d.creator, 'Unknown Author'),
        FIELD_LIMITS.AUTHOR_MAX,
      ),
      publicationYear: sanitizeString(
        firstString(d.year, ''),
        FIELD_LIMITS.YEAR_MAX,
      ),
      downloads: Number(d.downloads) || 0,
      coverUrl: `https://archive.org/services/img/${encodeURIComponent(d.identifier)}`,
      description: firstString(d.description, '').slice(0, 180),
    }));
}

/**
 * Resolves the direct downloadable PDF link and CORS-enabled readable text file
 * for an Internet Archive book identifier.
 */
export async function resolveArchiveFiles(identifier: string): Promise<{
  pdfUrl: string | null;
  pdfFileName: string | null;
  textUrl: string | null;
}> {
  const res = await fetch(
    `https://archive.org/metadata/${encodeURIComponent(identifier)}/files`,
  );
  if (!res.ok) {
    throw new Error('Could not inspect downloadable files for this book.');
  }
  const data = (await res.json()) as { result?: ArchiveFile[] };
  const files = data?.result ?? [];

  const pdfFile =
    files.find(
      (f) =>
        f.name.toLowerCase().endsWith('.pdf') &&
        !f.name.toLowerCase().includes('_bw.pdf') &&
        (f.format === 'Text PDF' || f.format === 'Additional Text PDF'),
    ) ?? files.find((f) => f.name.toLowerCase().endsWith('.pdf'));

  const txtFile =
    files.find((f) => f.name.toLowerCase().endsWith('_djvu.txt')) ??
    files.find((f) => f.name.toLowerCase().endsWith('.txt'));

  return {
    pdfUrl: pdfFile
      ? `https://archive.org/download/${encodeURIComponent(identifier)}/${encodeURIComponent(pdfFile.name)}`
      : null,
    pdfFileName: pdfFile?.name ?? null,
    textUrl: txtFile
      ? `https://archive.org/download/${encodeURIComponent(identifier)}/${encodeURIComponent(txtFile.name)}`
      : null,
  };
}

function splitTextIntoRows(chunk: string): string[] {
  const normalized = chunk.replace(/\s+/g, ' ').trim();
  if (!normalized) return [];
  const sentences =
    normalized.match(/[^.!?]+[.!?]+(?:\s|$)|[^.!?]+$/g) ?? [normalized];
  const rows: string[] = [];
  let buffer = '';

  for (const raw of sentences) {
    const s = raw.trim();
    if (!s) continue;
    if (!buffer) {
      buffer = s;
    } else if (buffer.length + s.length < 185) {
      buffer = `${buffer} ${s}`;
    } else {
      rows.push(buffer);
      buffer = s;
    }
  }
  if (buffer) rows.push(buffer);
  return rows;
}

/**
 * Fetches an Internet Archive book's text directly into Inkline (CORS-friendly),
 * organizes clean pages & chapters starting from Chapter 1 / Page 1, and returns
 * a ready-to-read BookRecord with full attribution metadata.
 */
export async function importOnlineBookIntoInkline(
  item: OnlineBookResult,
  onProgress?: (pct: number, status: string) => void,
): Promise<{ book: BookRecord; pdfUrl: string | null }> {
  onProgress?.(15, 'Locating PDF and readable text...');
  const { pdfUrl, pdfFileName, textUrl } = await resolveArchiveFiles(item.identifier);

  if (!textUrl) {
    throw new Error(
      'This edition is a scanned image PDF without selectable text. You can still download the PDF directly.',
    );
  }

  onProgress?.(40, 'Downloading book text into Inkline...');
  // Fetch first ~180 KB for snappy browser parsing & clean IndexedDB storage
  const res = await fetch(textUrl, {
    headers: { Range: 'bytes=0-180000' },
  });
  if (!res.ok && res.status !== 206) {
    throw new Error('Could not download this book text. Try another edition or download the PDF.');
  }

  const rawText = await res.text();
  onProgress?.(75, 'Formatting pages and chapters...');

  // Clean OCR artifacts and split into reading pages (~1,350 chars per page)
  const cleanedLines = rawText
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !/^\d+$/.test(line));

  const joined = cleanedLines.join(' ').replace(/\s{2,}/g, ' ').trim();
  if (joined.length < 120) {
    throw new Error('This edition has too little readable text. Try another search result.');
  }

  const maxChars = Math.min(joined.length, 65000);
  const usable = joined.slice(0, maxChars);
  const allRows = splitTextIntoRows(usable);

  const rowsPerPage = 7;
  const pages: BookPage[] = [];
  for (let i = 0; i < allRows.length; i += rowsPerPage) {
    pages.push({
      pageNumber: pages.length + 1,
      rows: allRows.slice(i, i + rowsPerPage),
    });
  }

  const pagesPerChapter = pages.length <= 6 ? 2 : 4;
  const headingRx =
    /^(?:CHAPTER|BOOK|PART|LETTER|PROLOGUE|EPILOGUE|PREFACE|INTRODUCTION|ACT|SCENE)\s+(?:[IVXLCDM]+|\d+|ONE|TWO|THREE|FOUR|FIVE|SIX|SEVEN|EIGHT|NINE|TEN|ELEVEN|TWELVE)?[:.\s—–-]*[^.]{0,55}/i;

  const chapters: BookChapter[] = [];
  let pendingStartIdx = 0;
  let pendingTitle = 'Opening';

  const flushChapter = (endIdxExclusive: number, title: string) => {
    const chPages = pages.slice(pendingStartIdx, endIdxExclusive);
    if (chPages.length === 0) return;
    chapters.push({
      index: chapters.length,
      title: sanitizeString(title, FIELD_LIMITS.CHAPTER_TITLE_MAX),
      startPage: chPages[0].pageNumber,
      endPage: chPages[chPages.length - 1].pageNumber,
      pages: chPages,
    });
  };

  for (let i = 0; i < pages.length; i++) {
    const sample = pages[i].rows.slice(0, 2).join(' ');
    const match = sample.match(headingRx);
    if (match && match[0].trim().length >= 4 && i > pendingStartIdx) {
      flushChapter(i, pendingTitle);
      pendingStartIdx = i;
      pendingTitle = match[0].replace(/\s+/g, ' ').trim();
    } else if (i === 0 && match && match[0].trim().length >= 4) {
      pendingTitle = match[0].replace(/\s+/g, ' ').trim();
    } else if (i - pendingStartIdx >= pagesPerChapter * 2 && !sample.match(headingRx)) {
      flushChapter(i, pendingTitle);
      pendingStartIdx = i;
      pendingTitle = `Section ${chapters.length + 1} · Pages ${pages[i].pageNumber}–${pages[Math.min(pages.length - 1, i + pagesPerChapter - 1)].pageNumber}`;
    }
  }
  flushChapter(pages.length, pendingTitle);

  const nowIso = new Date().toISOString();
  const safeId = makeSafeId(`ia_${item.identifier.slice(0, 18)}`);

  const book: BookRecord = {
    id: safeId,
    title: sanitizeString(item.title, FIELD_LIMITS.TITLE_MAX),
    author: sanitizeString(item.author, FIELD_LIMITS.AUTHOR_MAX),
    publicationYear: sanitizeString(item.publicationYear, FIELD_LIMITS.YEAR_MAX),
    category: 'Online PDF Import',
    coverUrl: item.coverUrl,
    description:
      item.description ||
      `Imported from Internet Archive (${pdfFileName || item.identifier}).`,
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
    fileName: sanitizeString(
      pdfFileName || `${item.identifier}.pdf`,
      FIELD_LIMITS.FILENAME_MAX,
    ),
    chapters,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  onProgress?.(100, 'Ready to read');
  return { book, pdfUrl };
}
