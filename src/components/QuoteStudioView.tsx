import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Image as ImageIcon,
  Share2,
  X,
} from 'lucide-react';
import { CitationStyle, HighlightRecord } from '../types';
import {
  CITATION_STYLE_LABELS,
  formatFullShareCaption,
} from '../lib/citations';
import {
  QUOTE_FONTS,
  QUOTE_PALETTES,
  QUOTE_TEMPLATES,
  QuoteAspectRatio,
  QuotePalette,
  QuoteTemplateId,
  renderQuoteToCanvas,
} from '../lib/quoteRenderer';

interface QuoteStudioViewProps {
  highlights: HighlightRecord[];
  initialHighlight: HighlightRecord | null;
  defaultCitationStyle: CitationStyle;
}

interface SocialPlatform {
  id: 'facebook' | 'instagram' | 'x' | 'threads' | 'linkedin' | 'whatsapp';
  name: string;
  actionHint: string;
  getUrl: (caption: string) => string;
  colorClass: string;
}

const SOCIAL_PLATFORMS: SocialPlatform[] = [
  {
    id: 'facebook',
    name: 'Facebook',
    actionHint: 'Post card image & quote',
    getUrl: (caption) =>
      `https://www.facebook.com/sharer/sharer.php?quote=${encodeURIComponent(caption)}`,
    colorClass: 'bg-[#1877F2] text-white hover:bg-[#1465D0]',
  },
  {
    id: 'instagram',
    name: 'Instagram',
    actionHint: 'Post or share to Story',
    getUrl: () => 'https://www.instagram.com/',
    colorClass: 'bg-[#E1306C] text-white hover:bg-[#C6265E]',
  },
  {
    id: 'x',
    name: 'X / Twitter',
    actionHint: 'Tweet image & citation',
    getUrl: (caption) =>
      `https://twitter.com/intent/tweet?text=${encodeURIComponent(caption)}`,
    colorClass: 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90',
  },
  {
    id: 'threads',
    name: 'Threads',
    actionHint: 'Share with readers',
    getUrl: (caption) =>
      `https://www.threads.net/intent/post?text=${encodeURIComponent(caption)}`,
    colorClass: 'bg-slate-800 dark:bg-slate-200 text-white dark:text-slate-900 hover:opacity-90',
  },
  {
    id: 'linkedin',
    name: 'LinkedIn',
    actionHint: 'Share on your feed',
    getUrl: (caption) =>
      `https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(caption)}`,
    colorClass: 'bg-[#0A66C2] text-white hover:bg-[#08529C]',
  },
  {
    id: 'whatsapp',
    name: 'WhatsApp',
    actionHint: 'Send quote to friends',
    getUrl: (caption) =>
      `https://wa.me/?text=${encodeURIComponent(caption)}`,
    colorClass: 'bg-[#25D366] text-white hover:bg-[#1EB858]',
  },
];

export const QuoteStudioView: React.FC<QuoteStudioViewProps> = ({
  highlights,
  initialHighlight,
  defaultCitationStyle,
}) => {
  const activeInitial = initialHighlight ?? highlights[0] ?? null;

  const [selectedHlId, setSelectedHlId] = useState<string>(activeInitial?.id ?? 'custom');
  const [quoteText, setQuoteText] = useState(
    activeInitial?.quoteText ??
      'You have power over your mind — not outside events. Realize this, and you will find strength.',
  );
  const [bookTitle, setBookTitle] = useState(activeInitial?.bookTitle ?? 'Meditations');
  const [bookAuthor, setBookAuthor] = useState(activeInitial?.bookAuthor ?? 'Marcus Aurelius');
  const [publicationYear, setPublicationYear] = useState(activeInitial?.publicationYear ?? '180 CE');
  const [chapterTitle, setChapterTitle] = useState(activeInitial?.chapterTitle ?? '');
  const [pageNumber, setPageNumber] = useState<number>(activeInitial?.pageNumber ?? 1);
  const [noteText, setNoteText] = useState(activeInitial?.noteText ?? '');

  const [template, setTemplate] = useState<QuoteTemplateId>('broadsheet');
  const [palette, setPalette] = useState<QuotePalette>(QUOTE_PALETTES[0]);
  const [fontId, setFontId] = useState(QUOTE_FONTS[0].id);
  const [ratio, setRatio] = useState<QuoteAspectRatio>('square');
  const [citationStyle, setCitationStyle] = useState<CitationStyle>(
    activeInitial?.citationStyle ?? defaultCitationStyle,
  );
  const [includeNote, setIncludeNote] = useState(true);
  const [includeBrandMark, setIncludeBrandMark] = useState(true);

  const [copiedCaption, setCopiedCaption] = useState(false);
  const [copiedImage, setCopiedImage] = useState(false);
  const [shareFeedback, setShareFeedback] = useState('');

  // Share Card Social Modal
  const [showShareModal, setShowShareModal] = useState(false);
  const [previewDataUrl, setPreviewDataUrl] = useState('');
  const [modalFeedback, setModalFeedback] = useState('');
  const [canNativeShareFiles, setCanNativeShareFiles] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!initialHighlight) return;
    setSelectedHlId(initialHighlight.id);
    setQuoteText(initialHighlight.quoteText);
    setBookTitle(initialHighlight.bookTitle);
    setBookAuthor(initialHighlight.bookAuthor);
    setPublicationYear(initialHighlight.publicationYear);
    setChapterTitle(initialHighlight.chapterTitle);
    setPageNumber(initialHighlight.pageNumber);
    setNoteText(initialHighlight.noteText);
    setCitationStyle(initialHighlight.citationStyle);
  }, [initialHighlight]);

  const handleSelectHighlight = (id: string) => {
    setSelectedHlId(id);
    const found = highlights.find((h) => h.id === id);
    if (!found) return;
    setQuoteText(found.quoteText);
    setBookTitle(found.bookTitle);
    setBookAuthor(found.bookAuthor);
    setPublicationYear(found.publicationYear);
    setChapterTitle(found.chapterTitle);
    setPageNumber(found.pageNumber);
    setNoteText(found.noteText);
    setCitationStyle(found.citationStyle);
  };

  const selectedFont = QUOTE_FONTS.find((f) => f.id === fontId) ?? QUOTE_FONTS[0];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const draw = () => {
      renderQuoteToCanvas(canvas, {
        quoteText,
        bookTitle,
        bookAuthor,
        publicationYear,
        chapterTitle,
        pageNumber,
        noteText,
        includeNote,
        includeBrandMark,
        citationStyle,
        template,
        palette,
        font: selectedFont,
        ratio,
      });
    };
    draw();
    document.fonts?.ready.then(draw).catch(() => {});
  }, [
    quoteText,
    bookTitle,
    bookAuthor,
    publicationYear,
    chapterTitle,
    pageNumber,
    noteText,
    includeNote,
    includeBrandMark,
    citationStyle,
    template,
    palette,
    selectedFont,
    ratio,
  ]);

  const fullCaption = formatFullShareCaption(
    { quoteText, bookTitle, bookAuthor, publicationYear, chapterTitle, pageNumber },
    citationStyle,
    includeNote ? noteText : '',
  );

  const getFileSlug = () => {
    const slug = (bookTitle || 'inkline-quote')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .slice(0, 32);
    return `${slug}-${ratio}.png`;
  };

  const getCanvasBlob = async (): Promise<Blob | null> => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    return new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/png', 1.0),
    );
  };

  const triggerDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = getFileSlug();
    link.href = canvas.toDataURL('image/png', 1.0);
    link.click();
  };

  const handleDownloadPng = () => {
    triggerDownloadPng();
    setShareFeedback('High-resolution PNG downloaded.');
    setTimeout(() => setShareFeedback(''), 2500);
  };

  const handleCopyCaption = async () => {
    try {
      await navigator.clipboard.writeText(fullCaption);
      setCopiedCaption(true);
      setTimeout(() => setCopiedCaption(false), 2000);
    } catch {
      setShareFeedback('Copy blocked by browser permissions.');
    }
  };

  const copyCanvasImageToClipboard = async (): Promise<boolean> => {
    try {
      const blob = await getCanvasBlob();
      if (!blob || typeof ClipboardItem === 'undefined' || !navigator.clipboard?.write) {
        return false;
      }
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      setCopiedImage(true);
      setTimeout(() => setCopiedImage(false), 2500);
      return true;
    } catch {
      return false;
    }
  };

  const openShareModal = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setModalFeedback('');
    setPreviewDataUrl(canvas.toDataURL('image/png', 1.0));

    // Check Web Share API file support (mobile & modern browsers attach the PNG directly!)
    let supportsFiles = false;
    try {
      const blob = await getCanvasBlob();
      if (blob && typeof navigator.share === 'function' && typeof navigator.canShare === 'function') {
        const testFile = new File([blob], getFileSlug(), { type: 'image/png' });
        supportsFiles = navigator.canShare({ files: [testFile] });
      }
    } catch {
      supportsFiles = false;
    }
    setCanNativeShareFiles(supportsFiles);
    setShowShareModal(true);
  };

  const handleNativeFileShare = async () => {
    const blob = await getCanvasBlob();
    if (!blob || typeof navigator.share !== 'function') {
      setModalFeedback('Device share sheet is unavailable here. Use any social button below.');
      return;
    }
    try {
      const file = new File([blob], getFileSlug(), { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: `Quote from ${bookTitle}`,
          text: fullCaption,
        });
        setModalFeedback('Card image and citation shared successfully.');
      } else {
        await navigator.share({
          title: `Quote from ${bookTitle}`,
          text: fullCaption,
        });
        setModalFeedback('Caption shared.');
      }
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') {
        setModalFeedback('Could not open device share sheet. Use Copy Image or Download PNG.');
      }
    }
  };

  /**
   * Shares directly to a chosen social network:
   * - On mobile browsers supporting file sharing, hands the actual PNG + caption directly to the OS share sheet so the image opens ready to post.
   * - On desktop browsers (where social web URLs don't accept local image uploads directly), automatically copies the PNG image to clipboard AND downloads it right as the platform composer opens so the user can paste (Ctrl+V / ⌘V) or attach the exact picture immediately.
   */
  const handleSocialPlatformClick = async (platform: SocialPlatform) => {
    setModalFeedback('');

    if (canNativeShareFiles) {
      await handleNativeFileShare();
      return;
    }

    const imgCopied = await copyCanvasImageToClipboard();
    triggerDownloadPng();

    if (imgCopied) {
      setModalFeedback(
        `Image copied to clipboard & downloaded for ${platform.name}. Paste (Ctrl+V / ⌘V) inside ${platform.name} and your quote picture appears ready to post!`,
      );
    } else {
      await navigator.clipboard.writeText(fullCaption).catch(() => {});
      setModalFeedback(
        `Quote image downloaded & citation copied for ${platform.name}. Attach ${getFileSlug()} when creating your post.`,
      );
    }
  };

  const ratioAspectClass =
    ratio === 'story'
      ? 'aspect-[9/16] max-h-[540px]'
      : ratio === 'portrait'
        ? 'aspect-[4/5] max-h-[520px]'
        : 'aspect-square max-h-[480px]';

  return (
    <div className="space-y-8 pb-10">
      <div>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
          Quote Studio
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Beautify highlighted quotes with curated templates, custom fonts, color palettes, and citations ready to post on social media.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Live Canvas Preview */}
        <div className="lg:col-span-6 lg:sticky lg:top-20 space-y-4">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-200/50 dark:bg-[#12161D] p-5 sm:p-8 flex items-center justify-center">
            <canvas
              ref={canvasRef}
              className={`w-auto h-auto max-w-full rounded-xl shadow-lg ${ratioAspectClass}`}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={openShareModal}
              className="flex-1 min-w-[140px] min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#13294B] text-white text-sm font-medium hover:bg-[#0D1E38] transition-colors"
            >
              <Share2 className="w-4 h-4" />
              Share Card
            </button>
            <button
              onClick={handleDownloadPng}
              className="flex-1 min-w-[140px] min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <Download className="w-4 h-4" />
              Download PNG
            </button>
            <button
              onClick={handleCopyCaption}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {copiedCaption ? (
                <>
                  <Check className="w-4 h-4 text-emerald-600" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  Copy Citation
                </>
              )}
            </button>
          </div>

          {shareFeedback && (
            <p className="text-xs font-medium text-[#13294B] dark:text-[#7FB2EC]">
              {shareFeedback}
            </p>
          )}
        </div>

        {/* Customization Controls */}
        <div className="lg:col-span-6 space-y-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#171B22] p-6">
          {/* Pick saved highlight */}
          {highlights.length > 0 && (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                Choose saved highlight
              </label>
              <select
                value={selectedHlId}
                onChange={(e) => handleSelectHighlight(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0E1116] text-slate-900 dark:text-slate-100"
              >
                {highlights.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.bookTitle} — “{h.quoteText.slice(0, 52)}...”
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Template Picker */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              Beautification template
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {QUOTE_TEMPLATES.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTemplate(t.id)}
                  className={`p-3 rounded-xl border text-left transition-colors ${
                    template === t.id
                      ? 'border-[#13294B] bg-[#13294B]/5 dark:border-[#6CA0DC] dark:bg-[#6CA0DC]/10'
                      : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {t.label}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                    {t.description}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* Aspect Ratio */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              Canvas format
            </p>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'square', label: 'Square 1:1' },
                  { id: 'portrait', label: 'Portrait 4:5' },
                  { id: 'story', label: 'Story 9:16' },
                ] as const
              ).map((r) => (
                <button
                  key={r.id}
                  onClick={() => setRatio(r.id)}
                  className={`min-h-[40px] rounded-lg text-xs font-medium border transition-colors ${
                    ratio === r.id
                      ? 'border-[#13294B] bg-[#13294B] text-white'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          {/* Color Palette */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                Color palette
              </p>
              <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                <label className="inline-flex items-center gap-1 cursor-pointer">
                  BG
                  <input
                    type="color"
                    value={palette.bg}
                    onChange={(e) => setPalette({ ...palette, bg: e.target.value, id: 'custom' })}
                    className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent"
                  />
                </label>
                <label className="inline-flex items-center gap-1 cursor-pointer">
                  Ink
                  <input
                    type="color"
                    value={palette.text}
                    onChange={(e) => setPalette({ ...palette, text: e.target.value, id: 'custom' })}
                    className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent"
                  />
                </label>
                <label className="inline-flex items-center gap-1 cursor-pointer">
                  Accent
                  <input
                    type="color"
                    value={palette.accent}
                    onChange={(e) =>
                      setPalette({ ...palette, accent: e.target.value, id: 'custom' })
                    }
                    className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent"
                  />
                </label>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {QUOTE_PALETTES.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setPalette(p)}
                  className={`flex items-center gap-2.5 p-2.5 min-h-[42px] rounded-lg border text-left transition-colors ${
                    palette.id === p.id
                      ? 'border-[#13294B] dark:border-[#6CA0DC] bg-slate-50 dark:bg-slate-800'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <span
                    className="w-6 h-6 rounded-md shrink-0 border border-black/10"
                    style={{
                      background: `linear-gradient(135deg, ${p.bg} 55%, ${p.accent} 55%)`,
                    }}
                  />
                  <span className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate">
                    {p.label}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Font Picker */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              Typography
            </p>
            <div className="flex flex-wrap gap-2">
              {QUOTE_FONTS.map((f) => (
                <button
                  key={f.id}
                  onClick={() => setFontId(f.id)}
                  className={`px-3.5 py-2 min-h-[38px] rounded-lg text-xs border transition-colors ${
                    fontId === f.id
                      ? 'border-[#13294B] bg-[#13294B] text-white'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                  style={{ fontFamily: f.family }}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Citation Format */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              Citation format
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(['editorial', 'apa', 'mla', 'chicago'] as CitationStyle[]).map((style) => (
                <button
                  key={style}
                  onClick={() => setCitationStyle(style)}
                  className={`min-h-[38px] rounded-lg text-xs font-medium border transition-colors ${
                    citationStyle === style
                      ? 'border-[#13294B] bg-[#13294B] text-white'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {CITATION_STYLE_LABELS[style]}
                </button>
              ))}
            </div>
          </div>

          {/* Editable Passage & Attribution */}
          <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <textarea
              rows={3}
              maxLength={2000}
              value={quoteText}
              onChange={(e) => setQuoteText(e.target.value)}
              placeholder="Quote passage..."
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0E1116] p-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#13294B]/40"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                value={bookAuthor}
                onChange={(e) => setBookAuthor(e.target.value)}
                placeholder="Author"
                className="min-h-[40px] px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0E1116] text-slate-900 dark:text-slate-100"
              />
              <input
                type="text"
                value={bookTitle}
                onChange={(e) => setBookTitle(e.target.value)}
                placeholder="Book Title"
                className="min-h-[40px] px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0E1116] text-slate-900 dark:text-slate-100"
              />
              <input
                type="text"
                value={publicationYear}
                onChange={(e) => setPublicationYear(e.target.value)}
                placeholder="Year (e.g., 1887)"
                className="min-h-[40px] px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0E1116] text-slate-900 dark:text-slate-100"
              />
              <input
                type="number"
                min={1}
                value={pageNumber}
                onChange={(e) => setPageNumber(Math.max(1, Number(e.target.value) || 1))}
                placeholder="Page #"
                className="min-h-[40px] px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0E1116] text-slate-900 dark:text-slate-100 tabular-nums"
              />
            </div>

            <div className="flex flex-wrap items-center gap-5 pt-1 text-xs text-slate-700 dark:text-slate-300">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeNote}
                  onChange={(e) => setIncludeNote(e.target.checked)}
                  className="rounded border-slate-300 accent-[#13294B]"
                />
                Include reader side note
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeBrandMark}
                  onChange={(e) => setIncludeBrandMark(e.target.checked)}
                  className="rounded border-slate-300 accent-[#13294B]"
                />
                Include Inkline mark
              </label>
            </div>
          </div>
        </div>
      </div>

      {/* Share Card Social Modal */}
      {showShareModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4"
          onClick={() => setShowShareModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#171B22] p-6 space-y-5 max-h-[92vh] overflow-y-auto"
          >
            <div className="sm:hidden w-10 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto -mt-2 mb-1" />

            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-slate-50">
                  Share Card
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Choose a social platform to post your quote card image and citation.
                </p>
              </div>
              <button
                onClick={() => setShowShareModal(false)}
                aria-label="Close share dialog"
                className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-start">
              {/* Image preview inside Share modal */}
              <div className="sm:col-span-5 space-y-2.5">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-[#0E1116] p-3 flex items-center justify-center">
                  {previewDataUrl && (
                    <img
                      src={previewDataUrl}
                      alt={`Quote card from ${bookTitle}`}
                      className="w-full h-auto max-h-[280px] object-contain rounded-lg shadow-sm"
                    />
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={async () => {
                      const ok = await copyCanvasImageToClipboard();
                      setModalFeedback(
                        ok
                          ? 'Quote image copied! Paste (Ctrl+V / ⌘V) into any post.'
                          : 'Clipboard image copy is unavailable here — tap Save PNG instead.',
                      );
                    }}
                    className="min-h-[38px] inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    {copiedImage ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        Copied
                      </>
                    ) : (
                      <>
                        <ImageIcon className="w-3.5 h-3.5" />
                        Copy Image
                      </>
                    )}
                  </button>
                  <button
                    onClick={() => {
                      triggerDownloadPng();
                      setModalFeedback(`Saved ${getFileSlug()} to your device.`);
                    }}
                    className="min-h-[38px] inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Save PNG
                  </button>
                </div>
              </div>

              {/* Social Media Platform Buttons */}
              <div className="sm:col-span-7 space-y-3">
                {canNativeShareFiles && (
                  <button
                    onClick={handleNativeFileShare}
                    className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#13294B] text-white text-sm font-medium hover:bg-[#0D1E38] transition-colors"
                  >
                    <Share2 className="w-4 h-4" />
                    Share Image Directly via Apps
                  </button>
                )}

                <div className="grid grid-cols-2 gap-2.5">
                  {SOCIAL_PLATFORMS.map((platform) =>
                    canNativeShareFiles ? (
                      <button
                        key={platform.id}
                        onClick={() => handleSocialPlatformClick(platform)}
                        className={`min-h-[52px] px-3.5 py-2.5 rounded-xl flex flex-col items-start justify-center text-left transition-colors ${platform.colorClass}`}
                      >
                        <span className="text-sm font-semibold leading-tight">{platform.name}</span>
                        <span className="text-[11px] opacity-85 leading-tight mt-0.5">
                          {platform.actionHint}
                        </span>
                      </button>
                    ) : (
                      <a
                        key={platform.id}
                        href={platform.getUrl(fullCaption)}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => {
                          handleSocialPlatformClick(platform);
                        }}
                        className={`min-h-[52px] px-3.5 py-2.5 rounded-xl flex items-center justify-between gap-2 text-left transition-colors ${platform.colorClass}`}
                      >
                        <div>
                          <span className="block text-sm font-semibold leading-tight">
                            {platform.name}
                          </span>
                          <span className="block text-[11px] opacity-85 leading-tight mt-0.5">
                            {platform.actionHint}
                          </span>
                        </div>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-85" />
                      </a>
                    ),
                  )}
                </div>

                <div className="rounded-xl bg-slate-50 dark:bg-[#0E1116] border border-slate-200/80 dark:border-slate-800 p-3 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                      Caption ready to post
                    </span>
                    <button
                      onClick={handleCopyCaption}
                      className="text-[11px] font-medium text-[#13294B] dark:text-[#7FB2EC] hover:underline"
                    >
                      {copiedCaption ? 'Copied!' : 'Copy text'}
                    </button>
                  </div>
                  <p className="text-xs text-slate-700 dark:text-slate-300 line-clamp-3 whitespace-pre-line">
                    {fullCaption}
                  </p>
                </div>

                <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                  {canNativeShareFiles
                    ? 'Your device attaches the PNG quote image directly into Facebook, Instagram, Threads, and other apps.'
                    : 'Clicking any network automatically copies the quote image to your clipboard and downloads it so you can press Paste (Ctrl+V / ⌘V) or upload it straight into the post composer.'}
                </p>

                {modalFeedback && (
                  <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 px-3 py-2 text-xs text-emerald-900 dark:text-emerald-200">
                    {modalFeedback}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
