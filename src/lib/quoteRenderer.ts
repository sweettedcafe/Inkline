import { CitationStyle } from '../types';
import { formatAttributionLine, formatProperQuote } from './citations';

export type QuoteTemplateId =
  | 'broadsheet'
  | 'minimal-ink'
  | 'twilight'
  | 'bookplate'
  | 'swiss-grid'
  | 'botanical';

export type QuoteAspectRatio = 'square' | 'portrait' | 'story';

export interface QuotePalette {
  id: string;
  label: string;
  bg: string;
  bgSecondary: string;
  text: string;
  muted: string;
  accent: string;
}

export const QUOTE_PALETTES: QuotePalette[] = [
  {
    id: 'paper-cobalt',
    label: 'Stone & Cobalt',
    bg: '#F7F7F4',
    bgSecondary: '#ECEEEB',
    text: '#14171D',
    muted: '#555E6B',
    accent: '#1E3A5F',
  },
  {
    id: 'midnight-ink',
    label: 'Midnight Ink',
    bg: '#101622',
    bgSecondary: '#1B263B',
    text: '#F3F5F8',
    muted: '#9BA8BC',
    accent: '#EAB308',
  },
  {
    id: 'prussian-twilight',
    label: 'Prussian Night',
    bg: '#152A47',
    bgSecondary: '#244670',
    text: '#F8FAFC',
    muted: '#BFD0E4',
    accent: '#FACC15',
  },
  {
    id: 'sage-linen',
    label: 'Botanical Sage',
    bg: '#EEF2EC',
    bgSecondary: '#DDE5D9',
    text: '#1C261E',
    muted: '#526255',
    accent: '#2F5233',
  },
  {
    id: 'obsidian-chalk',
    label: 'Obsidian',
    bg: '#141414',
    bgSecondary: '#232323',
    text: '#FAFAFA',
    muted: '#A1A1AA',
    accent: '#60A5FA',
  },
  {
    id: 'pearl-slate',
    label: 'Mist & Slate',
    bg: '#EEF1F6',
    bgSecondary: '#DFE5EE',
    text: '#16202C',
    muted: '#516072',
    accent: '#334155',
  },
];

export interface QuoteFontOption {
  id: string;
  label: string;
  family: string;
  italic?: boolean;
}

export const QUOTE_FONTS: QuoteFontOption[] = [
  { id: 'fraunces', label: 'Fraunces', family: '"Fraunces", Georgia, serif' },
  {
    id: 'cormorant',
    label: 'Cormorant',
    family: '"Cormorant Garamond", Georgia, serif',
    italic: true,
  },
  { id: 'playfair', label: 'Playfair', family: '"Playfair Display", Georgia, serif' },
  { id: 'jakarta', label: 'Plus Jakarta', family: '"Plus Jakarta Sans", sans-serif' },
  { id: 'mono', label: 'IBM Plex Mono', family: '"IBM Plex Mono", monospace' },
];

export const QUOTE_TEMPLATES: { id: QuoteTemplateId; label: string; description: string }[] = [
  { id: 'broadsheet', label: 'Broadsheet', description: 'Refined literary journal frame' },
  { id: 'minimal-ink', label: 'Minimal Ink', description: 'Generous negative space' },
  { id: 'twilight', label: 'Gradient Dusk', description: 'Deep atmospheric backdrop' },
  { id: 'bookplate', label: 'Bookplate', description: 'Classic ex-libris border' },
  { id: 'swiss-grid', label: 'Editorial Rule', description: 'Crisp hairline typography' },
  { id: 'botanical', label: 'Folio Arch', description: 'Soft arched folio composition' },
];

export interface RenderQuoteOptions {
  quoteText: string;
  bookTitle: string;
  bookAuthor: string;
  publicationYear: string;
  chapterTitle?: string;
  pageNumber?: number;
  noteText?: string;
  includeNote: boolean;
  includeBrandMark: boolean;
  citationStyle: CitationStyle;
  template: QuoteTemplateId;
  palette: QuotePalette;
  font: QuoteFontOption;
  ratio: QuoteAspectRatio;
}

function getDimensions(ratio: QuoteAspectRatio): { width: number; height: number } {
  switch (ratio) {
    case 'portrait':
      return { width: 1080, height: 1350 };
    case 'story':
      return { width: 1080, height: 1920 };
    case 'square':
    default:
      return { width: 1080, height: 1080 };
  }
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = '';

  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export function renderQuoteToCanvas(canvas: HTMLCanvasElement, opts: RenderQuoteOptions): void {
  const { width, height } = getDimensions(opts.ratio);
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const { palette, template } = opts;

  // Base background
  if (template === 'twilight') {
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, palette.bg);
    grad.addColorStop(1, palette.bgSecondary);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Soft radial vignette glow
    const rad = ctx.createRadialGradient(width * 0.8, height * 0.2, 40, width * 0.8, height * 0.2, width * 0.75);
    rad.addColorStop(0, `${palette.accent}24`);
    rad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, width, height);
  } else {
    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, width, height);
  }

  // Template structural ornaments
  if (template === 'broadsheet') {
    ctx.strokeStyle = `${palette.text}20`;
    ctx.lineWidth = 2;
    ctx.strokeRect(56, 56, width - 112, height - 112);

    ctx.fillStyle = palette.accent;
    ctx.fillRect(96, 118, 56, 4);
  } else if (template === 'bookplate') {
    ctx.strokeStyle = `${palette.accent}88`;
    ctx.lineWidth = 3;
    ctx.strokeRect(64, 64, width - 128, height - 128);
    ctx.strokeStyle = `${palette.text}24`;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(82, 82, width - 164, height - 164);

    // Top small ex libris label
    ctx.fillStyle = palette.muted;
    ctx.font = '500 22px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('EX LIBRIS · INKLINE', width / 2, 132);
  } else if (template === 'swiss-grid') {
    ctx.fillStyle = palette.bgSecondary;
    ctx.fillRect(0, 0, width, 16);
    ctx.strokeStyle = `${palette.text}1F`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(96, 148);
    ctx.lineTo(width - 96, 148);
    ctx.moveTo(96, height - 156);
    ctx.lineTo(width - 96, height - 156);
    ctx.stroke();
  } else if (template === 'botanical') {
    ctx.fillStyle = palette.bgSecondary;
    ctx.beginPath();
    const archX = 92;
    const archY = 92;
    const archW = width - 184;
    const archH = height - 184;
    const archR = archW / 2;
    ctx.moveTo(archX, archY + archH);
    ctx.lineTo(archX, archY + Math.min(archR, 260));
    ctx.arcTo(archX, archY, archX + archW / 2, archY, archW / 2);
    ctx.arcTo(archX + archW, archY, archX + archW, archY + Math.min(archR, 260), archW / 2);
    ctx.lineTo(archX + archW, archY + archH);
    ctx.closePath();
    ctx.fill();
  }

  // Layout parameters
  const padX = template === 'bookplate' || template === 'botanical' ? 148 : 112;
  const maxTextW = width - padX * 2;
  const isCentered = template === 'bookplate' || template === 'botanical';
  const textX = isCentered ? width / 2 : padX;
  ctx.textAlign = isCentered ? 'center' : 'left';

  // Proper quoted passage
  const quoted = formatProperQuote(opts.quoteText);
  let fontSize = quoted.length > 260 ? 36 : quoted.length > 160 ? 44 : 54;
  if (opts.font.id === 'mono') fontSize = Math.round(fontSize * 0.78);
  if (opts.ratio === 'story') fontSize = Math.round(fontSize * 1.06);

  const fontStyle = opts.font.italic ? 'italic' : 'normal';
  ctx.font = `${fontStyle} 600 ${fontSize}px ${opts.font.family}`;
  let lines = wrapLines(ctx, quoted, maxTextW);

  // Shrink slightly if too many lines
  while (lines.length > (opts.ratio === 'square' ? 9 : 13) && fontSize > 26) {
    fontSize -= 3;
    ctx.font = `${fontStyle} 600 ${fontSize}px ${opts.font.family}`;
    lines = wrapLines(ctx, quoted, maxTextW);
  }

  const lineHeight = fontSize * 1.38;
  const quoteBlockH = lines.length * lineHeight;

  // Attribution & optional note sizing
  const attribution = formatAttributionLine(opts, opts.citationStyle);
  ctx.font = '600 26px "Plus Jakarta Sans", sans-serif';
  const attrLines = wrapLines(ctx, attribution, maxTextW);

  const cleanNote = opts.includeNote && opts.noteText ? opts.noteText.trim() : '';
  let noteLines: string[] = [];
  if (cleanNote) {
    ctx.font = 'italic 400 24px "Plus Jakarta Sans", sans-serif';
    noteLines = wrapLines(ctx, `Note: ${cleanNote}`, maxTextW).slice(0, 3);
  }

  const totalContentH =
    quoteBlockH +
    48 +
    attrLines.length * 36 +
    (noteLines.length > 0 ? 34 + noteLines.length * 34 : 0);

  let cursorY = Math.max(210, (height - totalContentH) / 2);

  // Oversized subtle opening glyph for Minimal & Twilight
  if (template === 'minimal-ink' || template === 'twilight') {
    ctx.fillStyle = `${palette.accent}55`;
    ctx.font = '700 120px "Fraunces", Georgia, serif';
    ctx.fillText('“', textX, cursorY - 12);
  }

  // Draw quote lines
  ctx.fillStyle = palette.text;
  ctx.font = `${fontStyle} 600 ${fontSize}px ${opts.font.family}`;
  for (const line of lines) {
    ctx.fillText(line, textX, cursorY);
    cursorY += lineHeight;
  }

  // Hairline divider before attribution
  cursorY += 20;
  ctx.fillStyle = palette.accent;
  if (isCentered) {
    ctx.fillRect(width / 2 - 28, cursorY, 56, 3);
  } else {
    ctx.fillRect(padX, cursorY, 48, 3);
  }
  cursorY += 42;

  // Draw attribution line
  ctx.fillStyle = palette.text;
  ctx.font = '600 25px "Plus Jakarta Sans", sans-serif';
  for (const aLine of attrLines) {
    ctx.fillText(aLine, textX, cursorY);
    cursorY += 36;
  }

  // Draw optional chapter meta
  if (opts.chapterTitle) {
    ctx.fillStyle = palette.muted;
    ctx.font = '400 21px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(opts.chapterTitle, textX, cursorY + 4);
    cursorY += 32;
  }

  // Draw optional side note
  if (noteLines.length > 0) {
    cursorY += 24;
    ctx.fillStyle = palette.muted;
    ctx.font = 'italic 400 23px "Plus Jakarta Sans", sans-serif';
    for (const nLine of noteLines) {
      ctx.fillText(nLine, textX, cursorY);
      cursorY += 34;
    }
  }

  // Subtle brand signature footer
  if (opts.includeBrandMark) {
    const footerY = height - (template === 'swiss-grid' ? 96 : 92);
    ctx.textAlign = 'left';
    ctx.fillStyle = palette.muted;
    ctx.font = '600 24px "Fraunces", Georgia, serif';
    ctx.fillText('Inkline', padX, footerY);
  }
}
