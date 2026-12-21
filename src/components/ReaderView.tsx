import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Heart,
  Highlighter,
  Image as ImageIcon,
  MessageSquare,
  Minus,
  Plus,
  RotateCcw,
  Search,
  Share2,
  X,
} from 'lucide-react';
import {
  BookRecord,
  CitationStyle,
  CollectionRecord,
  HighlightColor,
  HighlightRecord,
  makeSafeId,
} from '../types';
import { formatProperQuote } from '../lib/citations';

interface ReaderViewProps {
  book: BookRecord;
  highlights: HighlightRecord[];
  collections: CollectionRecord[];
  focusRowEnabled: boolean;
  defaultCitationStyle: CitationStyle;
  onToggleFocusRow: () => void;
  onBack: () => void;
  onUpdateBookProgress: (updated: BookRecord) => void;
  onSaveHighlight: (highlight: HighlightRecord) => void;
  onOpenStudio: (highlight: HighlightRecord) => void;
}

const HIGHLIGHT_STYLES: Record<HighlightColor, { label: string; rowClass: string; swatch: string }> = {
  amber: {
    label: 'Amber',
    rowClass: 'bg-[#FEF3C7]/85 dark:bg-[#4A3B12]/70',
    swatch: 'bg-amber-300',
  },
  sage: {
    label: 'Sage',
    rowClass: 'bg-[#DCFCE7]/85 dark:bg-[#173E27]/70',
    swatch: 'bg-emerald-300',
  },
  sky: {
    label: 'Sky',
    rowClass: 'bg-[#E0F2FE]/85 dark:bg-[#12334C]/70',
    swatch: 'bg-sky-300',
  },
  rose: {
    label: 'Rose',
    rowClass: 'bg-[#FFE4E6]/85 dark:bg-[#4C1A24]/70',
    swatch: 'bg-rose-300',
  },
};

export const ReaderView: React.FC<ReaderViewProps> = ({
  book,
  highlights,
  collections,
  focusRowEnabled,
  defaultCitationStyle,
  onToggleFocusRow,
  onBack,
  onUpdateBookProgress,
  onSaveHighlight,
  onOpenStudio,
}) => {
  // Resume right at saved bookmark location on open
  const [chapterIdx, setChapterIdx] = useState(
    Math.min(book.bookmarkChapterIndex, Math.max(0, book.chapters.length - 1)),
  );
  const currentChapter = book.chapters[chapterIdx] ?? book.chapters[0];

  const findPageIdxInChapter = (chIdx: number, targetPageNum: number) => {
    const ch = book.chapters[chIdx];
    if (!ch) return 0;
    const found = ch.pages.findIndex((p) => p.pageNumber === targetPageNum);
    return found >= 0 ? found : 0;
  };

  const [pageIdx, setPageIdx] = useState(() =>
    findPageIdxInChapter(chapterIdx, book.bookmarkPage),
  );
  const [activeRow, setActiveRow] = useState<number | null>(book.bookmarkRowIndex);
  const [fontSize, setFontSize] = useState<number>(18);
  const [showChaptersDrawer, setShowChaptersDrawer] = useState(false);
  const [chapterSearch, setChapterSearch] = useState('');
  const [pageViewMode, setPageViewMode] = useState<'both' | 'image' | 'text'>('both');
  const [bookmarkToast, setBookmarkToast] = useState('');

  // Side note / highlight drawer state
  const [selectedRowForAction, setSelectedRowForAction] = useState<{
    rowIndex: number;
    text: string;
  } | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [colorDraft, setColorDraft] = useState<HighlightColor>('amber');
  const [favoriteDraft, setFavoriteDraft] = useState(false);
  const [collectionIdsDraft, setCollectionIdsDraft] = useState<string[]>([]);

  useEffect(() => {
    const targetCh = Math.min(book.bookmarkChapterIndex, Math.max(0, book.chapters.length - 1));
    setChapterIdx(targetCh);
    setPageIdx(findPageIdxInChapter(targetCh, book.bookmarkPage));
    setActiveRow(book.bookmarkRowIndex);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [book.id]);

  const currentPage = currentChapter?.pages[pageIdx] ?? currentChapter?.pages[0];
  const hasPageImage = Boolean(currentPage?.imageDataUrl);
  const isImageOnlyPage = Boolean(currentPage?.isImageOnly && hasPageImage);
  const effectiveViewMode: 'both' | 'image' | 'text' = isImageOnlyPage
    ? 'image'
    : hasPageImage
      ? pageViewMode
      : 'text';

  const filteredChapters = useMemo(() => {
    const q = chapterSearch.trim().toLowerCase();
    if (!q) return book.chapters;
    return book.chapters.filter(
      (ch) =>
        ch.title.toLowerCase().includes(q) ||
        String(ch.startPage).includes(q) ||
        String(ch.endPage).includes(q),
    );
  }, [book.chapters, chapterSearch]);

  const bookHighlightsForPage = useMemo(() => {
    return highlights.filter(
      (h) => h.bookId === book.id && h.pageNumber === currentPage?.pageNumber,
    );
  }, [highlights, book.id, currentPage?.pageNumber]);

  const findHighlightForRow = (rowIndex: number) =>
    bookHighlightsForPage.find((h) => h.rowIndex === rowIndex);

  const chapterProgressPct = Math.round(
    (book.completedChapters / Math.max(1, book.totalChapters)) * 100,
  );
  const isChapterMarkedDone = chapterIdx < book.completedChapters;

  const goToChapter = (newChIdx: number, newPageIdx = 0) => {
    const boundedCh = Math.max(0, Math.min(book.chapters.length - 1, newChIdx));
    const ch = book.chapters[boundedCh];
    const boundedP = Math.max(0, Math.min(ch.pages.length - 1, newPageIdx));
    const pNum = ch.pages[boundedP].pageNumber;

    setChapterIdx(boundedCh);
    setPageIdx(boundedP);
    setActiveRow(null);
    setShowChaptersDrawer(false);
    setChapterSearch('');

    onUpdateBookProgress({
      ...book,
      currentChapterIndex: boundedCh,
      currentPage: pNum,
    });

    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    requestAnimationFrame(() => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  };

  const handleNextPage = () => {
    if (pageIdx < currentChapter.pages.length - 1) {
      goToChapter(chapterIdx, pageIdx + 1);
    } else if (chapterIdx < book.chapters.length - 1) {
      goToChapter(chapterIdx + 1, 0);
    }
  };

  const handlePrevPage = () => {
    if (pageIdx > 0) {
      goToChapter(chapterIdx, pageIdx - 1);
    } else if (chapterIdx > 0) {
      const prevCh = book.chapters[chapterIdx - 1];
      goToChapter(chapterIdx - 1, prevCh.pages.length - 1);
    }
  };

  const handleSaveBookmark = () => {
    const pNum = currentPage?.pageNumber ?? 1;
    const rIdx = activeRow ?? 0;
    onUpdateBookProgress({
      ...book,
      currentPage: pNum,
      currentChapterIndex: chapterIdx,
      bookmarkPage: pNum,
      bookmarkChapterIndex: chapterIdx,
      bookmarkRowIndex: rIdx,
    });
    setBookmarkToast(`Bookmarked page ${pNum}, row ${rIdx + 1}`);
    setTimeout(() => setBookmarkToast(''), 2500);
  };

  const handleToggleChapterComplete = () => {
    const nextCompleted = isChapterMarkedDone
      ? Math.max(0, chapterIdx)
      : Math.max(book.completedChapters, chapterIdx + 1);
    const bounded = Math.min(book.totalChapters, nextCompleted);
    onUpdateBookProgress({
      ...book,
      completedChapters: bounded,
      status: bounded >= book.totalChapters ? 'completed' : 'reading',
      currentPage: currentPage?.pageNumber ?? book.currentPage,
      currentChapterIndex: chapterIdx,
    });
  };

  const handleRestartBook = () => {
    setChapterIdx(0);
    setPageIdx(0);
    setActiveRow(0);
    onUpdateBookProgress({
      ...book,
      completedChapters: 0,
      status: 'reading',
      currentPage: 1,
      currentChapterIndex: 0,
      bookmarkPage: 1,
      bookmarkChapterIndex: 0,
      bookmarkRowIndex: 0,
    });
    setBookmarkToast('Reset to Chapter 1, Page 1');
    setTimeout(() => setBookmarkToast(''), 2500);
  };

  const openActionForRow = (rowIndex: number, text: string) => {
    setActiveRow(rowIndex);
    const existing = findHighlightForRow(rowIndex);
    setSelectedRowForAction({ rowIndex, text });
    setNoteDraft(existing?.noteText ?? '');
    setColorDraft(existing?.highlightColor ?? 'amber');
    setFavoriteDraft(existing?.isFavorite ?? false);
    setCollectionIdsDraft(existing?.collectionIds ?? []);
  };

  const commitHighlight = (launchStudio = false) => {
    if (!selectedRowForAction || !currentPage) return;
    const existing = findHighlightForRow(selectedRowForAction.rowIndex);
    const nowIso = new Date().toISOString();
    const record: HighlightRecord = {
      id: existing?.id ?? makeSafeId('hl'),
      bookId: book.id,
      bookTitle: book.title,
      bookAuthor: book.author,
      publicationYear: book.publicationYear,
      chapterTitle: currentChapter.title,
      pageNumber: currentPage.pageNumber,
      rowIndex: selectedRowForAction.rowIndex,
      quoteText: selectedRowForAction.text,
      noteText: noteDraft.trim(),
      highlightColor: colorDraft,
      isFavorite: favoriteDraft,
      collectionIds: collectionIdsDraft,
      citationStyle: existing?.citationStyle ?? defaultCitationStyle,
      createdAt: existing?.createdAt ?? nowIso,
      updatedAt: nowIso,
    };

    onSaveHighlight(record);
    setSelectedRowForAction(null);
    if (launchStudio) {
      onOpenStudio(record);
    }
  };

  const toggleCollectionSelection = (id: string) => {
    setCollectionIdsDraft((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : prev.length < 10 ? [...prev, id] : prev,
    );
  };

  const isCurrentPageBookmarked =
    book.bookmarkPage === currentPage?.pageNumber &&
    book.bookmarkChapterIndex === chapterIdx;

  return (
    <div className="space-y-6 pb-16">
      {/* Reader Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onBack}
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
            aria-label="Back to library"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h1 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50 truncate">
              {book.title}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {book.author} · {currentChapter.title}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Focus Row Highlight Toggle */}
          <button
            onClick={onToggleFocusRow}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[40px] rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
              focusRowEnabled
                ? 'bg-[#1E3A5F] text-white border-[#1E3A5F] dark:bg-[#2F5B8F] dark:border-[#2F5B8F]'
                : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
            aria-pressed={focusRowEnabled}
          >
            {focusRowEnabled ? (
              <Eye className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <EyeOff className="w-3.5 h-3.5 shrink-0" />
            )}
            Row Focus: {focusRowEnabled ? 'On' : 'Off'}
          </button>

          {/* Font size adjuster */}
          <div className="inline-flex items-center rounded-lg border border-slate-300 dark:border-slate-700 overflow-hidden">
            <button
              onClick={() => setFontSize((s) => Math.max(15, s - 1))}
              className="min-h-[38px] min-w-[36px] inline-flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Decrease text size"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="px-2 text-xs tabular-nums text-slate-600 dark:text-slate-300">
              {fontSize}px
            </span>
            <button
              onClick={() => setFontSize((s) => Math.min(24, s + 1))}
              className="min-h-[38px] min-w-[36px] inline-flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Increase text size"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Save Bookmark Button */}
          <button
            onClick={handleSaveBookmark}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Bookmark
              className={`w-3.5 h-3.5 ${
                isCurrentPageBookmarked
                  ? 'fill-[#1E3A5F] text-[#1E3A5F] dark:fill-[#EAB308] dark:text-[#EAB308]'
                  : ''
              }`}
            />
            Bookmark
          </button>

          <button
            onClick={() => setShowChaptersDrawer((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            Chapters
          </button>
        </div>
      </div>

      {/* Chapter Progress Bar */}
      <div className="rounded-xl bg-white dark:bg-[#171B22] border border-slate-200 dark:border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex-1 space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-700 dark:text-slate-200">
              Chapter Progress
            </span>
            <span className="tabular-nums text-slate-600 dark:text-slate-400">
              {book.completedChapters} of {book.totalChapters} chapters completed ({chapterProgressPct}%)
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                chapterProgressPct >= 100
                  ? 'bg-emerald-600 dark:bg-emerald-500'
                  : 'bg-[#1E3A5F] dark:bg-[#6CA0DC]'
              }`}
              style={{ width: `${chapterProgressPct}%` }}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {(book.completedChapters > 0 || book.currentPage > 1) && (
            <button
              onClick={handleRestartBook}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Start Over
            </button>
          )}
          <button
            onClick={handleToggleChapterComplete}
            className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              isChapterMarkedDone
                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                : 'border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Check className="w-3.5 h-3.5" />
            {isChapterMarkedDone ? 'Chapter Completed' : 'Mark Chapter Done'}
          </button>
        </div>
      </div>

      {bookmarkToast && (
        <div className="rounded-lg bg-[#1E3A5F] text-white px-4 py-2 text-xs font-medium inline-flex items-center gap-2">
          <Bookmark className="w-3.5 h-3.5 fill-white" />
          {bookmarkToast}
        </div>
      )}

      {/* Chapter Drawer Panel */}
      {showChaptersDrawer && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#171B22] p-4 sm:p-5 space-y-3.5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                Table of Chapters
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {book.chapters.length} chapter{book.chapters.length === 1 ? '' : 's'} · Jump directly by title or page
              </p>
            </div>
            <button
              onClick={() => setShowChaptersDrawer(false)}
              className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              aria-label="Close chapters list"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={chapterSearch}
              onChange={(e) => setChapterSearch(e.target.value)}
              placeholder="Search chapters by title or page..."
              className="w-full min-h-[40px] pl-9 pr-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0E1116] text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/40"
            />
            {chapterSearch && (
              <button
                type="button"
                onClick={() => setChapterSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                aria-label="Clear chapter search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {filteredChapters.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
              No chapters match “{chapterSearch}”.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[340px] overflow-y-auto pr-1">
              {filteredChapters.map((ch) => {
                const done = ch.index < book.completedChapters;
                const isCurrent = ch.index === chapterIdx;
                const pageRange =
                  ch.startPage === ch.endPage
                    ? `p. ${ch.startPage}`
                    : `p. ${ch.startPage}–${ch.endPage}`;
                return (
                  <button
                    key={ch.index}
                    onClick={() => goToChapter(ch.index, 0)}
                    className={`flex items-start justify-between gap-3 px-3.5 py-2.5 min-h-[44px] rounded-lg text-left text-xs transition-colors border ${
                      isCurrent
                        ? 'border-[#1E3A5F] bg-[#1E3A5F]/5 dark:border-[#6CA0DC] dark:bg-[#6CA0DC]/10 text-slate-900 dark:text-slate-50 font-medium'
                        : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <span className="leading-snug break-words">{ch.title}</span>
                    <span className="shrink-0 tabular-nums text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap pt-0.5">
                      {done ? 'Done · ' : ''}{pageRange}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Main Reading Sheet */}
      <article className="mx-auto max-w-[760px] rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#171B22] px-5 py-8 sm:px-12 sm:py-12 space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400 pb-4 border-b border-slate-100 dark:border-slate-800">
          <span className="leading-snug min-w-0 flex-1 pr-2 font-medium text-slate-700 dark:text-slate-200">
            {currentChapter.title}
          </span>
          <div className="flex items-center gap-3 shrink-0">
            {hasPageImage && !isImageOnlyPage && (
              <div
                className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden"
                role="group"
                aria-label="Page display mode"
              >
                {(
                  [
                    { id: 'both', label: 'Both' },
                    { id: 'image', label: 'Image' },
                    { id: 'text', label: 'Text' },
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setPageViewMode(mode.id)}
                    className={`px-2.5 py-1 min-h-[30px] text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                      pageViewMode === mode.id
                        ? 'bg-[#1E3A5F] text-white dark:bg-[#2F5B8F]'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            )}
            <span className="tabular-nums shrink-0 whitespace-nowrap">
              Page {currentPage?.pageNumber} of {book.totalPages}
            </span>
          </div>
        </header>

        {/* Embedded PDF Page Picture / Illustration */}
        {(effectiveViewMode === 'both' || effectiveViewMode === 'image') &&
          currentPage?.imageDataUrl && (
            <figure className="space-y-2">
              <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700 bg-white">
                <img
                  src={currentPage.imageDataUrl}
                  alt={`${book.title} — Page ${currentPage.pageNumber}`}
                  className="w-full h-auto block select-none"
                />
              </div>
              {isImageOnlyPage && (
                <figcaption className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 pt-1">
                  <span className="inline-flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 shrink-0" />
                    Illustrated or scanned page · Original PDF layout shown
                  </span>
                  <button
                    type="button"
                    onClick={handleSaveBookmark}
                    className="inline-flex items-center gap-1 text-[#1E3A5F] dark:text-[#7FB2EC] font-medium hover:underline whitespace-nowrap shrink-0"
                  >
                    <Bookmark className="w-3.5 h-3.5" />
                    Bookmark this page
                  </button>
                </figcaption>
              )}
            </figure>
          )}

        {(effectiveViewMode === 'both' || effectiveViewMode === 'text') &&
          (currentPage?.rows.length ?? 0) > 0 && (
            <>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {focusRowEnabled
                  ? 'Hover or tap any row to highlight what you are reading. Click the row to save a quote, add a side note, or share.'
                  : 'Focus row highlight is off. Tap any paragraph to highlight a quote or add a side note.'}
              </p>

              <div className="space-y-2.5 font-reader leading-[1.78] text-slate-900 dark:text-[#EEF0F4]">
                {currentPage?.rows.map((rowText, rowIdx) => {
                  const savedHl = findHighlightForRow(rowIdx);
                  const isRowFocused = focusRowEnabled && activeRow === rowIdx;
                  const isBookmarkedRow =
                    isCurrentPageBookmarked && book.bookmarkRowIndex === rowIdx;

                  const bgClass = savedHl
                    ? HIGHLIGHT_STYLES[savedHl.highlightColor].rowClass
                    : isRowFocused
                      ? 'bg-[#EEF3F9] dark:bg-[#1F2C3D]'
                      : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/30';

                  return (
                    <div
                      key={`${currentPage.pageNumber}-${rowIdx}`}
                      onMouseEnter={() => {
                        if (focusRowEnabled) setActiveRow(rowIdx);
                      }}
                      onClick={() => openActionForRow(rowIdx, rowText)}
                      onTouchStart={() => {
                        if (focusRowEnabled) setActiveRow(rowIdx);
                      }}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          openActionForRow(rowIdx, rowText);
                        }
                      }}
                      className={`reader-row relative rounded-xl px-3.5 py-2.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1E3A5F] ${bgClass}`}
                      style={{ fontSize: `${fontSize}px` }}
                    >
                      <p>{rowText}</p>
                      {(savedHl || isBookmarkedRow) && (
                        <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11px] font-sans text-slate-600 dark:text-slate-300">
                          {isBookmarkedRow && (
                            <span className="inline-flex items-center gap-1 text-[#1E3A5F] dark:text-[#EAB308]">
                              <Bookmark className="w-3 h-3 fill-current" />
                              Saved bookmark
                            </span>
                          )}
                          {savedHl && (
                            <span className="inline-flex items-center gap-1">
                              <Highlighter className="w-3 h-3" />
                              Highlighted{savedHl.noteText ? ' · Side note attached' : ''}
                            </span>
                          )}
                          {savedHl?.isFavorite && (
                            <span className="inline-flex items-center gap-1">
                              <Heart className="w-3 h-3 fill-rose-500 text-rose-500" />
                              Favorite
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}

        {/* Page Navigation Footer */}
        <footer className="pt-6 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
          <button
            onClick={handlePrevPage}
            disabled={chapterIdx === 0 && pageIdx === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            Previous
          </button>

          <span className="text-xs tabular-nums text-slate-500 dark:text-slate-400">
            p. {currentPage?.pageNumber} / {book.totalPages}
          </span>

          <button
            onClick={handleNextPage}
            disabled={
              chapterIdx === book.chapters.length - 1 &&
              pageIdx === currentChapter.pages.length - 1
            }
            className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-lg bg-[#1E3A5F] text-white text-xs font-medium hover:bg-[#162C49] disabled:opacity-40 transition-colors"
          >
            Next
            <ChevronRight className="w-4 h-4" />
          </button>
        </footer>
      </article>

      {/* Bottom Sheet / Modal for Highlighting & Side Notes */}
      {selectedRowForAction && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
          onClick={() => setSelectedRowForAction(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#171B22] p-6 space-y-5 max-h-[90vh] overflow-y-auto"
          >
            <div className="sm:hidden w-10 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto -mt-2 mb-1" />

            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-50">
                  Save Highlight & Side Note
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {book.title} · {book.author} · p. {currentPage?.pageNumber}
                </p>
              </div>
              <button
                onClick={() => setSelectedRowForAction(null)}
                className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className={`rounded-xl p-4 font-reader text-sm leading-relaxed text-slate-900 dark:text-slate-100 ${HIGHLIGHT_STYLES[colorDraft].rowClass}`}>
              {formatProperQuote(selectedRowForAction.text)}
            </div>

            {/* Highlight Color Selector */}
            <div className="space-y-2">
              <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Highlight tint
              </p>
              <div className="flex items-center gap-2">
                {(['amber', 'sage', 'sky', 'rose'] as HighlightColor[]).map((c) => (
                  <button
                    key={c}
                    onClick={() => setColorDraft(c)}
                    className={`flex items-center gap-2 px-3 py-1.5 min-h-[36px] rounded-lg text-xs border transition-colors ${
                      colorDraft === c
                        ? 'border-[#1E3A5F] bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-50 font-medium'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <span className={`w-3 h-3 rounded-full ${HIGHLIGHT_STYLES[c].swatch}`} />
                    {HIGHLIGHT_STYLES[c].label}
                  </button>
                ))}
              </div>
            </div>

            {/* Side Note Input */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300 inline-flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5" />
                Side Note (Your reflection)
              </label>
              <textarea
                rows={3}
                maxLength={1000}
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                placeholder="Write why this passage resonated with you..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0E1116] p-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/40"
              />
            </div>

            {/* Favorite & Collections */}
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => setFavoriteDraft((v) => !v)}
                className={`inline-flex items-center gap-2 px-3 py-2 min-h-[40px] rounded-lg text-xs font-medium border transition-colors ${
                  favoriteDraft
                    ? 'border-rose-300 bg-rose-50 dark:border-rose-800 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                <Heart className={`w-3.5 h-3.5 ${favoriteDraft ? 'fill-current' : ''}`} />
                {favoriteDraft ? 'Added to Favorites' : 'Mark as Favorite'}
              </button>

              {collections.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Organize into collections
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {collections.map((col) => {
                      const active = collectionIdsDraft.includes(col.id);
                      return (
                        <button
                          key={col.id}
                          type="button"
                          onClick={() => toggleCollectionSelection(col.id)}
                          className={`px-3 py-1.5 min-h-[34px] rounded-lg text-xs border transition-colors ${
                            active
                              ? 'border-[#1E3A5F] bg-[#1E3A5F] text-white'
                              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                          }`}
                        >
                          {col.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <button
                onClick={() => commitHighlight(false)}
                className="flex-1 min-h-[44px] rounded-lg bg-[#1E3A5F] text-white text-sm font-medium hover:bg-[#162C49] transition-colors"
              >
                Save Highlight
              </button>
              <button
                onClick={() => commitHighlight(true)}
                className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <Share2 className="w-4 h-4" />
                Save & Beautify
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
