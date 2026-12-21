import React from 'react';
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  CheckCircle2,
  Highlighter,
  Plus,
  Quote,
  Upload,
} from 'lucide-react';
import { BookRecord, HighlightRecord } from '../types';
import { formatAttributionLine, formatProperQuote } from '../lib/citations';
import { PWAInstallButton } from './PWAInstallButton';

interface DashboardViewProps {
  books: BookRecord[];
  highlights: HighlightRecord[];
  userName: string | null;
  streakDays: number;
  onOpenBook: (bookId: string) => void;
  onOpenUpload: () => void;
  onOpenStudio: (highlight: HighlightRecord) => void;
  onNavigateHighlights: () => void;
  onNavigateLibrary: () => void;
}

const CoverImage: React.FC<{ book: BookRecord; className?: string }> = ({
  book,
  className = '',
}) => {
  if (book.coverUrl) {
    return (
      <img
        src={book.coverUrl}
        alt={`Cover of ${book.title}`}
        referrerPolicy="no-referrer"
        className={`object-cover ${className}`}
      />
    );
  }
  return (
    <div
      className={`flex flex-col justify-between p-4 bg-gradient-to-br from-[#1E3A5F] to-[#0F1E33] text-white ${className}`}
    >
      <BookOpen className="w-5 h-5 opacity-75" />
      <div>
        <p className="font-display text-sm font-semibold leading-tight line-clamp-2">
          {book.title}
        </p>
        <p className="mt-1 text-[11px] text-white/75 truncate">{book.author}</p>
      </div>
    </div>
  );
};

export const DashboardView: React.FC<DashboardViewProps> = ({
  books,
  highlights,
  userName,
  streakDays,
  onOpenBook,
  onOpenUpload,
  onOpenStudio,
  onNavigateHighlights,
  onNavigateLibrary,
}) => {
  const currentlyReading = books.filter((b) => b.status === 'reading');
  const completedBooks = books.filter((b) => b.status === 'completed');
  const totalChaptersCompleted = books.reduce((sum, b) => sum + b.completedChapters, 0);
  const totalChaptersAll = Math.max(
    1,
    books.reduce((sum, b) => sum + b.totalChapters, 0),
  );
  const overallChapterPct = Math.round((totalChaptersCompleted / totalChaptersAll) * 100);
  const favoriteHighlights = highlights.filter((h) => h.isFavorite);
  const featuredBook = currentlyReading[0] ?? books[0];
  const featuredHighlight = favoriteHighlights[0] ?? highlights[0];

  const greeting = userName ? `Welcome back, ${userName.split(' ')[0]}` : 'Your reading desk';

  // Per-book chapter & highlight bars for simple clean activity summary
  const maxHighlightCount = Math.max(
    1,
    ...books.map((b) => highlights.filter((h) => h.bookId === b.id).length),
  );

  return (
    <div className="space-y-10 pb-10">
      {/* Editorial Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-between gap-6">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Personal Reading Archive · {currentlyReading.length} active · {completedBooks.length} finished
            </p>
            <h1 className="mt-2 font-display text-[clamp(2rem,3.6vw,3.1rem)] leading-[1.12] font-semibold tracking-tight text-slate-900 dark:text-slate-50 text-balance">
              {greeting}. Pick up right where your ribbon rests.
            </h1>
            <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-slate-600 dark:text-slate-300">
              Read curated classics or import your own PDFs privately on-device. Highlight passages with focus-row tracking, save side notes, and share properly cited quote cards.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {featuredBook && (
              <button
                onClick={() => onOpenBook(featuredBook.id)}
                className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-lg bg-[#1E3A5F] text-white text-sm font-medium hover:bg-[#162C49] transition-colors whitespace-nowrap shrink-0"
              >
                <BookOpen className="w-4 h-4 shrink-0" />
                {featuredBook.completedChapters > 0 || featuredBook.currentPage > 1
                  ? `Resume ${featuredBook.title.split(':')[0]}`
                  : `Read ${featuredBook.title.split(':')[0]}`}
              </button>
            )}
            <button
              onClick={onOpenUpload}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors whitespace-nowrap shrink-0"
            >
              <Upload className="w-4 h-4 shrink-0" />
              Upload PDF Book
            </button>
            <PWAInstallButton label="Install App" />
          </div>
        </div>

        {/* Active Book Spotlight Card */}
        {featuredBook && (
          <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#171B22] p-5 flex gap-5 items-stretch">
            <button
              onClick={() => onOpenBook(featuredBook.id)}
              className="w-28 sm:w-32 shrink-0 rounded-xl overflow-hidden border border-slate-200/80 dark:border-slate-700/60 focus-visible:outline-2 focus-visible:outline-[#1E3A5F]"
              aria-label={`Open ${featuredBook.title}`}
            >
              <CoverImage book={featuredBook} className="w-full h-full min-h-[168px]" />
            </button>
            <div className="flex flex-col justify-between min-w-0 flex-1">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {featuredBook.category} · {featuredBook.publicationYear}
                </p>
                <h2 className="mt-1 font-display text-xl font-semibold text-slate-900 dark:text-slate-50 truncate">
                  {featuredBook.title}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 truncate">
                  {featuredBook.author}
                </p>
                <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
                  <Bookmark className="w-3.5 h-3.5 text-[#1E3A5F] dark:text-[#6CA0DC] shrink-0" />
                  <span className="tabular-nums">
                    Bookmark saved on p. {featuredBook.bookmarkPage} · Ch. {featuredBook.bookmarkChapterIndex + 1}
                  </span>
                </p>
              </div>

              <div className="mt-4 space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                  <span>Chapter progress</span>
                  <span className="font-medium tabular-nums text-slate-900 dark:text-slate-100">
                    {featuredBook.completedChapters} / {featuredBook.totalChapters} chapters
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#1E3A5F] dark:bg-[#6CA0DC]"
                    style={{
                      width: `${Math.round(
                        (featuredBook.completedChapters / Math.max(1, featuredBook.totalChapters)) * 100,
                      )}%`,
                    }}
                  />
                </div>
                <button
                  onClick={() => onOpenBook(featuredBook.id)}
                  className="pt-1 inline-flex items-center gap-1 text-xs font-medium text-[#1E3A5F] dark:text-[#7FB2EC] hover:underline"
                >
                  Open reader <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Reading Statistics Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 border-y border-slate-200 dark:border-slate-800 py-6">
        <div className="space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400">Books Reading / Done</p>
          <p className="font-display text-2xl sm:text-3xl font-semibold tabular-nums text-slate-900 dark:text-slate-50">
            {currentlyReading.length} / {completedBooks.length}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {books.length} total in library
          </p>
        </div>

        <div className="space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400">Chapters Completed</p>
          <p className="font-display text-2xl sm:text-3xl font-semibold tabular-nums text-slate-900 dark:text-slate-50">
            {totalChaptersCompleted}
            <span className="text-base font-normal text-slate-400 dark:text-slate-500">
              {' '}
              / {totalChaptersAll}
            </span>
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {overallChapterPct}% overall completion
          </p>
        </div>

        <div className="space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400">Saved Highlights</p>
          <p className="font-display text-2xl sm:text-3xl font-semibold tabular-nums text-slate-900 dark:text-slate-50">
            {highlights.length}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {favoriteHighlights.length} marked favorite
          </p>
        </div>

        <div className="space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400">Reading Streak</p>
          <p className="font-display text-2xl sm:text-3xl font-semibold tabular-nums text-slate-900 dark:text-slate-50">
            {streakDays} {streakDays === 1 ? 'day' : 'days'}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">Keep turning one chapter daily</p>
        </div>
      </section>

      {/* Main Content Split: Currently Reading + Highlights Activity */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-50">
              Currently Reading & Completed
            </h2>
            <button
              onClick={onNavigateLibrary}
              className="text-xs font-medium text-[#1E3A5F] dark:text-[#7FB2EC] hover:underline whitespace-nowrap shrink-0"
            >
              View full library
            </button>
          </div>

          <div className="divide-y divide-slate-200 dark:divide-slate-800 border-t border-b border-slate-200 dark:border-slate-800">
            {books.slice(0, 5).map((book) => {
              const pct = Math.round(
                (book.completedChapters / Math.max(1, book.totalChapters)) * 100,
              );
              const isDone = book.status === 'completed';
              return (
                <button
                  key={book.id}
                  onClick={() => onOpenBook(book.id)}
                  className="w-full py-4 flex items-center gap-4 text-left hover:bg-slate-100/70 dark:hover:bg-slate-800/40 px-2 -mx-2 rounded-xl transition-colors"
                >
                  <div className="w-12 h-16 rounded-md overflow-hidden shrink-0 border border-slate-200 dark:border-slate-700/60">
                    <CoverImage book={book} className="w-full h-full" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-sm text-slate-900 dark:text-slate-50 truncate">
                        {book.title}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {book.author} · {isDone ? 'Completed' : `Page ${book.bookmarkPage} of ${book.totalPages}`}
                    </p>
                    <div className="mt-2 flex items-center gap-3">
                      <div className="h-1.5 flex-1 max-w-[180px] rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            isDone ? 'bg-emerald-600 dark:bg-emerald-500' : 'bg-[#1E3A5F] dark:bg-[#6CA0DC]'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-xs tabular-nums text-slate-600 dark:text-slate-400 shrink-0">
                        {book.completedChapters}/{book.totalChapters} ch.
                      </span>
                    </div>
                  </div>
                  <span className="shrink-0 text-slate-400 dark:text-slate-500">
                    {isDone ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-500" />
                    ) : (
                      <ArrowRight className="w-4 h-4" />
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Column: Featured Highlight + Highlight Density Chart */}
        <div className="lg:col-span-5 space-y-8">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-50">
                Highlight to Share
              </h2>
              <button
                onClick={onNavigateHighlights}
                className="text-xs font-medium text-[#1E3A5F] dark:text-[#7FB2EC] hover:underline whitespace-nowrap shrink-0"
              >
                All quotes
              </button>
            </div>

            {featuredHighlight ? (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#171B22] p-6 space-y-4">
                <Quote className="w-5 h-5 text-[#1E3A5F] dark:text-[#6CA0DC]" />
                <p className="font-reader text-lg leading-relaxed text-slate-900 dark:text-slate-100">
                  {formatProperQuote(featuredHighlight.quoteText)}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {formatAttributionLine(featuredHighlight, featuredHighlight.citationStyle)}
                </p>
                {featuredHighlight.noteText && (
                  <p className="text-xs italic text-slate-600 dark:text-slate-300 border-t border-slate-100 dark:border-slate-800 pt-3">
                    Note: {featuredHighlight.noteText}
                  </p>
                )}
                <button
                  onClick={() => onOpenStudio(featuredHighlight)}
                  className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-lg bg-[#1E3A5F] text-white text-xs font-medium hover:bg-[#162C49] transition-colors"
                >
                  <Highlighter className="w-3.5 h-3.5" />
                  Open in Quote Studio
                </button>
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center">
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  No highlights yet. Open any book and tap a row to save your first quote.
                </p>
              </div>
            )}
          </div>

          {/* Reading Statistics Bar Breakdown */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Highlights by Book
            </h3>
            <div className="space-y-3">
              {books.slice(0, 5).map((book) => {
                const count = highlights.filter((h) => h.bookId === book.id).length;
                const widthPct = count > 0 ? Math.max(8, Math.round((count / maxHighlightCount) * 100)) : 0;
                return (
                  <div key={book.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-700 dark:text-slate-300 truncate pr-3">
                        {book.title}
                      </span>
                      <span className="tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                        {count} {count === 1 ? 'quote' : 'quotes'}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200/70 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#1E3A5F] dark:bg-[#6CA0DC] transition-all duration-300"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            <button
              onClick={onOpenUpload}
              className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
            >
              <Plus className="w-3.5 h-3.5" /> Add another PDF to your shelf
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
