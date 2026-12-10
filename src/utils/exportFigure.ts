import { getElementColor } from '../crystal/elements';
import type {
  CrystalStructure,
  ElementSymbol,
  ExportBg,
  PaletteId,
  ViewPreset,
} from '../crystal/types';

export interface ExportOptions {
  scale: 2 | 4;
  bg: ExportBg;
  includeScaleBar: boolean;
  includeLegend: boolean;
  includeTitleBadge: boolean;
}

export interface SnapshotContext {
  structure: CrystalStructure;
  palette: PaletteId;
  viewPreset: ViewPreset;
  elements: ElementSymbol[];
  /** Current screen CSS pixels per Ångström (calibrated from live camera) */
  pixelsPerAngstrom: number;
  /** Render the Three.js scene cleanly at requested multiplier & background */
  captureWebGL: (scale: number, bg: ExportBg) => HTMLCanvasElement | null;
}

let registeredCapture: SnapshotContext['captureWebGL'] | null = null;
let livePixelsPerAngstrom = 40;

export function registerSceneExporter(fn: SnapshotContext['captureWebGL'] | null) {
  registeredCapture = fn;
}

export function setLivePixelsPerAngstrom(pxPerA: number) {
  if (Number.isFinite(pxPerA) && pxPerA > 0.5) {
    livePixelsPerAngstrom = pxPerA;
  }
}

export function getLivePixelsPerAngstrom(): number {
  return livePixelsPerAngstrom;
}

function chooseScaleBarAngstroms(pxPerA: number, canvasCssWidth: number): number {
  const targetPx = Math.min(180, Math.max(80, canvasCssWidth * 0.14));
  const candidates = [1, 2, 5, 10, 20];
  let best = 2;
  let bestDiff = Infinity;
  for (const c of candidates) {
    const diff = Math.abs(c * pxPerA - targetPx);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = c;
    }
  }
  return best;
}

const PRESET_LABEL: Record<ViewPreset, string> = {
  a: '[100]',
  b: '[010]',
  c: '[001]',
  '110': '[110]',
  '111': '[111]',
  iso: '3D Iso',
};

/**
 * Render and download a publication-grade 2× / 4× PNG figure with optional
 * calibrated Ångström scale bar, element legend, and formula/projection badge.
 */
export function exportPublicationFigure(
  options: ExportOptions,
  meta: {
    structure: CrystalStructure;
    palette: PaletteId;
    viewPreset: ViewPreset;
    elements: ElementSymbol[];
    cssWidth: number;
  },
): boolean {
  if (!registeredCapture) return false;

  const glCanvas = registeredCapture(options.scale, options.bg);
  if (!glCanvas) return false;

  const out = document.createElement('canvas');
  out.width = glCanvas.width;
  out.height = glCanvas.height;
  const ctx = out.getContext('2d');
  if (!ctx) return false;

  // Fill solid background unless transparent
  if (options.bg === 'paper') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, out.width, out.height);
  } else if (options.bg === 'dark') {
    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, out.width, out.height);
  }

  ctx.drawImage(glCanvas, 0, 0);

  const s = out.width / Math.max(1, meta.cssWidth);
  const isDark = options.bg === 'dark';
  const ink = isDark ? '#f1f5f9' : '#0f172a';
  const subInk = isDark ? '#94a3b8' : '#475569';
  const cardBg = isDark
    ? 'rgba(15, 23, 42, 0.84)'
    : options.bg === 'transparent'
      ? 'rgba(255, 255, 255, 0.88)'
      : 'rgba(255, 255, 255, 0.94)';
  const borderCol = isDark ? 'rgba(148, 163, 184, 0.28)' : 'rgba(15, 23, 42, 0.14)';
  const pad = Math.round(24 * s);

  const drawRoundRect = (
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
  ) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  };

  // 1. Formula & Projection Badge (top-left)
  if (options.includeTitleBadge) {
    const titleFont = `700 ${Math.round(22 * s)}px "Inter", "Segoe UI", system-ui, sans-serif`;
    const subFont = `500 ${Math.round(12 * s)}px "JetBrains Mono", "Consolas", monospace`;
    const title = meta.structure.formula;
    const subtitle = `${meta.structure.spaceGroup}   ·   View ${PRESET_LABEL[meta.viewPreset]}`;

    ctx.font = titleFont;
    const tw = ctx.measureText(title).width;
    ctx.font = subFont;
    const sw = ctx.measureText(subtitle).width;
    const boxW = Math.max(tw, sw) + 32 * s;
    const boxH = 56 * s;

    drawRoundRect(pad, pad, boxW, boxH, 10 * s);
    ctx.fillStyle = cardBg;
    ctx.fill();
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = Math.max(1, 1.2 * s);
    ctx.stroke();

    ctx.fillStyle = ink;
    ctx.font = titleFont;
    ctx.textBaseline = 'top';
    ctx.fillText(title, pad + 16 * s, pad + 10 * s);

    ctx.fillStyle = subInk;
    ctx.font = subFont;
    ctx.fillText(subtitle, pad + 16 * s, pad + 36 * s);
  }

  // 2. Element Legend (top-right)
  if (options.includeLegend && meta.elements.length > 0) {
    const font = `600 ${Math.round(13 * s)}px "Inter", "Segoe UI", system-ui, sans-serif`;
    ctx.font = font;
    const itemGap = 16 * s;
    const dotR = 6.5 * s;
    let totalW = 24 * s;
    const widths = meta.elements.map((el) => {
      const w = dotR * 2 + 7 * s + ctx.measureText(el).width;
      totalW += w + itemGap;
      return w;
    });
    totalW -= itemGap;
    const boxH = 36 * s;
    const bx = out.width - pad - totalW;
    const by = pad;

    drawRoundRect(bx, by, totalW, boxH, 10 * s);
    ctx.fillStyle = cardBg;
    ctx.fill();
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = Math.max(1, 1.2 * s);
    ctx.stroke();

    let cx = bx + 12 * s;
    const cy = by + boxH / 2;
    meta.elements.forEach((el, idx) => {
      const color = getElementColor(el, meta.palette);
      ctx.beginPath();
      ctx.arc(cx + dotR, cy, dotR, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.45)' : 'rgba(15,23,42,0.35)';
      ctx.lineWidth = Math.max(1, 1 * s);
      ctx.stroke();

      ctx.fillStyle = ink;
      ctx.font = font;
      ctx.textBaseline = 'middle';
      ctx.fillText(el, cx + dotR * 2 + 7 * s, cy + 0.5 * s);
      cx += widths[idx] + itemGap;
    });
  }

  // 3. Calibrated Ångström Scale Bar (bottom-right)
  if (options.includeScaleBar) {
    const angstroms = chooseScaleBarAngstroms(
      livePixelsPerAngstrom,
      meta.cssWidth,
    );
    const barPx = angstroms * livePixelsPerAngstrom * s;
    const label = `${angstroms} Å`;
    const font = `700 ${Math.round(13 * s)}px "JetBrains Mono", "Consolas", monospace`;
    ctx.font = font;

    const boxW = Math.max(barPx, ctx.measureText(label).width) + 28 * s;
    const boxH = 44 * s;
    const bx = out.width - pad - boxW;
    const by = out.height - pad - boxH;

    drawRoundRect(bx, by, boxW, boxH, 8 * s);
    ctx.fillStyle = cardBg;
    ctx.fill();
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = Math.max(1, 1.2 * s);
    ctx.stroke();

    const barX = bx + (boxW - barPx) / 2;
    const barY = by + 29 * s;
    const barH = Math.max(2, 3 * s);
    ctx.fillStyle = ink;
    ctx.fillRect(barX, barY, barPx, barH);
    // End ticks
    ctx.fillRect(barX, barY - 4 * s, Math.max(1.5, 2 * s), barH + 8 * s);
    ctx.fillRect(
      barX + barPx - Math.max(1.5, 2 * s),
      barY - 4 * s,
      Math.max(1.5, 2 * s),
      barH + 8 * s,
    );

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(label, bx + boxW / 2, by + 7 * s);
    ctx.textAlign = 'start';
  }

  const filename = `${meta.structure.formulaPlain}_${PRESET_LABEL[meta.viewPreset].replace(/[^a-zA-Z0-9]/g, '')}_${options.scale}x_${options.bg}.png`;
  const url = out.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  return true;
}
