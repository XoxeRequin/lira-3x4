import {
  LayoutConfig,
  PHOTO_3X4_H,
  PHOTO_3X4_W,
  PPCM,
  PPMM,
  SHEET_PORTRAIT_H,
  SHEET_PORTRAIT_W,
} from '../types/layout';

export interface PixelRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ComputedSheetGeometry {
  photoRects: PixelRect[];
  calendarRect: PixelRect;
  miniPhotoRect: PixelRect;
  miniBorderPx: number;
}

export function computeSheetGeometry(config: LayoutConfig): ComputedSheetGeometry {
  const startX = 87 + Math.round(config.gridOffsetXMm * PPMM);
  const startY = 91 + Math.round(config.gridOffsetYMm * PPMM);
  const gapX = Math.round(config.gridGapHMm * PPMM);
  const gapY = Math.round(config.gridGapVMm * PPMM);

  const photoRects: PixelRect[] = [];
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 3; col++) {
      photoRects.push({
        x: startX + col * (PHOTO_3X4_W + gapX),
        y: startY + row * (PHOTO_3X4_H + gapY),
        w: PHOTO_3X4_W,
        h: PHOTO_3X4_H,
      });
    }
  }

  const calendarRect: PixelRect = {
    x: Math.round(config.calXCm * PPCM),
    y: Math.round(config.calYCm * PPCM),
    w: Math.round(config.calWCm * PPCM),
    h: Math.round(config.calHCm * PPCM),
  };

  const miniW = Math.max(30, Math.round(config.miniWCm * PPCM));
  const miniH = Math.round(miniW * (4 / 3));
  const miniPhotoRect: PixelRect = {
    x: Math.round(config.miniXCm * PPCM),
    y: Math.round(config.miniYCm * PPCM),
    w: miniW,
    h: miniH,
  };

  return {
    photoRects,
    calendarRect,
    miniPhotoRect,
    miniBorderPx: Math.max(0, Math.round(config.miniBorderMm * PPMM)),
  };
}

/**
 * Draws an image into target rect using centered cover-fit (aspect-fill)
 * so pre-cropped 3x4 photos fill the exact 900x1200 or 676x901 box without distortion.
 */
function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: CanvasImageSource,
  srcW: number,
  srcH: number,
  dx: number,
  dy: number,
  dw: number,
  dh: number
) {
  if (!srcW || !srcH || dw <= 0 || dh <= 0) return;

  const srcRatio = srcW / srcH;
  const dstRatio = dw / dh;

  let sx = 0;
  let sy = 0;
  let sw = srcW;
  let sh = srcH;

  if (Math.abs(srcRatio - dstRatio) > 0.002) {
    if (srcRatio > dstRatio) {
      sw = srcH * dstRatio;
      sx = (srcW - sw) / 2;
    } else {
      sh = srcW / dstRatio;
      sy = (srcH - sh) / 2;
    }
  }

  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

function getSourceDimensions(img: CanvasImageSource): { w: number; h: number } {
  if (img instanceof HTMLImageElement) {
    return { w: img.naturalWidth || img.width, h: img.naturalHeight || img.height };
  }
  if (img instanceof HTMLCanvasElement) {
    return { w: img.width, h: img.height };
  }
  if (typeof ImageBitmap !== 'undefined' && img instanceof ImageBitmap) {
    return { w: img.width, h: img.height };
  }
  return { w: 0, h: 0 };
}

export interface RenderOptions {
  config: LayoutConfig;
  photoImg: CanvasImageSource | null;
  calendarImg: CanvasImageSource | null;
  isExport: boolean;
  isDraggingMini?: boolean;
  isHoveringMini?: boolean;
}

export function renderSheetToCanvas(
  canvas: HTMLCanvasElement,
  options: RenderOptions
): void {
  const { config, photoImg, calendarImg, isExport, isDraggingMini, isHoveringMini } = options;
  const isLandscape = config.orientation === 'landscape';

  const targetW = isLandscape ? SHEET_PORTRAIT_H : SHEET_PORTRAIT_W;
  const targetH = isLandscape ? SHEET_PORTRAIT_W : SHEET_PORTRAIT_H;

  if (canvas.width !== targetW) canvas.width = targetW;
  if (canvas.height !== targetH) canvas.height = targetH;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // 1. Sheet background
  ctx.save();
  ctx.fillStyle = config.sheetBgColor || '#FFFFFF';
  ctx.fillRect(0, 0, targetW, targetH);

  // Rotate coordinate space if Landscape (15x10 cm @ 300 ppcm)
  if (isLandscape) {
    ctx.translate(0, targetH);
    ctx.rotate(-Math.PI / 2);
  }

  const geom = computeSheetGeometry(config);

  // 2. Top 6 Photos (3x4 cm = 900x1200 px)
  geom.photoRects.forEach((rect, idx) => {
    if (photoImg) {
      const { w, h } = getSourceDimensions(photoImg);
      drawImageCover(ctx, photoImg, w, h, rect.x, rect.y, rect.w, rect.h);
    } else if (!isExport) {
      // Preview-only clean placeholder frame
      ctx.save();
      ctx.fillStyle = '#F3F4F6';
      ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 4;
      ctx.setLineDash([18, 14]);
      ctx.strokeRect(rect.x + 2, rect.y + 2, rect.w - 4, rect.h - 4);
      ctx.setLineDash([]);

      ctx.fillStyle = '#64748B';
      ctx.font = '600 54px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`Foto 3×4 #${idx + 1}`, rect.x + rect.w / 2, rect.y + rect.h / 2 - 36);

      ctx.fillStyle = '#94A3B8';
      ctx.font = '500 34px "JetBrains Mono", monospace';
      ctx.fillText('900 × 1200 px', rect.x + rect.w / 2, rect.y + rect.h / 2 + 28);
      ctx.restore();
    }
  });

  // 3. Cut lines around the 6 photos
  const shouldDrawCutLines =
    config.cutLinesMode === 'both' || (!isExport && config.cutLinesMode === 'preview');

  if (shouldDrawCutLines) {
    ctx.save();
    ctx.strokeStyle = isExport ? 'rgba(120, 120, 120, 0.45)' : 'rgba(15, 23, 42, 0.45)';
    ctx.lineWidth = isExport ? 2 : 3;
    geom.photoRects.forEach((rect) => {
      ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);
    });
    ctx.restore();
  }

  // 4. Pocket Calendar (2027.jpg)
  const cal = geom.calendarRect;
  if (calendarImg) {
    const { w, h } = getSourceDimensions(calendarImg);
    if (w && h) {
      ctx.drawImage(calendarImg, cal.x, cal.y, cal.w, cal.h);
    }
  } else if (!isExport) {
    // Preview-only empty calendar hint
    ctx.save();
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(cal.x, cal.y, cal.w, cal.h);
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 4;
    ctx.setLineDash([20, 16]);
    ctx.strokeRect(cal.x + 2, cal.y + 2, cal.w - 4, cal.h - 4);
    ctx.setLineDash([]);
    ctx.fillStyle = '#64748B';
    ctx.font = '600 56px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Área do Calendário de Bolso (2027)', cal.x + cal.w / 2, cal.y + cal.h / 2 - 36);
    ctx.fillStyle = '#94A3B8';
    ctx.font = '500 36px "JetBrains Mono", monospace';
    ctx.fillText('2842 × 1895 px · 9,47 × 6,32 cm', cal.x + cal.w / 2, cal.y + cal.h / 2 + 34);
    ctx.restore();
  }

  // 5. Mini 3x4 Photo ON TOP of Calendar
  if (config.showMiniPhoto) {
    const mini = geom.miniPhotoRect;
    const border = geom.miniBorderPx;

    if (border > 0 && (photoImg || !isExport)) {
      ctx.save();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(
        mini.x - border,
        mini.y - border,
        mini.w + border * 2,
        mini.h + border * 2
      );
      ctx.restore();
    }

    if (photoImg) {
      const { w, h } = getSourceDimensions(photoImg);
      drawImageCover(ctx, photoImg, w, h, mini.x, mini.y, mini.w, mini.h);
    } else if (!isExport) {
      ctx.save();
      ctx.fillStyle = 'rgba(241, 245, 249, 0.92)';
      ctx.fillRect(mini.x, mini.y, mini.w, mini.h);
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 4;
      ctx.setLineDash([14, 10]);
      ctx.strokeRect(mini.x + 2, mini.y + 2, mini.w - 4, mini.h - 4);
      ctx.setLineDash([]);

      ctx.fillStyle = '#334155';
      ctx.font = '600 40px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Mini 3×4', mini.x + mini.w / 2, mini.y + mini.h / 2 - 22);
      ctx.fillStyle = '#64748B';
      ctx.font = '500 28px "JetBrains Mono", monospace';
      ctx.fillText(`${mini.w}×${mini.h}`, mini.x + mini.w / 2, mini.y + mini.h / 2 + 26);
      ctx.restore();
    }

    // Preview-only interactive drag highlight around mini-photo
    if (!isExport && (isDraggingMini || isHoveringMini)) {
      ctx.save();
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 8;
      ctx.strokeRect(mini.x - border, mini.y - border, mini.w + border * 2, mini.h + border * 2);

      // Corner handle dots (preview only)
      const handleSize = 24;
      ctx.fillStyle = '#F59E0B';
      const corners = [
        [mini.x - border, mini.y - border],
        [mini.x + mini.w + border, mini.y - border],
        [mini.x - border, mini.y + mini.h + border],
        [mini.x + mini.w + border, mini.y + mini.h + border],
      ];
      corners.forEach(([cx, cy]) => {
        ctx.fillRect(cx - handleSize / 2, cy - handleSize / 2, handleSize, handleSize);
      });
      ctx.restore();
    }
  }

  ctx.restore();
}

/**
 * Generates an accurate built-in 2027 pocket calendar (2842 x 1895 px @ 300 ppcm)
 * with the reserved right-hand mini-photo box at the exact SVG position,
 * so the app works immediately even before uploading 2027.jpg.
 */
export function createDefaultCalendar2027Canvas(): HTMLCanvasElement {
  const calW = 2842;
  const calH = 1895;
  const c = document.createElement('canvas');
  c.width = calW;
  c.height = calH;
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  // Clean classic photo-lab pocket calendar background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, calW, calH);

  // Subtle decorative border
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 10;
  ctx.strokeRect(18, 18, calW - 36, calH - 36);

  // Top header band
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(28, 28, calW - 56, 210);

  ctx.fillStyle = '#F59E0B';
  ctx.font = '700 108px "Plus Jakarta Sans", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('2027', 74, 134);

  ctx.fillStyle = '#F8FAFC';
  ctx.font = '600 46px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('CALENDÁRIO DE BOLSO · MODELO PADRÃO', 380, 118);
  ctx.fillStyle = '#94A3B8';
  ctx.font = '400 30px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Carregue seu arquivo 2027.jpg na barra lateral para substituir esta arte', 380, 174);

  // 12 months grid on the left side (leaving right area free for mini-photo)
  const months = [
    { name: 'JANEIRO', days: 31, start: 5 },   // Jan 1 2027 = Fri (5)
    { name: 'FEVEREIRO', days: 28, start: 1 }, // Feb 1 2027 = Mon (1)
    { name: 'MARÇO', days: 31, start: 1 },
    { name: 'ABRIL', days: 30, start: 4 },
    { name: 'MAIO', days: 31, start: 6 },
    { name: 'JUNHO', days: 30, start: 2 },
    { name: 'JULHO', days: 31, start: 4 },
    { name: 'AGOSTO', days: 31, start: 0 },
    { name: 'SETEMBRO', days: 30, start: 3 },
    { name: 'OUTUBRO', days: 31, start: 5 },
    { name: 'NOVEMBRO', days: 30, start: 1 },
    { name: 'DEZEMBRO', days: 31, start: 3 },
  ];

  const cols = 4;
  const gridLeft = 64;
  const gridTop = 282;
  const cellW = 472;
  const cellH = 510;

  months.forEach((m, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const mx = gridLeft + col * cellW;
    const my = gridTop + row * cellH;

    // Month title bar
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(mx, my, cellW - 28, 52);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 28px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(m.name, mx + 14, my + 27);

    // Weekday headers
    const week = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
    const colStep = (cellW - 28) / 7;
    ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    week.forEach((wd, wi) => {
      ctx.fillStyle = wi === 0 ? '#DC2626' : '#475569';
      ctx.fillText(wd, mx + colStep * wi + colStep / 2, my + 84);
    });

    // Days
    ctx.font = '500 26px "JetBrains Mono", monospace';
    for (let d = 1; d <= m.days; d++) {
      const slot = m.start + d - 1;
      const dCol = slot % 7;
      const dRow = Math.floor(slot / 7);
      const dx = mx + dCol * colStep + colStep / 2;
      const dy = my + 132 + dRow * 58;
      ctx.fillStyle = dCol === 0 ? '#DC2626' : '#0F172A';
      ctx.fillText(String(d), dx, dy);
    }
  });

  // Right-side reserved mini-photo area matching SVG relative coords:
  // Calendar starts at (87, 2509), Mini-photo starts at (2171, 2833) => local (2084, 324), size 676x901
  const miniLocalX = 2171 - 87;
  const miniLocalY = 2833 - 2509;
  const miniW = 676;
  const miniH = 901;

  ctx.save();
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 4;
  ctx.setLineDash([18, 12]);
  ctx.strokeRect(miniLocalX, miniLocalY, miniW, miniH);
  ctx.setLineDash([]);

  ctx.fillStyle = '#0F172A';
  ctx.textAlign = 'center';
  ctx.font = '700 44px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('LIRA', miniLocalX + miniW / 2, miniLocalY + miniH + 120);
  ctx.fillStyle = '#475569';
  ctx.font = '500 28px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('FOTOGRAFIAS', miniLocalX + miniW / 2, miniLocalY + miniH + 170);
  ctx.restore();

  return c;
}

/**
 * Generates a clean 900x1200 studio sample portrait canvas so operators
 * can test alignment immediately without external URLs.
 */
export function createSamplePortraitCanvas(): HTMLCanvasElement {
  const w = 900;
  const h = 1200;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  // Classic 3x4 studio light gray backdrop
  const grad = ctx.createRadialGradient(w * 0.5, h * 0.42, 80, w * 0.5, h * 0.5, 760);
  grad.addColorStop(0, '#F8FAFC');
  grad.addColorStop(1, '#CBD5E1');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle silhouette for proportion / framing check
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.98, 340, 290, 0, Math.PI, Math.PI * 2);
  ctx.fill();

  // Shirt collar
  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath();
  ctx.moveTo(w * 0.37, h * 0.72);
  ctx.lineTo(w * 0.5, h * 0.86);
  ctx.lineTo(w * 0.63, h * 0.72);
  ctx.closePath();
  ctx.fill();

  // Neck
  ctx.fillStyle = '#E2A988';
  ctx.fillRect(w * 0.42, h * 0.6, w * 0.16, h * 0.16);

  // Head
  ctx.fillStyle = '#F1C2A5';
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.44, 155, 200, 0, 0, Math.PI * 2);
  ctx.fill();

  // Hair
  ctx.fillStyle = '#1E293B';
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.31, 165, 110, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.36, 158, Math.PI * 1.05, Math.PI * 1.95);
  ctx.fill();

  // Subtle framing badge at bottom
  ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
  ctx.fillRect(0, h - 72, w, 72);
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '600 28px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TESTE 3×4 · 900 × 1200 px', w / 2, h - 36);

  return c;
}

export function formatExportFilename(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const yyyy = now.getFullYear();
  const mm = pad(now.getMonth() + 1);
  const dd = pad(now.getDate());
  const hh = pad(now.getHours());
  const min = pad(now.getMinutes());
  return `3x4_calendario_${yyyy}-${mm}-${dd}_${hh}-${min}.jpg`;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1).replace('.', ',')} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(2).replace('.', ',')} MB`;
}

export function exportSheetAsJpeg(options: {
  config: LayoutConfig;
  photoImg: CanvasImageSource | null;
  calendarImg: CanvasImageSource | null;
}): { filename: string; bytes: number; width: number; height: number } {
  const offscreen = document.createElement('canvas');
  renderSheetToCanvas(offscreen, {
    config: options.config,
    photoImg: options.photoImg,
    calendarImg: options.calendarImg,
    isExport: true,
  });

  const dataUrl = offscreen.toDataURL('image/jpeg', 1.0);
  const base64 = dataUrl.split(',')[1] || '';
  const binaryStr = atob(base64);
  const len = binaryStr.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryStr.charCodeAt(i);
  }

  const blob = new Blob([bytes], { type: 'image/jpeg' });
  const blobUrl = URL.createObjectURL(blob);
  const filename = formatExportFilename();

  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);

  return {
    filename,
    bytes: blob.size,
    width: offscreen.width,
    height: offscreen.height,
  };
}

/**
 * Converts pointer coordinates on the displayed preview canvas
 * back into portrait sheet coordinates (0..3000 x 0..4500),
 * supporting both Portrait and Landscape orientations.
 */
export function clientToSheetCoords(
  clientX: number,
  clientY: number,
  canvasEl: HTMLCanvasElement,
  orientation: 'portrait' | 'landscape'
): { x: number; y: number } {
  const rect = canvasEl.getBoundingClientRect();
  if (!rect.width || !rect.height) return { x: 0, y: 0 };

  const normX = (clientX - rect.left) / rect.width;
  const normY = (clientY - rect.top) / rect.height;

  if (orientation === 'portrait') {
    return {
      x: normX * SHEET_PORTRAIT_W,
      y: normY * SHEET_PORTRAIT_H,
    };
  }

  // Inverse of ctx.translate(0, 3000); ctx.rotate(-PI/2);
  // Canvas display coords: cx in [0..4500], cy in [0..3000]
  // Forward: cx = sheetY, cy = 3000 - sheetX
  // Inverse: sheetX = 3000 - cy, sheetY = cx
  const cx = normX * SHEET_PORTRAIT_H;
  const cy = normY * SHEET_PORTRAIT_W;
  return {
    x: SHEET_PORTRAIT_W - cy,
    y: cx,
  };
}
