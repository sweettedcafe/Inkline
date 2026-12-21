export type CitationStyle = 'editorial' | 'apa' | 'mla' | 'chicago';
export type HighlightColor = 'amber' | 'sage' | 'sky' | 'rose';
export type BookStatus = 'reading' | 'completed';
export type ThemeMode = 'light' | 'dark';
export type AppTab = 'dashboard' | 'library' | 'reader' | 'highlights' | 'studio' | 'privacy';

export interface BookChapter {
  index: number;
  title: string;
  startPage: number;
  endPage: number;
  pages: BookPage[];
}

export interface BookPage {
  pageNumber: number;
  rows: string[];
  imageDataUrl?: string;
  hasImages?: boolean;
  isImageOnly?: boolean;
}

export interface BookRecord {
  id: string;
  userId?: string;
  title: string;
  author: string;
  publicationYear: string;
  category: string;
  coverUrl?: string;
  description?: string;
  totalChapters: number;
  completedChapters: number;
  totalPages: number;
  currentPage: number;
  currentChapterIndex: number;
  bookmarkPage: number;
  bookmarkChapterIndex: number;
  bookmarkRowIndex: number;
  status: BookStatus;
  isPreloaded: boolean;
  sourceType: 'catalog' | 'pdf';
  fileName: string;
  chapters: BookChapter[];
  createdAt?: string;
  updatedAt?: string;
}

export interface HighlightRecord {
  id: string;
  userId?: string;
  bookId: string;
  bookTitle: string;
  bookAuthor: string;
  publicationYear: string;
  chapterTitle: string;
  pageNumber: number;
  rowIndex: number;
  quoteText: string;
  noteText: string;
  highlightColor: HighlightColor;
  isFavorite: boolean;
  collectionIds: string[];
  citationStyle: CitationStyle;
  createdAt: string;
  updatedAt: string;
}

export interface CollectionRecord {
  id: string;
  userId?: string;
  name: string;
  description: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserPreferences {
  theme: ThemeMode;
  focusRowEnabled: boolean;
  defaultCitationStyle: CitationStyle;
  privacyConsentAccepted: boolean;
  analyticsConsent: boolean;
  readingStreakDays: number;
  totalChaptersRead: number;
}

export const FIELD_LIMITS = {
  ID_PATTERN: /^[a-zA-Z0-9_\-]+$/,
  ID_MAX: 128,
  DISPLAY_NAME_MAX: 100,
  EMAIL_MAX: 200,
  TITLE_MAX: 200,
  AUTHOR_MAX: 150,
  YEAR_MAX: 20,
  CATEGORY_MAX: 60,
  FILENAME_MAX: 200,
  CHAPTER_TITLE_MAX: 200,
  QUOTE_MAX: 2000,
  NOTE_MAX: 1000,
  COLLECTION_NAME_MAX: 80,
  COLLECTION_DESC_MAX: 300,
  COLLECTION_IDS_MAX: 10,
} as const;

export function sanitizeString(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

export function makeSafeId(prefix = 'item'): string {
  const random =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : Math.random().toString(36).slice(2, 14);
  return `${prefix}_${Date.now()}_${random}`.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
}
