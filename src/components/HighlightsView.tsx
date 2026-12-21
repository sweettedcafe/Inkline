import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  FolderPlus,
  Heart,
  MessageSquare,
  Search,
  Share2,
  Trash2,
  X,
} from 'lucide-react';
import {
  CollectionRecord,
  FIELD_LIMITS,
  HighlightRecord,
  makeSafeId,
  sanitizeString,
} from '../types';
import {
  CITATION_STYLE_LABELS,
  formatAttributionLine,
  formatFullShareCaption,
  formatProperQuote,
} from '../lib/citations';

interface HighlightsViewProps {
  highlights: HighlightRecord[];
  collections: CollectionRecord[];
  onSaveHighlight: (hl: HighlightRecord) => void;
  onDeleteHighlight: (id: string) => void;
  onSaveCollection: (col: CollectionRecord) => void;
  onDeleteCollection: (id: string) => void;
  onOpenStudio: (hl: HighlightRecord) => void;
}

export const HighlightsView: React.FC<HighlightsViewProps> = ({
  highlights,
  collections,
  onSaveHighlight,
  onDeleteHighlight,
  onSaveCollection,
  onDeleteCollection,
  onOpenStudio,
}) => {
  const [selectedFilter, setSelectedFilter] = useState<string>('all'); // 'all' | 'favorites' | collectionId
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');

  // New Collection form
  const [showNewColForm, setShowNewColForm] = useState(false);
  const [colName, setColName] = useState('');
  const [colDesc, setColDesc] = useState('');

  const filteredHighlights = useMemo(() => {
    return highlights.filter((h) => {
      if (selectedFilter === 'favorites' && !h.isFavorite) return false;
      if (
        selectedFilter !== 'all' &&
        selectedFilter !== 'favorites' &&
        !h.collectionIds.includes(selectedFilter)
      ) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          h.quoteText.toLowerCase().includes(q) ||
          h.bookTitle.toLowerCase().includes(q) ||
          h.bookAuthor.toLowerCase().includes(q) ||
          h.noteText.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [highlights, selectedFilter, searchQuery]);

  const handleCopyCited = async (hl: HighlightRecord) => {
    const caption = formatFullShareCaption(hl, hl.citationStyle, hl.noteText);
    try {
      await navigator.clipboard.writeText(caption);
      setCopiedId(hl.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  const handleCreateCollection = (e: React.FormEvent) => {
    e.preventDefault();
    const safeName = sanitizeString(colName, FIELD_LIMITS.COLLECTION_NAME_MAX);
    if (!safeName) return;
    const nowIso = new Date().toISOString();
    onSaveCollection({
      id: makeSafeId('col'),
      name: safeName,
      description: sanitizeString(colDesc, FIELD_LIMITS.COLLECTION_DESC_MAX),
      createdAt: nowIso,
      updatedAt: nowIso,
    });
    setColName('');
    setColDesc('');
    setShowNewColForm(false);
  };

  const toggleHighlightCollection = (hl: HighlightRecord, colId: string) => {
    const has = hl.collectionIds.includes(colId);
    const next = has
      ? hl.collectionIds.filter((c) => c !== colId)
      : hl.collectionIds.length < 10
        ? [...hl.collectionIds, colId]
        : hl.collectionIds;
    onSaveHighlight({ ...hl, collectionIds: next, updatedAt: new Date().toISOString() });
  };

  const startNoteEdit = (hl: HighlightRecord) => {
    setEditingNoteId(hl.id);
    setNoteDraft(hl.noteText);
  };

  const saveNoteEdit = (hl: HighlightRecord) => {
    onSaveHighlight({
      ...hl,
      noteText: sanitizeString(noteDraft, FIELD_LIMITS.NOTE_MAX),
      updatedAt: new Date().toISOString(),
    });
    setEditingNoteId(null);
  };

  return (
    <div className="space-y-8 pb-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
            Highlights & Collections
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Every saved passage is paired with its book citation, page reference, and your side notes.
          </p>
        </div>

        <button
          onClick={() => setShowNewColForm((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
        >
          <FolderPlus className="w-4 h-4 shrink-0" />
          New Collection
        </button>
      </div>

      {/* Create Collection Panel */}
      {showNewColForm && (
        <form
          onSubmit={handleCreateCollection}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#171B22] p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
              Create custom collection
            </h2>
            <button
              type="button"
              onClick={() => setShowNewColForm(false)}
              className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              maxLength={FIELD_LIMITS.COLLECTION_NAME_MAX}
              value={colName}
              onChange={(e) => setColName(e.target.value)}
              placeholder="Collection name (e.g., Quiet Mornings)"
              className="min-h-[42px] px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0E1116] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/40"
            />
            <input
              type="text"
              maxLength={FIELD_LIMITS.COLLECTION_DESC_MAX}
              value={colDesc}
              onChange={(e) => setColDesc(e.target.value)}
              placeholder="Short description (optional)"
              className="min-h-[42px] px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0E1116] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/40"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowNewColForm(false)}
              className="px-4 py-2 min-h-[40px] rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 min-h-[40px] rounded-lg bg-[#1E3A5F] text-white text-xs font-medium hover:bg-[#162C49]"
            >
              Create Collection
            </button>
          </div>
        </form>
      )}

      {/* Filter Bar + Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            onClick={() => setSelectedFilter('all')}
            className={`px-3.5 py-2 min-h-[38px] rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
              selectedFilter === 'all'
                ? 'bg-[#1E3A5F] text-white'
                : 'bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            All ({highlights.length})
          </button>
          <button
            onClick={() => setSelectedFilter('favorites')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
              selectedFilter === 'favorites'
                ? 'bg-[#1E3A5F] text-white'
                : 'bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <Heart className="w-3.5 h-3.5" />
            Favorites ({highlights.filter((h) => h.isFavorite).length})
          </button>

          {collections.map((col) => {
            const count = highlights.filter((h) => h.collectionIds.includes(col.id)).length;
            const active = selectedFilter === col.id;
            return (
              <div key={col.id} className="inline-flex items-center shrink-0">
                <button
                  onClick={() => setSelectedFilter(col.id)}
                  className={`px-3.5 py-2 min-h-[38px] rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[#1E3A5F] text-white'
                      : 'bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {col.name} ({count})
                </button>
              </div>
            );
          })}
        </div>

        <div className="relative w-full lg:w-72 shrink-0">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search quotes, notes, books..."
            className="w-full min-h-[40px] pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#171B22] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/40"
          />
        </div>
      </div>

      {/* Selected Collection Meta + Delete */}
      {selectedFilter !== 'all' && selectedFilter !== 'favorites' && (() => {
        const activeCol = collections.find((c) => c.id === selectedFilter);
        if (!activeCol) return null;
        return (
          <div className="flex items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-50">
                {activeCol.name}
              </h2>
              {activeCol.description && (
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {activeCol.description}
                </p>
              )}
            </div>
            <button
              onClick={() => {
                onDeleteCollection(activeCol.id);
                setSelectedFilter('all');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 hover:border-rose-200 dark:hover:border-rose-800 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Delete Collection
            </button>
          </div>
        );
      })()}

      {/* Highlights Grid */}
      {filteredHighlights.length === 0 ? (
        <div className="py-16 text-center rounded-2xl border border-dashed border-slate-300 dark:border-slate-700">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            No highlights found here. Open any book and tap a row to save a quote.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredHighlights.map((hl) => (
            <article
              key={hl.id}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#171B22] p-6 flex flex-col justify-between gap-5"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {hl.bookTitle} · {hl.chapterTitle || `p. ${hl.pageNumber}`} ·{' '}
                    {CITATION_STYLE_LABELS[hl.citationStyle]}
                  </p>
                  <button
                    onClick={() =>
                      onSaveHighlight({
                        ...hl,
                        isFavorite: !hl.isFavorite,
                        updatedAt: new Date().toISOString(),
                      })
                    }
                    className="min-h-[36px] min-w-[36px] -mt-1.5 -mr-1.5 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-500 transition-colors"
                    aria-label={hl.isFavorite ? 'Remove from favorites' : 'Add to favorites'}
                  >
                    <Heart
                      className={`w-4 h-4 ${hl.isFavorite ? 'fill-rose-500 text-rose-500' : ''}`}
                    />
                  </button>
                </div>

                <p className="font-reader text-lg leading-relaxed text-slate-900 dark:text-slate-100">
                  {formatProperQuote(hl.quoteText)}
                </p>

                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {formatAttributionLine(hl, hl.citationStyle)}
                </p>

                {/* Side Note Editor / Display */}
                {editingNoteId === hl.id ? (
                  <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <textarea
                      rows={2}
                      maxLength={FIELD_LIMITS.NOTE_MAX}
                      value={noteDraft}
                      onChange={(e) => setNoteDraft(e.target.value)}
                      placeholder="Add your thoughts on this passage..."
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0E1116] p-2.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/40"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => setEditingNoteId(null)}
                        className="px-3 py-1.5 text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => saveNoteEdit(hl)}
                        className="px-3 py-1.5 rounded-md bg-[#1E3A5F] text-white text-xs font-medium"
                      >
                        Save Note
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-start justify-between gap-2">
                    <p className="text-xs italic text-slate-600 dark:text-slate-300">
                      {hl.noteText ? `Note: ${hl.noteText}` : 'No side note yet.'}
                    </p>
                    <button
                      onClick={() => startNoteEdit(hl)}
                      className="inline-flex items-center gap-1 text-xs text-[#1E3A5F] dark:text-[#7FB2EC] hover:underline shrink-0"
                    >
                      <MessageSquare className="w-3 h-3" />
                      {hl.noteText ? 'Edit' : 'Add note'}
                    </button>
                  </div>
                )}

                {/* Collection Toggles */}
                {collections.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {collections.map((col) => {
                      const assigned = hl.collectionIds.includes(col.id);
                      return (
                        <button
                          key={col.id}
                          onClick={() => toggleHighlightCollection(hl, col.id)}
                          className={`px-2.5 py-1 min-h-[28px] rounded-md text-[11px] border transition-colors ${
                            assigned
                              ? 'border-[#1E3A5F] bg-[#1E3A5F]/10 text-[#1E3A5F] dark:border-[#6CA0DC] dark:bg-[#6CA0DC]/15 dark:text-[#9AC5F4] font-medium'
                              : 'border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-600'
                          }`}
                        >
                          {assigned ? '✓ ' : '+ '}
                          {col.name}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Card Action Row */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  onClick={() => onOpenStudio(hl)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-lg bg-[#1E3A5F] text-white text-xs font-medium hover:bg-[#162C49] transition-colors"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  Beautify & Share
                </button>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleCopyCited(hl)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-lg text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    {copiedId === hl.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Copy cited
                      </>
                    )}
                  </button>
                  <button
                    onClick={() => onDeleteHighlight(hl.id)}
                    aria-label="Delete highlight"
                    className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
