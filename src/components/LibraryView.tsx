import React, { useRef, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  CheckCircle2,
  Download,
  Globe,
  Loader2,
  RotateCcw,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { BookRecord, HighlightRecord } from '../types';
import { parsePdfFileLocally } from '../lib/pdfParser';
import {
  importOnlineBookIntoInkline,
  OnlineBookResult,
  resolveArchiveFiles,
  searchOnlineBooks,
} from '../lib/onlineBooks';

interface LibraryViewProps {
  books: BookRecord[];
  highlights: HighlightRecord[];
  onOpenBook: (bookId: string) => void;
  onImportPdfBook: (book: BookRecord, extractedHighlights: HighlightRecord[], openImmediately?: boolean) => Promise<void>;
  onDeleteBook: (bookId: string) => void;
  onResetBookProgress: (bookId: string) => void;
  onResetCompletedBooks: () => void;
}

const SUGGESTED_TOPICS = [
  'Sherlock Holmes',
  'Jose Rizal',
  'Marcus Aurelius',
  'Jane Austen',
  'Stoicism',
  'Filipino history',
];

export const LibraryView: React.FC<LibraryViewProps> = ({
  books,
  highlights,
  onOpenBook,
  onImportPdfBook,
  onDeleteBook,
  onResetBookProgress,
  onResetCompletedBooks,
}) => {
  const [libraryMode, setLibraryMode] = useState<'shelf' | 'discover'>('shelf');
  const [filter, setFilter] = useState<'all' | 'reading' | 'completed' | 'pdf'>('all');
  const [query, setQuery] = useState('');
  const [isParsing, setIsParsing] = useState(false);
  const [parseProgress, setParseProgress] = useState(0);
  const [parseStatus, setParseStatus] = useState('');
  const [parseError, setParseError] = useState('');
  const [importNotice, setImportNotice] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Online book search & direct import state
  const [onlineQuery, setOnlineQuery] = useState('');
  const [onlineResults, setOnlineResults] = useState<OnlineBookResult[]>([]);
  const [isSearchingOnline, setIsSearchingOnline] = useState(false);
  const [hasSearchedOnline, setHasSearchedOnline] = useState(false);
  const [onlineError, setOnlineError] = useState('');
  const [importingId, setImportingId] = useState<string | null>(null);
  const [importingStatus, setImportingStatus] = useState('');
  const [downloadingPdfId, setDownloadingPdfId] = useState<string | null>(null);

  const completedCount = books.filter((b) => b.status === 'completed').length;
  const anyProgressCount = books.filter((b) => b.completedChapters > 0 || b.currentPage > 1).length;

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
      await onImportPdfBook(book, extractedHighlights, false);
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

  const runOnlineSearch = async (term: string) => {
    const cleaned = term.trim();
    if (!cleaned) return;
    setOnlineQuery(cleaned);
    setOnlineError('');
    setIsSearchingOnline(true);
    setHasSearchedOnline(true);
    try {
      const results = await searchOnlineBooks(cleaned);
      setOnlineResults(results);
    } catch (err) {
      console.error(err);
      setOnlineError('Could not search online books right now. Check your connection and try again.');
    } finally {
      setIsSearchingOnline(false);
    }
  };

  const handleImportOnlineBook = async (item: OnlineBookResult) => {
    setOnlineError('');
    setImportingId(item.identifier);
    setImportingStatus('Preparing download...');
    try {
      const { book } = await importOnlineBookIntoInkline(item, (_pct, status) => {
        setImportingStatus(status);
      });
      await onImportPdfBook(book, [], true);
    } catch (err) {
      setOnlineError(
        err instanceof Error ? err.message : 'Could not import this edition into Inkline.',
      );
    } finally {
      setImportingId(null);
      setImportingStatus('');
    }
  };

  const handleDownloadOnlinePdf = async (item: OnlineBookResult) => {
    setOnlineError('');
    setDownloadingPdfId(item.identifier);
    try {
      const { pdfUrl, pdfFileName } = await resolveArchiveFiles(item.identifier);
      if (!pdfUrl) {
        setOnlineError('No direct PDF file is listed for this edition.');
        return;
      }
      const link = document.createElement('a');
      link.href = pdfUrl;
      link.download = pdfFileName || `${item.identifier}.pdf`;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.click();
    } catch {
      setOnlineError('Could not fetch the PDF download link. Please try another edition.');
    } finally {
      setDownloadingPdfId(null);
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
      {/* Page Title & Primary Mode Switch */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
            Library
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Read your shelf from Chapter 1, upload a local PDF, or search & import free public-domain PDF books straight into Inkline.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80">
            <button
              onClick={() => setLibraryMode('shelf')}
              className={`px-3.5 py-2 min-h-[38px] text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                libraryMode === 'shelf'
                  ? 'bg-white dark:bg-[#171B22] text-slate-900 dark:text-slate-50 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              My Shelf ({books.length})
            </button>
            <button
              onClick={() => setLibraryMode('discover')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                libraryMode === 'discover'
                  ? 'bg-white dark:bg-[#171B22] text-slate-900 dark:text-slate-50 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              Find Free PDFs
            </button>
          </div>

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
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg bg-[#13294B] text-white text-sm font-medium hover:bg-[#0D1E38] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
          >
            <Upload className="w-4 h-4 shrink-0" />
            {isParsing ? 'Extracting PDF...' : 'Upload PDF'}
          </button>
        </div>
      </div>

      {/* Mode 1: Discover & Directly Import Free Books from Internet Archive */}
      {libraryMode === 'discover' && (
        <section className="space-y-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runOnlineSearch(onlineQuery);
            }}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#171B22] p-5 space-y-4"
          >
            <div>
              <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-50">
                Search & Import Free Public-Domain Books
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Powered by Internet Archive. Click <strong>Add & Read</strong> to import the book directly into Inkline and start reading from Chapter 1, or download the original PDF file.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={onlineQuery}
                  onChange={(e) => setOnlineQuery(e.target.value)}
                  placeholder="Search title, author, or topic (e.g., Sherlock Holmes, Rizal)..."
                  className="w-full min-h-[44px] pl-10 pr-4 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0E1116] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#13294B]/40"
                />
              </div>
              <button
                type="submit"
                disabled={isSearchingOnline || !onlineQuery.trim()}
                className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[#13294B] text-white text-sm font-medium hover:bg-[#0D1E38] disabled:opacity-60 inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors"
              >
                {isSearchingOnline ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Searching...
                  </>
                ) : (
                  'Search Books'
                )}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-slate-500 dark:text-slate-400">Try:</span>
              {SUGGESTED_TOPICS.map((topic) => (
                <button
                  key={topic}
                  type="button"
                  onClick={() => runOnlineSearch(topic)}
                  className="px-3 py-1.5 min-h-[32px] rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  {topic}
                </button>
              ))}
            </div>
          </form>

          {onlineError && (
            <div className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 p-4 text-xs text-rose-800 dark:text-rose-200">
              {onlineError}
            </div>
          )}

          {isSearchingOnline && (
            <div className="py-12 flex items-center justify-center gap-2 text-sm text-slate-500 dark:text-slate-400">
              <Loader2 className="w-4 h-4 animate-spin" />
              Searching Internet Archive public-domain catalog...
            </div>
          )}

          {!isSearchingOnline && hasSearchedOnline && onlineResults.length === 0 && !onlineError && (
            <div className="py-12 text-center rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 text-sm text-slate-500 dark:text-slate-400">
              No downloadable public-domain books matched “{onlineQuery}”. Try another title or author.
            </div>
          )}

          {!isSearchingOnline && onlineResults.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {onlineResults.map((item) => {
                const isImporting = importingId === item.identifier;
                const isDownloadingPdf = downloadingPdfId === item.identifier;

                return (
                  <article
                    key={item.identifier}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#171B22] p-4 flex flex-col justify-between gap-4"
                  >
                    <div className="flex gap-3.5 items-start">
                      <img
                        src={item.coverUrl}
                        alt={`Cover of ${item.title}`}
                        referrerPolicy="no-referrer"
                        className="w-16 h-24 rounded-md object-cover bg-slate-100 dark:bg-slate-800 shrink-0 border border-slate-200/80 dark:border-slate-700"
                      />
                      <div className="min-w-0 flex-1 space-y-1">
                        <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50 leading-snug line-clamp-2">
                          {item.title}
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-300 truncate">
                          {item.author}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                          {item.publicationYear || 'Classic'} ·{' '}
                          {item.downloads.toLocaleString()} downloads
                        </p>
                      </div>
                    </div>

                    <div className="space-y-2">
                      {isImporting && (
                        <p className="text-[11px] font-medium text-[#13294B] dark:text-[#7FB2EC] inline-flex items-center gap-1.5">
                          <Loader2 className="w-3 h-3 animate-spin" />
                          {importingStatus}
                        </p>
                      )}
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleImportOnlineBook(item)}
                          disabled={isImporting || Boolean(importingId)}
                          className="flex-1 min-h-[40px] px-3 py-2 rounded-lg bg-[#13294B] text-white text-xs font-medium hover:bg-[#0D1E38] disabled:opacity-60 inline-flex items-center justify-center gap-1.5 transition-colors"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          {isImporting ? 'Importing...' : 'Add & Read'}
                        </button>
                        <button
                          onClick={() => handleDownloadOnlinePdf(item)}
                          disabled={isDownloadingPdf}
                          title="Download original PDF"
                          className="min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                        >
                          {isDownloadingPdf ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Download className="w-3.5 h-3.5" />
                          )}
                          PDF
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Mode 2: Local Shelf & Uploaded PDFs */}
      {libraryMode === 'shelf' && (
        <>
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
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => setLibraryMode('discover')}
                className="px-3.5 py-2 min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap transition-colors"
              >
                Search free books
              </button>
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={isParsing}
                className="px-3.5 py-2 min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap transition-colors"
              >
                Browse files
              </button>
            </div>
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
                  className="h-full bg-[#13294B] dark:bg-[#6CA0DC] transition-all duration-200"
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

          {/* Search & Filter Segmented Bar + Reset Completed Books */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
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

              {(completedCount > 0 || anyProgressCount > 0) && (
                <button
                  onClick={onResetCompletedBooks}
                  className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {completedCount > 0 ? `Reset Completed (${completedCount})` : 'Reset All Progress'}
                </button>
              )}
            </div>

            <div className="relative w-full lg:w-64">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search title or author..."
                className="w-full min-h-[40px] pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#171B22] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#13294B]/40"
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
                const hasProgress = book.completedChapters > 0 || book.currentPage > 1;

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
                        <div className="w-full h-full flex flex-col justify-between p-6 bg-gradient-to-br from-[#13294B] to-[#0D1A2B] text-white">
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
                                  <Bookmark className="w-3.5 h-3.5 text-[#13294B] dark:text-[#6CA0DC]" />
                                  Page {book.bookmarkPage}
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
                                  : 'bg-[#13294B] dark:bg-[#6CA0DC]'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-1">
                          <button
                            onClick={() => onOpenBook(book.id)}
                            className="flex-1 min-h-[40px] px-3.5 py-2 rounded-lg bg-[#13294B] text-white text-xs font-medium hover:bg-[#0D1E38] transition-colors"
                          >
                            {isDone ? 'Read Again' : hasProgress ? 'Continue Reading' : 'Start Reading'}
                          </button>
                          {hasProgress && (
                            <button
                              onClick={() => onResetBookProgress(book.id)}
                              title="Reset to Chapter 1, Page 1"
                              aria-label={`Reset progress for ${book.title}`}
                              className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-[#13294B] dark:hover:text-[#7FB2EC] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                            >
                              <RotateCcw className="w-4 h-4" />
                            </button>
                          )}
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
        </>
      )}
    </div>
  );
};
