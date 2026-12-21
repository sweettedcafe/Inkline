import React, { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  BookOpen,
  Highlighter,
  Home,
  Palette,
  ShieldCheck,
} from 'lucide-react';
import {
  AppTab,
  BookRecord,
  CollectionRecord,
  HighlightRecord,
  UserPreferences,
} from './types';
import {
  INITIAL_COLLECTIONS,
  INITIAL_HIGHLIGHTS,
  PRELOADED_BOOKS,
} from './data/catalogBooks';
import { auth, signInWithGoogle, signOutUser } from './lib/firebase';
import {
  deleteBookCloud,
  deleteCollectionCloud,
  deleteHighlightCloud,
  ensureUserProfile,
  eraseAllUserCloudData,
  fetchUserLibrary,
  saveBookCloud,
  saveCollectionCloud,
  saveHighlightCloud,
  updateUserProfilePrefs,
} from './lib/dataService';
import {
  clearAllLocalBookChapters,
  deleteBookChaptersLocally,
  loadBookChaptersLocally,
  saveBookChaptersLocally,
} from './lib/localBookStore';
import { DashboardView } from './components/DashboardView';
import { LibraryView } from './components/LibraryView';
import { ReaderView } from './components/ReaderView';
import { HighlightsView } from './components/HighlightsView';
import { QuoteStudioView } from './components/QuoteStudioView';
import { PrivacyView } from './components/PrivacyView';
import { InklineLogoMark } from './components/Logo';
import { OfflineIndicator } from './components/PWAInstallButton';

const STORAGE_KEYS = {
  books: 'talaan_books_v1',
  highlights: 'talaan_highlights_v1',
  collections: 'talaan_collections_v1',
  prefs: 'talaan_prefs_v1',
  freshStartFlag: 'inkline_fresh_start_v2',
} as const;

const DEFAULT_PREFS: UserPreferences = {
  theme: 'light',
  focusRowEnabled: true,
  defaultCitationStyle: 'editorial',
  privacyConsentAccepted: true,
  analyticsConsent: true,
  readingStreakDays: 0,
  totalChaptersRead: 0,
};

function resetBookToBeginning(book: BookRecord): BookRecord {
  return {
    ...book,
    completedChapters: 0,
    currentPage: 1,
    currentChapterIndex: 0,
    bookmarkPage: 1,
    bookmarkChapterIndex: 0,
    bookmarkRowIndex: 0,
    status: 'reading',
  };
}

function readLocalJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  const [prefs, setPrefs] = useState<UserPreferences>(() =>
    readLocalJson<UserPreferences>(STORAGE_KEYS.prefs, DEFAULT_PREFS),
  );
  const [books, setBooks] = useState<BookRecord[]>(() => {
    const stored = readLocalJson<BookRecord[] | null>(STORAGE_KEYS.books, null);
    const hasResetV2 = (() => {
      try {
        return localStorage.getItem(STORAGE_KEYS.freshStartFlag) === 'true';
      } catch {
        return true;
      }
    })();

    if (!stored || stored.length === 0) {
      try {
        localStorage.setItem(STORAGE_KEYS.freshStartFlag, 'true');
      } catch {
        // ignore
      }
      return PRELOADED_BOOKS;
    }

    const preloadedMap = new Map(PRELOADED_BOOKS.map((b) => [b.id, b]));
    const hydrated = stored.map((b) => {
      const cat = preloadedMap.get(b.id);
      const merged = cat ? { ...b, coverUrl: cat.coverUrl, chapters: cat.chapters } : b;
      // One-time reset so any previously completed/seeded progress starts from the very beginning
      return hasResetV2 ? merged : resetBookToBeginning(merged);
    });

    if (!hasResetV2) {
      try {
        localStorage.setItem(STORAGE_KEYS.freshStartFlag, 'true');
      } catch {
        // ignore
      }
    }
    return hydrated;
  });
  const [highlights, setHighlights] = useState<HighlightRecord[]>(() =>
    readLocalJson<HighlightRecord[]>(STORAGE_KEYS.highlights, INITIAL_HIGHLIGHTS),
  );
  const [collections, setCollections] = useState<CollectionRecord[]>(() =>
    readLocalJson<CollectionRecord[]>(STORAGE_KEYS.collections, INITIAL_COLLECTIONS),
  );

  const [activeBookId, setActiveBookId] = useState<string>(PRELOADED_BOOKS[0].id);
  const [studioHighlight, setStudioHighlight] = useState<HighlightRecord | null>(null);

  // Sync theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (prefs.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_KEYS.prefs, JSON.stringify(prefs));
    } catch {
      // ignore storage quota errors
    }
  }, [prefs]);

  // Persist books metadata (without bulky PDF chapter arrays or base64 covers in localStorage)
  useEffect(() => {
    try {
      const compactBooks = books.map((b) => {
        const nextCover = b.coverUrl?.startsWith('data:') ? undefined : b.coverUrl;
        return b.sourceType === 'pdf'
          ? { ...b, chapters: [], coverUrl: nextCover }
          : { ...b, coverUrl: nextCover };
      });
      localStorage.setItem(STORAGE_KEYS.books, JSON.stringify(compactBooks));
    } catch {
      // ignore
    }
  }, [books]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.highlights, JSON.stringify(highlights));
    } catch {
      // ignore
    }
  }, [highlights]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.collections, JSON.stringify(collections));
    } catch {
      // ignore
    }
  }, [collections]);

  // Rehydrate locally stored PDF chapters & cover thumbnails from IndexedDB on boot
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const pdfBooks = books.filter(
        (b) => b.sourceType === 'pdf' && (b.chapters.length === 0 || !b.coverUrl),
      );
      if (pdfBooks.length === 0) return;
      const hydrated = await Promise.all(
        books.map(async (b) => {
          if (b.sourceType !== 'pdf' || (b.chapters.length > 0 && b.coverUrl)) return b;
          const chs = b.chapters.length > 0 ? b.chapters : await loadBookChaptersLocally(b.id);
          if (!chs || chs.length === 0) return b;
          const restoredCover = b.coverUrl || chs[0]?.pages?.[0]?.imageDataUrl;
          return { ...b, chapters: chs, coverUrl: restoredCover };
        }),
      );
      if (!cancelled) setBooks(hydrated);
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Firebase Auth listener & cloud library sync
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (!nextUser) return;

      try {
        const syncedPrefs = await ensureUserProfile(nextUser, prefs);
        setPrefs(syncedPrefs);

        const cloud = await fetchUserLibrary(nextUser.uid);
        if (cloud.books.length === 0) {
          // First-time sign-in: seed preloaded books & starter collections once
          for (const b of PRELOADED_BOOKS) {
            await saveBookCloud(nextUser.uid, b);
          }
          for (const c of INITIAL_COLLECTIONS) {
            await saveCollectionCloud(nextUser.uid, c);
          }
          for (const h of INITIAL_HIGHLIGHTS) {
            await saveHighlightCloud(nextUser.uid, h);
          }
          setBooks(PRELOADED_BOOKS);
          setCollections(INITIAL_COLLECTIONS);
          setHighlights(INITIAL_HIGHLIGHTS);
        } else {
          // Keep preloaded classics always available alongside synced books
          const cloudIds = new Set(cloud.books.map((b) => b.id));
          const missingPreloaded = PRELOADED_BOOKS.filter((b) => !cloudIds.has(b.id));
          let mergedBooks = [...cloud.books, ...missingPreloaded];

          const cloudResetKey = `inkline_cloud_reset_v2_${nextUser.uid}`;
          const alreadyResetCloud = (() => {
            try {
              return localStorage.getItem(cloudResetKey) === 'true';
            } catch {
              return true;
            }
          })();

          if (!alreadyResetCloud) {
            mergedBooks = mergedBooks.map((b) => {
              if (b.status === 'completed' || (b.isPreloaded && b.completedChapters > 0)) {
                const reset = resetBookToBeginning(b);
                saveBookCloud(nextUser.uid, reset).catch(() => {});
                return reset;
              }
              return b;
            });
            try {
              localStorage.setItem(cloudResetKey, 'true');
            } catch {
              // ignore
            }
          }

          setBooks(mergedBooks);
          setHighlights(cloud.highlights);
          setCollections(cloud.collections);
        }
      } catch (err) {
        console.error('Cloud sync notice:', err);
      }
    });
    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSignIn = async () => {
    setAuthError('');
    setAuthLoading(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      console.error(err);
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/unauthorized-domain') {
        setAuthError(
          `Add "${window.location.hostname}" to Firebase Console → Authentication → Settings → Authorized domains to enable Google sign-in here.`,
        );
      } else if (code === 'auth/popup-blocked') {
        setAuthError('Sign-in popup was blocked by your browser. Please allow popups and try again.');
      } else {
        setAuthError('Google sign-in was cancelled or blocked. You can continue reading locally.');
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    setAuthLoading(true);
    try {
      await signOutUser();
    } finally {
      setAuthLoading(false);
    }
  };

  const handleUpdatePrefs = useCallback(
    (partial: Partial<UserPreferences>) => {
      setPrefs((prev) => ({ ...prev, ...partial }));
      if (user) {
        updateUserProfilePrefs(user.uid, partial).catch(() => {});
      }
    },
    [user],
  );

  const handleUpdateBookProgress = useCallback(
    (updated: BookRecord) => {
      setBooks((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
      if (user) {
        saveBookCloud(user.uid, updated).catch(() => {});
      }
    },
    [user],
  );

  const handleImportPdfBook = useCallback(
    async (
      book: BookRecord,
      extractedHighlights: HighlightRecord[],
      openImmediately = false,
    ) => {
      await saveBookChaptersLocally(book.id, book.chapters);
      setBooks((prev) => [book, ...prev]);
      if (extractedHighlights.length > 0) {
        setHighlights((prev) => [...extractedHighlights, ...prev]);
      }
      if (user) {
        await saveBookCloud(user.uid, book).catch(() => {});
        for (const hl of extractedHighlights) {
          await saveHighlightCloud(user.uid, hl).catch(() => {});
        }
      }
      if (openImmediately) {
        setActiveBookId(book.id);
        setActiveTab('reader');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [user],
  );

  const handleResetBookProgress = useCallback(
    (bookId: string) => {
      setBooks((prev) =>
        prev.map((b) => {
          if (b.id !== bookId) return b;
          const reset = resetBookToBeginning(b);
          if (user) saveBookCloud(user.uid, reset).catch(() => {});
          return reset;
        }),
      );
    },
    [user],
  );

  const handleResetCompletedBooks = useCallback(() => {
    setBooks((prev) =>
      prev.map((b) => {
        if (b.status !== 'completed' && b.completedChapters === 0 && b.currentPage === 1) {
          return b;
        }
        const reset = resetBookToBeginning(b);
        if (user) saveBookCloud(user.uid, reset).catch(() => {});
        return reset;
      }),
    );
  }, [user]);

  const handleDeleteBook = useCallback(
    (bookId: string) => {
      setBooks((prev) => prev.filter((b) => b.id !== bookId));
      deleteBookChaptersLocally(bookId).catch(() => {});
      if (user) {
        deleteBookCloud(user.uid, bookId).catch(() => {});
      }
    },
    [user],
  );

  const handleSaveHighlight = useCallback(
    (hl: HighlightRecord) => {
      setHighlights((prev) => {
        const exists = prev.some((item) => item.id === hl.id);
        return exists ? prev.map((item) => (item.id === hl.id ? hl : item)) : [hl, ...prev];
      });
      if (user) {
        saveHighlightCloud(user.uid, hl).catch(() => {});
      }
    },
    [user],
  );

  const handleDeleteHighlight = useCallback(
    (id: string) => {
      setHighlights((prev) => prev.filter((h) => h.id !== id));
      if (user) {
        deleteHighlightCloud(user.uid, id).catch(() => {});
      }
    },
    [user],
  );

  const handleSaveCollection = useCallback(
    (col: CollectionRecord) => {
      setCollections((prev) => {
        const exists = prev.some((c) => c.id === col.id);
        return exists ? prev.map((c) => (c.id === col.id ? col : c)) : [...prev, col];
      });
      if (user) {
        saveCollectionCloud(user.uid, col).catch(() => {});
      }
    },
    [user],
  );

  const handleDeleteCollection = useCallback(
    (id: string) => {
      setCollections((prev) => prev.filter((c) => c.id !== id));
      setHighlights((prev) =>
        prev.map((h) =>
          h.collectionIds.includes(id)
            ? { ...h, collectionIds: h.collectionIds.filter((c) => c !== id) }
            : h,
        ),
      );
      if (user) {
        deleteCollectionCloud(user.uid, id).catch(() => {});
      }
    },
    [user],
  );

  const handleExportData = useCallback(() => {
    const payload = {
      exportedAt: new Date().toISOString(),
      compliance: 'Republic Act No. 10173 (Philippine Data Privacy Act of 2012) — Right to Data Portability',
      preferences: prefs,
      books: books.map(({ chapters, ...meta }) => ({
        ...meta,
        chapterCount: chapters.length,
      })),
      highlights,
      collections,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `inkline-data-export-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }, [books, collections, highlights, prefs]);

  const handleDeleteAllData = useCallback(async () => {
    if (user) {
      await eraseAllUserCloudData(user.uid).catch(() => {});
    }
    await clearAllLocalBookChapters();
    localStorage.removeItem(STORAGE_KEYS.books);
    localStorage.removeItem(STORAGE_KEYS.highlights);
    localStorage.removeItem(STORAGE_KEYS.collections);
    localStorage.removeItem(STORAGE_KEYS.prefs);
    setBooks(PRELOADED_BOOKS);
    setHighlights([]);
    setCollections([]);
    setPrefs(DEFAULT_PREFS);
  }, [user]);

  const openBook = (bookId: string) => {
    setActiveBookId(bookId);
    setActiveTab('reader');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openStudio = (hl: HighlightRecord) => {
    setStudioHighlight(hl);
    setActiveTab('studio');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activeBook = books.find((b) => b.id === activeBookId) ?? books[0] ?? PRELOADED_BOOKS[0];

  const navItems: { id: AppTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'dashboard', label: 'Home', icon: Home },
    { id: 'library', label: 'Library', icon: BookOpen },
    { id: 'highlights', label: 'Quotes', icon: Highlighter },
    { id: 'studio', label: 'Studio', icon: Palette },
    { id: 'privacy', label: 'Privacy', icon: ShieldCheck },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F6F3] dark:bg-[#0E1116] text-[#14171D] dark:text-[#F0F2F6]">
      {/* Desktop / Mobile Top Bar Contract (3 zones, single line, compact height) */}
      <header className="sticky top-0 z-30 h-14 border-b border-slate-200/90 dark:border-slate-800/90 bg-[#F6F6F3]/90 dark:bg-[#0E1116]/90 backdrop-blur-md">
        <div className="mx-auto max-w-6xl h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Title */}
          <button
            onClick={() => setActiveTab('dashboard')}
            className="inline-flex items-center gap-2.5 text-lg font-display font-semibold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#1E3A5F]"
          >
            <InklineLogoMark className="w-6 h-6 shrink-0" />
            <span>Inkline</span>
          </button>

          {/* Zone 2: Clean Typography Nav Links (Desktop) */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
            {navItems.map((item) => {
              const isActive =
                activeTab === item.id || (activeTab === 'reader' && item.id === 'library');
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                    isActive
                      ? 'border-[#1E3A5F] dark:border-[#6CA0DC] text-slate-900 dark:text-slate-50'
                      : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="shrink-0">
            {authReady && user ? (
              <button
                onClick={() => setActiveTab('privacy')}
                className="px-3.5 py-1.5 min-h-[36px] text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              >
                {user.displayName?.split(' ')[0] || 'Account'}
              </button>
            ) : (
              <button
                onClick={handleSignIn}
                disabled={authLoading}
                className="px-4 py-2 min-h-[36px] text-xs font-medium rounded-lg bg-[#1E3A5F] text-white hover:bg-[#162C49] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
              >
                Sign in
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 pt-6 sm:pt-8 pb-24 md:pb-12">
        {authError && (
          <div className="mb-6 rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/30 px-4 py-3 text-xs text-amber-900 dark:text-amber-200 flex items-center justify-between gap-4">
            <span>{authError}</span>
            <button
              onClick={() => setAuthError('')}
              className="font-medium underline shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {activeTab === 'dashboard' && (
          <DashboardView
            books={books}
            highlights={highlights}
            userName={user?.displayName ?? null}
            streakDays={prefs.readingStreakDays}
            onOpenBook={openBook}
            onOpenUpload={() => setActiveTab('library')}
            onOpenStudio={openStudio}
            onNavigateHighlights={() => setActiveTab('highlights')}
            onNavigateLibrary={() => setActiveTab('library')}
          />
        )}

        {activeTab === 'library' && (
          <LibraryView
            books={books}
            highlights={highlights}
            onOpenBook={openBook}
            onImportPdfBook={handleImportPdfBook}
            onDeleteBook={handleDeleteBook}
            onResetBookProgress={handleResetBookProgress}
            onResetCompletedBooks={handleResetCompletedBooks}
          />
        )}

        {activeTab === 'reader' && activeBook && (
          <ReaderView
            book={activeBook}
            highlights={highlights}
            collections={collections}
            focusRowEnabled={prefs.focusRowEnabled}
            defaultCitationStyle={prefs.defaultCitationStyle}
            onToggleFocusRow={() =>
              handleUpdatePrefs({ focusRowEnabled: !prefs.focusRowEnabled })
            }
            onBack={() => setActiveTab('library')}
            onUpdateBookProgress={handleUpdateBookProgress}
            onSaveHighlight={handleSaveHighlight}
            onOpenStudio={openStudio}
          />
        )}

        {activeTab === 'highlights' && (
          <HighlightsView
            highlights={highlights}
            collections={collections}
            onSaveHighlight={handleSaveHighlight}
            onDeleteHighlight={handleDeleteHighlight}
            onSaveCollection={handleSaveCollection}
            onDeleteCollection={handleDeleteCollection}
            onOpenStudio={openStudio}
          />
        )}

        {activeTab === 'studio' && (
          <QuoteStudioView
            highlights={highlights}
            initialHighlight={studioHighlight}
            defaultCitationStyle={prefs.defaultCitationStyle}
          />
        )}

        {activeTab === 'privacy' && (
          <PrivacyView
            user={user}
            authLoading={authLoading}
            prefs={prefs}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            onUpdatePrefs={handleUpdatePrefs}
            onExportData={handleExportData}
            onDeleteAllData={handleDeleteAllData}
          />
        )}
      </main>

      {/* Quiet Editorial Footer (Desktop) */}
      <footer className="hidden md:block border-t border-slate-200 dark:border-slate-800 py-6">
        <div className="mx-auto max-w-6xl px-6 flex items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <span>© {new Date().getFullYear()} Inkline · Highlight, reflect, and share</span>
          <div className="flex items-center gap-6">
            <button
              onClick={() => setActiveTab('privacy')}
              className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
            >
              RA 10173 Privacy Notice
            </button>
            <button
              onClick={() => handleUpdatePrefs({ theme: prefs.theme === 'dark' ? 'light' : 'dark' })}
              className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
            >
              {prefs.theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Navigation Bar (Fixed Thumb Zone, 56px tall) */}
      <nav
        aria-label="Primary navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#141820]/95 backdrop-blur-md pb-safe"
      >
        <div className="grid grid-cols-5 h-14">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              activeTab === item.id || (activeTab === 'reader' && item.id === 'library');
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center min-h-[44px] transition-colors ${
                  isActive
                    ? 'text-[#1E3A5F] dark:text-[#7FB2EC]'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-medium tracking-tight mt-0.5">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      <OfflineIndicator />
    </div>
  );
}
