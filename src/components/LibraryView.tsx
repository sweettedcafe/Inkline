import React, { useRef, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  CheckCircle2,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { BookRecord, HighlightRecord } from '../types';
import { parsePdfFileLocally } from '../lib/pdfParser';

interface LibraryViewProps {
  books: BookRecord[];
  highlights: HighlightRecord[];
  onOpenBook: (bookId: string) => void;
  onImportPdfBook: (book: BookRecord, extractedHighlights: HighlightRecord[]) => Promise<void>;
  onDeleteBook: (bookId: string) => void;
}

export const LibraryView: React.FC<LibraryViewProps> = ({
  books,
  highlights,
  onOpenBook,
  onImportPdfBook,
  onDeleteBook,
}) => {
  const [filter, setFilter] = useState<'all' | 'reading' | 'completed' | 'pdf'>('all');
  const [query, setQuery] = useState('');
  const [isParsing, setIsParsing] = useState(false);
  const [parseProgress, setParseProgress] = useState(0);
  const [parseStatus, setParseStatus] = useState('');
  const [parseError, setParseError] = useState('');
  const [importNotice, setImportNotice] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelected = async (file: File | undefined) => {
    if (!file) return;
    setParseError('');
    setImportNotice('');

    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      setParseError('Please choose a valid .pdf book file.');
      return;
    }

    if (file.size > 35 * 1024 * 1024) {
      setParseError('PDF file must be 35 MB or smaller for smooth on-device parsing.');
      return;
    }

    setIsParsing(true);
    setParseProgress(2);
    setParseStatus('Preparing file...');
    try {
      const { book, extractedHighlights } = await parsePdfFileLocally(file, (pct, status) => {
        setParseProgress(pct);
        setParseStatus(status);
      });
      await onImportPdfBook(book, extractedHighlights);
      setImportNotice(
        extractedHighlights.length > 0
          ? `Added “${book.title}” with ${extractedHighlights.length} extracted PDF highlight${extractedHighlights.length === 1 ? '' : 's'}.`
          : `Added “${book.title}” (${book.totalPages} pages, ${book.totalChapters} chapters). Open it anytime to highlight rows.`,
      );
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (err) {
      console.error(err);
      setParseError(
        'Could not parse this PDF. Please verify it is not password-protected or corrupted.',
      );
    } finally {
      setIsParsing(false);
    }
  };

  const filteredBooks = books.filter((b) => {
    if (filter === 'reading' && b.status !== 'reading') return false;
    if (filter === 'completed' && b.status !== 'completed') return false;
    if (filter === 'pdf' && b.sourceType !== 'pdf') return false;
    if (query.trim()) {
      const q = query.toLowerCase();
      return (
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-8 pb-10">
      {/* Page Title & Upload Trigger */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
            Library
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Pre-loaded public-domain books plus your locally uploaded PDFs. Full PDF files stay private on your device.
          </p>
        </div>

        <div className="shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf,.pdf"
            className="hidden"
            onChange={(e) => handleFileSelected(e.target.files?.[0])}
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={isParsing}
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg bg-[#1E3A5F] text-white text-sm font-medium hover:bg-[#162C49] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
          >
            <Upload className="w-4 h-4 shrink-0" />
            {isParsing ? 'Extracting PDF...' : 'Upload PDF Book'}
          </button>
        </div>
      </div>

      {/* Drag & Drop PDF Zone */}
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          handleFileSelected(e.dataTransfer.files?.[0]);
        }}
        className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white/70 dark:bg-[#171B22]/70 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
      >
        <div className="space-y-1">
          <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
            Drop a PDF here to parse chapters & extract embedded highlights
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Processed locally in your browser under RA 10173 data minimization. Up to 35 MB, first 120 pages indexed cleanly.
          </p>
        </div>
        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={isParsing}
          className="px-3.5 py-2 min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 transition-colors"
        >
          Browse files
        </button>
      </div>

      {/* Parse Progress / Feedback */}
      {isParsing && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#171B22] p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-200">
            <span>{parseStatus}</span>
            <span className="tabular-nums font-medium">{parseProgress}%</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-[#1E3A5F] dark:bg-[#6CA0DC] transition-all duration-200"
              style={{ width: `${parseProgress}%` }}
            />
          </div>
        </div>
      )}

      {parseError && (
        <div className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 p-4 text-xs text-rose-800 dark:text-rose-200">
          {parseError}
        </div>
      )}

      {importNotice && (
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/30 p-4 text-xs text-emerald-900 dark:text-emerald-200">
          {importNotice}
        </div>
      )}

      {/* Search & Filter Segmented Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80 overflow-x-auto max-w-full">
          {(
            [
              { id: 'all', label: 'All Books' },
              { id: 'reading', label: 'Reading' },
              { id: 'completed', label: 'Completed' },
              { id: 'pdf', label: 'Uploaded PDFs' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                filter === tab.id
                  ? 'bg-white dark:bg-[#171B22] text-slate-900 dark:text-slate-50 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search title or author..."
            className="w-full min-h-[40px] pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#171B22] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/40"
          />
        </div>
      </div>

      {/* Book Grid */}
      {filteredBooks.length === 0 ? (
        <div className="py-16 text-center rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-[#171B22]/50">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            No books match this filter yet.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredBooks.map((book) => {
            const pct = Math.round(
              (book.completedChapters / Math.max(1, book.totalChapters)) * 100,
            );
            const hlCount = highlights.filter((h) => h.bookId === book.id).length;
            const isDone = book.status === 'completed';

            return (
              <article
                key={book.id}
                className="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#171B22] overflow-hidden flex flex-col"
              >
                <button
                  onClick={() => onOpenBook(book.id)}
                  className="aspect-[4/3] w-full overflow-hidden bg-slate-100 dark:bg-slate-900 relative text-left"
                >
                  {book.coverUrl ? (
                    <img
                      src={book.coverUrl}
                      alt={`Cover of ${book.title}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col justify-between p-6 bg-gradient-to-br from-[#1E3A5F] to-[#0D1A2B] text-white">
                      <BookOpen className="w-6 h-6 opacity-80" />
                      <div>
                        <p className="font-display text-xl font-semibold leading-tight">
                          {book.title}
                        </p>
                        <p className="mt-1 text-xs text-white/75">{book.author}</p>
                      </div>
                    </div>
                  )}
                </button>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {book.category} · {book.publicationYear || 'n.d.'} · {hlCount}{' '}
                      {hlCount === 1 ? 'quote' : 'quotes'}
                    </p>
                    <h3 className="mt-1 font-display text-lg font-semibold text-slate-900 dark:text-slate-50 line-clamp-1">
                      {book.title}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300">{book.author}</p>
                    {book.description && (
                      <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400 line-clamp-2">
                        {book.description}
                      </p>
                    )}
                  </div>

                  <div className="space-y-3">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                        <span className="inline-flex items-center gap-1">
                          {isDone ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-500" />
                              Completed
                            </>
                          ) : (
                            <>
                              <Bookmark className="w-3.5 h-3.5 text-[#1E3A5F] dark:text-[#6CA0DC]" />
                              Bookmark p. {book.bookmarkPage}
                            </>
                          )}
                        </span>
                        <span className="tabular-nums font-medium text-slate-800 dark:text-slate-200">
                          {book.completedChapters} / {book.totalChapters} ch. ({pct}%)
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            isDone
                              ? 'bg-emerald-600 dark:bg-emerald-500'
                              : 'bg-[#1E3A5F] dark:bg-[#6CA0DC]'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <button
                        onClick={() => onOpenBook(book.id)}
                        className="flex-1 min-h-[40px] px-3.5 py-2 rounded-lg bg-[#1E3A5F] text-white text-xs font-medium hover:bg-[#162C49] transition-colors"
                      >
                        {isDone ? 'Read Again' : 'Continue Reading'}
                      </button>
                      {!book.isPreloaded && (
                        <button
                          onClick={() => onDeleteBook(book.id)}
                          aria-label={`Remove ${book.title}`}
                          className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
