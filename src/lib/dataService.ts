import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import {
  BookRecord,
  CollectionRecord,
  FIELD_LIMITS,
  HighlightRecord,
  sanitizeString,
  UserPreferences,
} from '../types';
import { db, handleFirestoreError, OperationType } from './firebase';
import { PRELOADED_BOOKS } from '../data/catalogBooks';
import { loadBookChaptersLocally } from './localBookStore';

export async function ensureUserProfile(
  user: User,
  prefs: UserPreferences,
): Promise<UserPreferences> {
  const path = `users/${user.uid}`;
  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      return {
        theme: data.theme === 'dark' ? 'dark' : 'light',
        focusRowEnabled: typeof data.focusRowEnabled === 'boolean' ? data.focusRowEnabled : true,
        defaultCitationStyle: data.defaultCitationStyle || 'editorial',
        privacyConsentAccepted: Boolean(data.privacyConsentAccepted),
        analyticsConsent: Boolean(data.analyticsConsent),
        readingStreakDays: typeof data.readingStreakDays === 'number' ? data.readingStreakDays : 1,
        totalChaptersRead: typeof data.totalChaptersRead === 'number' ? data.totalChaptersRead : 0,
      };
    }

    await setDoc(ref, {
      userId: user.uid,
      displayName: sanitizeString(user.displayName || 'Reader', FIELD_LIMITS.DISPLAY_NAME_MAX),
      email: sanitizeString(user.email || 'unknown@reader.local', FIELD_LIMITS.EMAIL_MAX),
      theme: prefs.theme,
      focusRowEnabled: prefs.focusRowEnabled,
      defaultCitationStyle: prefs.defaultCitationStyle,
      privacyConsentAccepted: prefs.privacyConsentAccepted,
      analyticsConsent: prefs.analyticsConsent,
      readingStreakDays: Math.max(1, prefs.readingStreakDays),
      totalChaptersRead: Math.max(0, prefs.totalChaptersRead),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return prefs;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserProfilePrefs(
  userId: string,
  partial: Partial<UserPreferences>,
): Promise<void> {
  const path = `users/${userId}`;
  try {
    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (partial.theme) payload.theme = partial.theme;
    if (typeof partial.focusRowEnabled === 'boolean')
      payload.focusRowEnabled = partial.focusRowEnabled;
    if (partial.defaultCitationStyle) payload.defaultCitationStyle = partial.defaultCitationStyle;
    if (typeof partial.privacyConsentAccepted === 'boolean')
      payload.privacyConsentAccepted = partial.privacyConsentAccepted;
    if (typeof partial.analyticsConsent === 'boolean')
      payload.analyticsConsent = partial.analyticsConsent;
    if (typeof partial.readingStreakDays === 'number')
      payload.readingStreakDays = Math.max(0, Math.min(10000, Math.floor(partial.readingStreakDays)));
    if (typeof partial.totalChaptersRead === 'number')
      payload.totalChaptersRead = Math.max(0, Math.min(100000, Math.floor(partial.totalChaptersRead)));

    await updateDoc(doc(db, 'users', userId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchUserLibrary(userId: string): Promise<{
  books: BookRecord[];
  highlights: HighlightRecord[];
  collections: CollectionRecord[];
}> {
  const booksPath = `users/${userId}/books`;
  const highlightsPath = `users/${userId}/highlights`;
  const collectionsPath = `users/${userId}/collections`;

  try {
    const [booksSnap, highlightsSnap, collectionsSnap] = await Promise.all([
      getDocs(query(collection(db, booksPath), where('userId', '==', userId), limit(100))),
      getDocs(query(collection(db, highlightsPath), where('userId', '==', userId), limit(250))),
      getDocs(query(collection(db, collectionsPath), where('userId', '==', userId), limit(50))),
    ]);

    const preloadedMap = new Map(PRELOADED_BOOKS.map((b) => [b.id, b]));
    const loadedBooks: BookRecord[] = [];

    for (const d of booksSnap.docs) {
      const data = d.data();
      const catalog = preloadedMap.get(data.id);
      const localChapters = catalog ? catalog.chapters : await loadBookChaptersLocally(data.id);

      loadedBooks.push({
        id: data.id,
        userId: data.userId,
        title: data.title,
        author: data.author,
        publicationYear: data.publicationYear || '',
        category: data.category || 'Book',
        coverUrl: catalog?.coverUrl ?? localChapters?.[0]?.pages?.[0]?.imageDataUrl,
        description: catalog?.description ?? `Locally stored PDF (${data.fileName || 'book.pdf'})`,
        totalChapters: data.totalChapters,
        completedChapters: data.completedChapters,
        totalPages: data.totalPages,
        currentPage: data.currentPage,
        currentChapterIndex: data.currentChapterIndex,
        bookmarkPage: data.bookmarkPage,
        bookmarkChapterIndex: data.bookmarkChapterIndex,
        bookmarkRowIndex: data.bookmarkRowIndex,
        status: data.status,
        isPreloaded: data.isPreloaded,
        sourceType: data.sourceType,
        fileName: data.fileName || '',
        chapters: localChapters ?? [
          {
            index: 0,
            title: 'Local PDF Not Yet Loaded',
            startPage: 1,
            endPage: 1,
            pages: [
              {
                pageNumber: 1,
                rows: [
                  'For your privacy under RA 10173, full PDF files are stored only on the device where they were uploaded.',
                  'Re-upload the PDF file on this device to view its full text alongside your synced highlights and bookmarks.',
                ],
              },
            ],
          },
        ],
        createdAt: data.createdAt?.toDate?.()?.toISOString?.() ?? new Date().toISOString(),
        updatedAt: data.updatedAt?.toDate?.()?.toISOString?.() ?? new Date().toISOString(),
      });
    }

    const highlights: HighlightRecord[] = highlightsSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: data.id,
        userId: data.userId,
        bookId: data.bookId,
        bookTitle: data.bookTitle,
        bookAuthor: data.bookAuthor,
        publicationYear: data.publicationYear || '',
        chapterTitle: data.chapterTitle || '',
        pageNumber: data.pageNumber,
        rowIndex: data.rowIndex,
        quoteText: data.quoteText,
        noteText: data.noteText || '',
        highlightColor: data.highlightColor || 'amber',
        isFavorite: Boolean(data.isFavorite),
        collectionIds: Array.isArray(data.collectionIds) ? data.collectionIds.slice(0, 10) : [],
        citationStyle: data.citationStyle || 'editorial',
        createdAt: data.createdAt?.toDate?.()?.toISOString?.() ?? new Date().toISOString(),
        updatedAt: data.updatedAt?.toDate?.()?.toISOString?.() ?? new Date().toISOString(),
      };
    });

    const collections: CollectionRecord[] = collectionsSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: data.id,
        userId: data.userId,
        name: data.name,
        description: data.description || '',
        createdAt: data.createdAt?.toDate?.()?.toISOString?.() ?? new Date().toISOString(),
        updatedAt: data.updatedAt?.toDate?.()?.toISOString?.() ?? new Date().toISOString(),
      };
    });

    return { books: loadedBooks, highlights, collections };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, booksPath);
  }
}

export async function saveBookCloud(userId: string, book: BookRecord): Promise<void> {
  const path = `users/${userId}/books/${book.id}`;
  try {
    const ref = doc(db, 'users', userId, 'books', book.id);
    const snap = await getDoc(ref);
    const totalChapters = Math.max(1, Math.min(500, Math.floor(book.totalChapters)));
    const totalPages = Math.max(1, Math.min(10000, Math.floor(book.totalPages)));
    const completedChapters = Math.max(0, Math.min(totalChapters, Math.floor(book.completedChapters)));
    const currentChapterIndex = Math.max(0, Math.min(totalChapters - 1, Math.floor(book.currentChapterIndex)));
    const currentPage = Math.max(1, Math.min(totalPages, Math.floor(book.currentPage)));
    const bookmarkChapterIndex = Math.max(0, Math.min(totalChapters - 1, Math.floor(book.bookmarkChapterIndex)));
    const bookmarkPage = Math.max(1, Math.min(totalPages, Math.floor(book.bookmarkPage)));
    const bookmarkRowIndex = Math.max(0, Math.min(2000, Math.floor(book.bookmarkRowIndex)));

    if (snap.exists()) {
      await updateDoc(ref, {
        currentPage,
        currentChapterIndex,
        bookmarkPage,
        bookmarkChapterIndex,
        bookmarkRowIndex,
        completedChapters,
        status: completedChapters >= totalChapters ? 'completed' : book.status,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: book.id,
        userId,
        title: sanitizeString(book.title, FIELD_LIMITS.TITLE_MAX) || 'Untitled Book',
        author: sanitizeString(book.author, FIELD_LIMITS.AUTHOR_MAX) || 'Unknown Author',
        publicationYear: sanitizeString(book.publicationYear, FIELD_LIMITS.YEAR_MAX),
        category: sanitizeString(book.category, FIELD_LIMITS.CATEGORY_MAX),
        totalChapters,
        completedChapters,
        totalPages,
        currentPage,
        currentChapterIndex,
        bookmarkPage,
        bookmarkChapterIndex,
        bookmarkRowIndex,
        status: completedChapters >= totalChapters ? 'completed' : book.status,
        isPreloaded: Boolean(book.isPreloaded),
        sourceType: book.sourceType === 'pdf' ? 'pdf' : 'catalog',
        fileName: sanitizeString(book.fileName, FIELD_LIMITS.FILENAME_MAX),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteBookCloud(userId: string, bookId: string): Promise<void> {
  const path = `users/${userId}/books/${bookId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'books', bookId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveHighlightCloud(userId: string, hl: HighlightRecord): Promise<void> {
  const path = `users/${userId}/highlights/${hl.id}`;
  try {
    const ref = doc(db, 'users', userId, 'highlights', hl.id);
    const snap = await getDoc(ref);
    const safeCollections = hl.collectionIds
      .filter((c) => typeof c === 'string' && c.length > 0 && c.length <= 128)
      .slice(0, FIELD_LIMITS.COLLECTION_IDS_MAX);

    if (snap.exists()) {
      await updateDoc(ref, {
        noteText: sanitizeString(hl.noteText, FIELD_LIMITS.NOTE_MAX),
        highlightColor: hl.highlightColor,
        isFavorite: Boolean(hl.isFavorite),
        collectionIds: safeCollections,
        citationStyle: hl.citationStyle,
        quoteText: sanitizeString(hl.quoteText, FIELD_LIMITS.QUOTE_MAX) || ' ',
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: hl.id,
        userId,
        bookId: sanitizeString(hl.bookId, FIELD_LIMITS.ID_MAX),
        bookTitle: sanitizeString(hl.bookTitle, FIELD_LIMITS.TITLE_MAX) || 'Untitled Book',
        bookAuthor: sanitizeString(hl.bookAuthor, FIELD_LIMITS.AUTHOR_MAX) || 'Unknown Author',
        publicationYear: sanitizeString(hl.publicationYear, FIELD_LIMITS.YEAR_MAX),
        chapterTitle: sanitizeString(hl.chapterTitle, FIELD_LIMITS.CHAPTER_TITLE_MAX),
        pageNumber: Math.max(1, Math.min(10000, Math.floor(hl.pageNumber))),
        rowIndex: Math.max(0, Math.min(2000, Math.floor(hl.rowIndex))),
        quoteText: sanitizeString(hl.quoteText, FIELD_LIMITS.QUOTE_MAX) || 'Quote',
        noteText: sanitizeString(hl.noteText, FIELD_LIMITS.NOTE_MAX),
        highlightColor: hl.highlightColor,
        isFavorite: Boolean(hl.isFavorite),
        collectionIds: safeCollections,
        citationStyle: hl.citationStyle,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteHighlightCloud(userId: string, highlightId: string): Promise<void> {
  const path = `users/${userId}/highlights/${highlightId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'highlights', highlightId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveCollectionCloud(userId: string, col: CollectionRecord): Promise<void> {
  const path = `users/${userId}/collections/${col.id}`;
  try {
    const ref = doc(db, 'users', userId, 'collections', col.id);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        name: sanitizeString(col.name, FIELD_LIMITS.COLLECTION_NAME_MAX) || 'Collection',
        description: sanitizeString(col.description, FIELD_LIMITS.COLLECTION_DESC_MAX),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: col.id,
        userId,
        name: sanitizeString(col.name, FIELD_LIMITS.COLLECTION_NAME_MAX) || 'Collection',
        description: sanitizeString(col.description, FIELD_LIMITS.COLLECTION_DESC_MAX),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCollectionCloud(userId: string, collectionId: string): Promise<void> {
  const path = `users/${userId}/collections/${collectionId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'collections', collectionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/**
 * RA 10173 Right to Erasure: Removes user's profile and all synced subcollections.
 */
export async function eraseAllUserCloudData(userId: string): Promise<void> {
  const path = `users/${userId}`;
  try {
    const subcols = ['books', 'highlights', 'collections'] as const;
    for (const sub of subcols) {
      const snap = await getDocs(
        query(collection(db, 'users', userId, sub), where('userId', '==', userId), limit(250)),
      );
      const batch = writeBatch(db);
      snap.docs.forEach((d) => batch.delete(d.ref));
      if (!snap.empty) await batch.commit();
    }
    await deleteDoc(doc(db, 'users', userId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
