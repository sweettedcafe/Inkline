import {
  BookChapter,
  BookPage,
  BookRecord,
  FIELD_LIMITS,
  HighlightRecord,
  makeSafeId,
  sanitizeString,
} from '../types';

export interface ParsedPDFResult {
  book: BookRecord;
  extractedHighlights: HighlightRecord[];
}

interface TextLine {
  y: number;
  text: string;
  maxFontSize: number;
}

interface OutlineEntry {
  title: string;
  pageNumber: number;
}

/**
 * Splits raw page text into comfortable reading rows (sentences or short paragraphs)
 * so focus-row highlighting works smoothly on both desktop hover and mobile touch.
 */
function splitIntoReadingRows(rawText: string): string[] {
  const normalized = rawText
    .replace(/\r\n/g, '\n')
    .replace(/\s{2,}/g, ' ')
    .trim();

  if (!normalized) return [];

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
 * Groups pdf.js textContent items into visual lines ordered top-to-bottom
 * while preserving the largest font height on each line for heading detection.
 */
function extractVisualLines(
  items: Array<{ str?: string; transform?: number[]; height?: number }>,
): TextLine[] {
  const lineBuckets: Array<{ y: number; items: Array<{ x: number; str: string; size: number }> }> = [];

  for (const item of items) {
    const str = typeof item.str === 'string' ? item.str : '';
    if (!str.trim()) continue;
    const transform = Array.isArray(item.transform) ? item.transform : [1, 0, 0, 12, 0, 0];
    const x = transform[4] ?? 0;
    const y = transform[5] ?? 0;
    const size = Math.max(
      Math.abs(item.height ?? 0),
      Math.hypot(transform[0] ?? 0, transform[1] ?? 0),
      Math.abs(transform[3] ?? 0),
    );

    const match = lineBuckets.find((b) => Math.abs(b.y - y) <= 4);
    if (match) {
      match.items.push({ x, str, size });
    } else {
      lineBuckets.push({ y, items: [{ x, str, size }] });
    }
  }

  return lineBuckets
    .sort((a, b) => b.y - a.y)
    .map((bucket) => {
      const ordered = bucket.items.sort((a, b) => a.x - b.x);
      const text = ordered
        .map((i) => i.str)
        .join(' ')
        .replace(/\s{2,}/g, ' ')
        .trim();
      const maxFontSize = ordered.reduce((m, i) => Math.max(m, i.size), 0);
      return { y: bucket.y, text, maxFontSize };
    })
    .filter((l) => l.text.length > 0);
}

const CHAPTER_KEYWORD_REGEX =
  /^(?:chapter|part|book|section|act|scene|letter|verse|unit|lesson|module|appendix)\s+(?:[ivxlcdm]+|\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty)\b[:.\s—–-]*(.*)$/i;

const STANDALONE_HEADING_REGEX =
  /^(?:prologue|epilogue|preface|foreword|introduction|acknowledgements|acknowledgments|afterword|conclusion|dedication|table of contents|contents|glossary|bibliography|index|notes)$/i;

const NUMBERED_HEADING_REGEX =
  /^(?:[IVXLCDM]{1,5}\.|[0-9]{1,3}\.)\s+[A-Z][^\n]{2,72}$/;

/**
 * Recursively resolves PDF Bookmark Outline entries to exact 1-based page numbers.
 */
async function extractPdfOutlineChapters(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  pdfDoc: any,
  maxPage: number,
): Promise<OutlineEntry[]> {
  try {
    const outline = await pdfDoc.getOutline();
    if (!Array.isArray(outline) || outline.length === 0) return [];

    const collected: OutlineEntry[] = [];

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const walk = async (nodes: any[]) => {
      for (const node of nodes) {
        if (collected.length >= 120) return;
        const rawTitle = typeof node?.title === 'string' ? node.title.replace(/\s+/g, ' ').trim() : '';
        let pageNumber: number | null = null;

        try {
          let dest = node?.dest;
          if (typeof dest === 'string') {
            dest = await pdfDoc.getDestination(dest);
          }
          if (Array.isArray(dest) && dest[0]) {
            const pageIndex = await pdfDoc.getPageIndex(dest[0]);
            if (typeof pageIndex === 'number' && pageIndex >= 0) {
              pageNumber = pageIndex + 1;
            }
          }
        } catch {
          // Skip unresolvable outline destination
        }

        if (rawTitle && pageNumber && pageNumber >= 1 && pageNumber <= maxPage) {
          collected.push({
            title: sanitizeString(rawTitle, FIELD_LIMITS.CHAPTER_TITLE_MAX),
            pageNumber,
          });
        }

        // Only descend one level for nested part -> chapter hierarchies
        if (Array.isArray(node?.items) && node.items.length > 0) {
          await walk(node.items);
        }
      }
    };

    await walk(outline);

    // Sort by page number and deduplicate identical pages (preferring deeper/more descriptive title)
    collected.sort((a, b) => a.pageNumber - b.pageNumber);
    const deduped: OutlineEntry[] = [];
    for (const entry of collected) {
      const last = deduped[deduped.length - 1];
      if (!last || last.pageNumber !== entry.pageNumber) {
        deduped.push(entry);
      } else if (entry.title.length > last.title.length) {
        deduped[deduped.length - 1] = entry;
      }
    }
    return deduped;
  } catch {
    return [];
  }
}

/**
 * Fallback heading detector using both chapter patterns and median font-size ratio.
 */
function detectHeadingsFromLines(pagesLines: Array<{ pageNumber: number; lines: TextLine[] }>): OutlineEntry[] {
  const allSizes: number[] = [];
  for (const p of pagesLines) {
    for (const l of p.lines) {
      if (l.text.length >= 25 && l.maxFontSize > 4) {
        allSizes.push(l.maxFontSize);
      }
    }
  }
  allSizes.sort((a, b) => a - b);
  const medianFont = allSizes.length > 0 ? allSizes[Math.floor(allSizes.length / 2)] : 12;

  const detected: OutlineEntry[] = [];

  for (const pageData of pagesLines) {
    const topLines = pageData.lines.slice(0, 6);
    for (let idx = 0; idx < topLines.length; idx++) {
      const line = topLines[idx];
      const text = line.text.trim();
      if (text.length < 2 || text.length > 95) continue;
      // Skip pure page numbers or running headers that end in long prose
      if (/^\d+$/.test(text)) continue;

      const isKeyword = CHAPTER_KEYWORD_REGEX.test(text);
      const isStandalone = STANDALONE_HEADING_REGEX.test(text);
      const isNumbered = NUMBERED_HEADING_REGEX.test(text) && line.maxFontSize >= medianFont * 1.12;
      const isLargeTitle =
        idx <= 2 &&
        line.maxFontSize >= medianFont * 1.32 &&
        text.length <= 70 &&
        !/[.!?]$/.test(text) &&
        !/^(page\s+\d+|www\.|http)/i.test(text);

      if (isKeyword || isStandalone || isNumbered || isLargeTitle) {
        let title = text;
        // Combine wrapped subtitle line directly beneath e.g. "CHAPTER 1" + "The First Dawn"
        const nextLine = topLines[idx + 1];
        if (
          isKeyword &&
          nextLine &&
          nextLine.text.length >= 3 &&
          nextLine.text.length <= 65 &&
          !/[.!?]$/.test(nextLine.text) &&
          nextLine.maxFontSize >= medianFont * 1.05 &&
          !CHAPTER_KEYWORD_REGEX.test(nextLine.text) &&
          text.split(/\s+/).length <= 3
        ) {
          title = `${text}: ${nextLine.text.trim()}`;
        }

        const cleanTitle = sanitizeString(title, FIELD_LIMITS.CHAPTER_TITLE_MAX);
        const last = detected[detected.length - 1];
        if (!last || pageData.pageNumber > last.pageNumber) {
          detected.push({ title: cleanTitle, pageNumber: pageData.pageNumber });
        }
        break; // At most one primary chapter start per page
      }
    }
  }

  return detected;
}

/**
 * Checks the PDF operator list to detect whether a page contains any embedded
 * picture, illustration, photo, or vector-masked image.
 */
async function pageContainsImages(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  page: any,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  OPS: any,
): Promise<boolean> {
  try {
    const opList = await page.getOperatorList();
    const imageOps = new Set<number>(
      [
        OPS?.paintImageXObject,
        OPS?.paintInlineImageXObject,
        OPS?.paintImageXObjectRepeat,
        OPS?.paintImageMaskXObject,
        OPS?.paintImageMaskXObjectGroup,
        OPS?.paintImageMaskXObjectRepeat,
        OPS?.paintSolidColorImageMask,
        OPS?.paintJpegXObject,
      ].filter((v): v is number => typeof v === 'number'),
    );

    const fnArray = opList?.fnArray ?? [];
    for (let i = 0; i < fnArray.length; i++) {
      if (imageOps.has(fnArray[i])) {
        return true;
      }
    }
    return false;
  } catch {
    return false;
  }
}

/**
 * Renders a PDF page (preserving all photos, illustrations, diagrams, and layout)
 * to a compact JPEG data URL stored strictly in local IndexedDB.
 */
async function renderPageToDataUrl(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  page: any,
  targetWidth = 920,
  quality = 0.78,
): Promise<string | undefined> {
  try {
    const baseViewport = page.getViewport({ scale: 1 });
    if (!baseViewport?.width || !baseViewport?.height) return undefined;
    const scale = Math.min(2, Math.max(0.5, targetWidth / baseViewport.width));
    const viewport = page.getViewport({ scale });

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({
      canvas,
      viewport,
    }).promise;

    return canvas.toDataURL('image/jpeg', quality);
  } catch (err) {
    console.warn('Could not render PDF page image:', err);
    return undefined;
  }
}

function buildChaptersFromEntries(
  pages: BookPage[],
  entries: OutlineEntry[],
): BookChapter[] {
  if (entries.length === 0) {
    // Fallback grouping only when neither outline nor headings are present
    const chapters: BookChapter[] = [];
    const pagesPerChapter = pages.length <= 8 ? Math.max(1, Math.ceil(pages.length / 2)) : 5;
    for (let i = 0; i < pages.length; i += pagesPerChapter) {
      const chunk = pages.slice(i, i + pagesPerChapter);
      chapters.push({
        index: chapters.length,
        title: `Section ${chapters.length + 1} · Pages ${chunk[0].pageNumber}–${chunk[chunk.length - 1].pageNumber}`,
        startPage: chunk[0].pageNumber,
        endPage: chunk[chunk.length - 1].pageNumber,
        pages: chunk,
      });
    }
    return chapters;
  }

  const chapters: BookChapter[] = [];

  // Preserve front matter / cover pages before the first detected chapter
  if (entries[0].pageNumber > 1) {
    const frontPages = pages.filter((p) => p.pageNumber < entries[0].pageNumber);
    if (frontPages.length > 0) {
      chapters.push({
        index: 0,
        title: frontPages.length === 1 ? 'Cover & Opening' : 'Front Matter & Cover',
        startPage: frontPages[0].pageNumber,
        endPage: frontPages[frontPages.length - 1].pageNumber,
        pages: frontPages,
      });
    }
  }

  for (let i = 0; i < entries.length; i++) {
    const startPage = entries[i].pageNumber;
    const endPage =
      i + 1 < entries.length
        ? Math.max(startPage, entries[i + 1].pageNumber - 1)
        : pages[pages.length - 1].pageNumber;
    const chPages = pages.filter((p) => p.pageNumber >= startPage && p.pageNumber <= endPage);
    if (chPages.length === 0) continue;

    chapters.push({
      index: chapters.length,
      title: entries[i].title,
      startPage: chPages[0].pageNumber,
      endPage: chPages[chPages.length - 1].pageNumber,
      pages: chPages,
    });
  }

  return chapters.length > 0
    ? chapters
    : [
        {
          index: 0,
          title: 'Full Book',
          startPage: pages[0]?.pageNumber ?? 1,
          endPage: pages[pages.length - 1]?.pageNumber ?? 1,
          pages,
        },
      ];
}

function findChapterTitleForPage(chapters: BookChapter[], pageNumber: number): string {
  const found = chapters.find(
    (ch) => pageNumber >= ch.startPage && pageNumber <= ch.endPage,
  );
  return found?.title ?? `Page ${pageNumber}`;
}

/**
 * Parses an uploaded PDF completely on-device using pdfjs-dist so raw book files
 * never leave the reader's device (RA 10173 data minimization compliance).
 *
 * Enhancements:
 * - Renders actual PDF pictures, illustrations, covers, and scanned pages into the reader.
 * - Extracts genuine chapter titles via native PDF Outline/TOC first, then font-size heading detection.
 * - Pulls embedded PDF Highlight/Underline/Text annotations automatically.
 */
export async function parsePdfFileLocally(
  file: File,
  onProgress?: (pct: number, status: string) => void,
): Promise<ParsedPDFResult> {
  onProgress?.(5, 'Loading PDF reader engine...');

  const pdfjsLib = await import('pdfjs-dist');
  pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.mjs',
    import.meta.url,
  ).toString();

  const arrayBuffer = await file.arrayBuffer();
  onProgress?.(12, 'Reading PDF structure & chapters...');

  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const pdfDoc = await loadingTask.promise;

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
  const pagesLines: Array<{ pageNumber: number; lines: TextLine[] }> = [];
  const bookId = makeSafeId('pdf');
  const rawHighlights: Array<Omit<HighlightRecord, 'chapterTitle'>> = [];
  const nowIso = new Date().toISOString();

  // Render at most 55 image-containing pages to keep local IndexedDB snappy & compact
  let renderedImagesCount = 0;
  const maxRenderedImages = 55;

  for (let p = 1; p <= maxPagesToParse; p++) {
    const pct = 14 + Math.round((p / maxPagesToParse) * 76);
    onProgress?.(pct, `Extracting text, images & headings (${p}/${maxPagesToParse})...`);

    const page = await pdfDoc.getPage(p);
    const textContent = await page.getTextContent();

    const visualLines = extractVisualLines(
      textContent.items as Array<{ str?: string; transform?: number[]; height?: number }>,
    );
    pagesLines.push({ pageNumber: p, lines: visualLines });

    const textItems = textContent.items
      .map((item) => ('str' in item ? item.str : ''))
      .join(' ');

    const rows = splitIntoReadingRows(textItems);
    const isLowText = rows.length === 0 || textItems.trim().length < 70;
    const detectedImages = await pageContainsImages(page, pdfjsLib.OPS);

    // Always render Page 1 (cover), any page containing pictures/illustrations, or scanned pages
    let imageDataUrl: string | undefined;
    if (
      (p === 1 || detectedImages || isLowText) &&
      renderedImagesCount < maxRenderedImages
    ) {
      imageDataUrl = await renderPageToDataUrl(page, p === 1 ? 820 : 920, 0.78);
      if (imageDataUrl) renderedImagesCount += 1;
    }

    pages.push({
      pageNumber: p,
      rows:
        rows.length > 0
          ? rows
          : imageDataUrl
            ? []
            : ['(This page contains no selectable text.)'],
      imageDataUrl,
      hasImages: Boolean(detectedImages || imageDataUrl),
      isImageOnly: rows.length === 0 && Boolean(imageDataUrl),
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
          rawHighlights.push({
            id: makeSafeId('hl'),
            bookId,
            bookTitle: sanitizeString(metaTitle, FIELD_LIMITS.TITLE_MAX),
            bookAuthor: sanitizeString(metaAuthor, FIELD_LIMITS.AUTHOR_MAX),
            publicationYear: sanitizeString(metaYear, FIELD_LIMITS.YEAR_MAX),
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

  onProgress?.(94, 'Building chapter lookup from book titles...');

  // Strategy 1: Native PDF Outline / Bookmarks
  let chapterEntries = await extractPdfOutlineChapters(pdfDoc, maxPagesToParse);
  // Strategy 2: Font-size & keyword heading detection when outline is absent or sparse
  if (chapterEntries.length < 2) {
    const detected = detectHeadingsFromLines(pagesLines);
    if (detected.length >= 2) {
      chapterEntries = detected;
    } else if (detected.length === 1 && chapterEntries.length === 0) {
      chapterEntries = detected;
    }
  }

  const chapters = buildChaptersFromEntries(pages, chapterEntries);

  const extractedHighlights: HighlightRecord[] = rawHighlights.map((hl) => ({
    ...hl,
    chapterTitle: findChapterTitleForPage(chapters, hl.pageNumber),
  }));

  const coverUrl = pages[0]?.imageDataUrl;
  const imagePagesCount = pages.filter((p) => Boolean(p.imageDataUrl)).length;

  const book: BookRecord = {
    id: bookId,
    title: sanitizeString(metaTitle || 'Uploaded PDF', FIELD_LIMITS.TITLE_MAX),
    author: sanitizeString(metaAuthor || 'Unknown Author', FIELD_LIMITS.AUTHOR_MAX),
    publicationYear: sanitizeString(metaYear, FIELD_LIMITS.YEAR_MAX),
    category: 'Uploaded PDF',
    coverUrl,
    description: `Locally imported from ${file.name} (${pdfDoc.numPages} page${pdfDoc.numPages === 1 ? '' : 's'}, ${chapters.length} chapter${chapters.length === 1 ? '' : 's'}${imagePagesCount > 0 ? `, ${imagePagesCount} illustrated page${imagePagesCount === 1 ? '' : 's'}` : ''}).`,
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
