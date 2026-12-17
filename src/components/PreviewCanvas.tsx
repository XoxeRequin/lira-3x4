import React, { useEffect, useRef, useState } from 'react';
import {
  Crop,
  Download,
  Eye,
  Maximize2,
  Move,
  RotateCw,
  Upload,
} from 'lucide-react';
import {
  EditorMode,
  getModeGridSpec,
  getSheetDimensions,
  LayoutConfig,
  PPCM,
  SHEET_PORTRAIT_H,
  SHEET_PORTRAIT_W,
  ZoomMode,
} from '../types/layout';
import {
  clientToSheetCoords,
  computeSheetGeometry,
  formatBytes,
  renderSheetToCanvas,
} from '../utils/canvasRenderer';
import { ensureGoogleFontLoaded } from '../utils/googleFonts';

export interface LastExportInfo {
  filename: string;
  bytes: number;
  width: number;
  height: number;
}

interface PreviewCanvasProps {
  mode: EditorMode;
  config: LayoutConfig;
  onChangeConfig: (updater: (prev: LayoutConfig) => LayoutConfig) => void;
  photoImg: CanvasImageSource | null;
  polaroidCroppedImg: CanvasImageSource | null;
  calendarImg: CanvasImageSource | null;
  onSelectPhotoFile: (file: File) => void;
  onOpenPolaroidCrop: () => void;
  onExportJpeg: () => void;
  lastExport: LastExportInfo | null;
}

export const PreviewCanvas: React.FC<PreviewCanvasProps> = ({
  mode,
  config,
  onChangeConfig,
  photoImg,
  polaroidCroppedImg,
  calendarImg,
  onSelectPhotoFile,
  onOpenPolaroidCrop,
  onExportJpeg,
  lastExport,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number | null>(null);
  const dragStateRef = useRef<{
    active: boolean;
    offsetXpx: number;
    offsetYpx: number;
  }>({ active: false, offsetXpx: 0, offsetYpx: 0 });

  const [zoomMode, setZoomMode] = useState<ZoomMode>('fit');
  const [isDraggingMini, setIsDraggingMini] = useState(false);
  const [isHoveringMini, setIsHoveringMini] = useState(false);
  const [isFileDropOver, setIsFileDropOver] = useState(false);
  const [fontRevision, setFontRevision] = useState(0);

  const isLandscape = config.orientation === 'landscape';
  const isCalMode = mode === '3x4_cal';
  const isPolaroid = mode === 'polaroid';
  const spec = getModeGridSpec(mode);
  const dims = getSheetDimensions(mode, config.orientation);
  const canvasW = dims.w;
  const canvasH = dims.h;

  // Ensure Google Fonts (preloaded or dynamic custom fonts) trigger a canvas redraw as soon as loaded
  useEffect(() => {
    if (!isPolaroid || typeof document === 'undefined' || !('fonts' in document)) return;
    let cancelled = false;
    const weight = config.polaroidFont === 'Caveat' ? 500 : 400;
    ensureGoogleFontLoaded(config.polaroidFont, weight)
      .then(() => {
        if (!cancelled) setFontRevision((v) => v + 1);
      })
      .catch(() => {});

    const onLoadingDone = () => {
      if (!cancelled) setFontRevision((v) => v + 1);
    };
    document.fonts.addEventListener?.('loadingdone', onLoadingDone);
    return () => {
      cancelled = true;
      document.fonts.removeEventListener?.('loadingdone', onLoadingDone);
    };
  }, [isPolaroid, config.polaroidFont]);

  // Render preview via requestAnimationFrame for smooth slider & drag responsiveness
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
    }

    rafRef.current = requestAnimationFrame(() => {
      renderSheetToCanvas(canvas, {
        mode,
        config,
        photoImg,
        polaroidCroppedImg,
        calendarImg,
        isExport: false,
        isDraggingMini,
        isHoveringMini,
      });
    });

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, [
    mode,
    config,
    photoImg,
    polaroidCroppedImg,
    calendarImg,
    isDraggingMini,
    isHoveringMini,
    fontRevision,
  ]);

  const hitTestMini = (sheetX: number, sheetY: number): boolean => {
    if (!isCalMode || !config.showMiniPhoto) return false;
    const geom = computeSheetGeometry(config, mode);
    const m = geom.miniPhotoRect;
    const b = geom.miniBorderPx + 20;
    return (
      sheetX >= m.x - b &&
      sheetX <= m.x + m.w + b &&
      sheetY >= m.y - b &&
      sheetY <= m.y + m.h + b
    );
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || !isCalMode || !config.showMiniPhoto) return;

    const pt = clientToSheetCoords(e.clientX, e.clientY, canvas, config.orientation, mode);
    if (hitTestMini(pt.x, pt.y)) {
      const geom = computeSheetGeometry(config, mode);
      dragStateRef.current = {
        active: true,
        offsetXpx: pt.x - geom.miniPhotoRect.x,
        offsetYpx: pt.y - geom.miniPhotoRect.y,
      };
      setIsDraggingMini(true);
      canvas.setPointerCapture(e.pointerId);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const pt = clientToSheetCoords(e.clientX, e.clientY, canvas, config.orientation, mode);

    if (dragStateRef.current.active) {
      const rawXpx = pt.x - dragStateRef.current.offsetXpx;
      const rawYpx = pt.y - dragStateRef.current.offsetYpx;

      const clampedXpx = Math.max(-300, Math.min(SHEET_PORTRAIT_W - 60, rawXpx));
      const clampedYpx = Math.max(-300, Math.min(SHEET_PORTRAIT_H - 60, rawYpx));

      onChangeConfig((prev) => ({
        ...prev,
        miniXCm: Number((clampedXpx / PPCM).toFixed(2)),
        miniYCm: Number((clampedYpx / PPCM).toFixed(2)),
      }));
      return;
    }

    const hovering = hitTestMini(pt.x, pt.y);
    if (hovering !== isHoveringMini) {
      setIsHoveringMini(hovering);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragStateRef.current.active) {
      dragStateRef.current.active = false;
      setIsDraggingMini(false);
      try {
        canvasRef.current?.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture already released
      }
    }
  };

  const handleDropOnPreview = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsFileDropOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      onSelectPhotoFile(file);
    }
  };

  // Compute CSS display sizing based on zoom mode
  const getCanvasStyle = (): React.CSSProperties => {
    if (zoomMode === 'fit') {
      if (isPolaroid) {
        return isLandscape
          ? { width: 'min(100%, 840px)', maxHeight: 'calc(100vh - 210px)', aspectRatio: '4 / 3' }
          : { height: 'min(calc(100vh - 210px), 780px)', maxWidth: '100%', aspectRatio: '3 / 4' };
      }
      return isLandscape
        ? { width: 'min(100%, 880px)', maxHeight: 'calc(100vh - 210px)', aspectRatio: '3 / 2' }
        : { height: 'min(calc(100vh - 210px), 780px)', maxWidth: '100%', aspectRatio: '2 / 3' };
    }
    const scale = zoomMode === '50' ? 0.22 : 0.42;
    return {
      width: `${Math.round(canvasW * scale)}px`,
      height: `${Math.round(canvasH * scale)}px`,
    };
  };

  const specSummary = `${dims.w} × ${dims.h} px (${dims.cmLabel} @ 300 ppcm)`;

  return (
    <main className="flex-1 min-w-0 flex flex-col bg-[#080A0D] overflow-hidden">
      {/* Top workspace toolbar */}
      <div className="h-12 shrink-0 border-b border-[#1E232C] bg-[#0D1015] px-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {/* Orientation toggle */}
          <button
            type="button"
            onClick={() =>
              onChangeConfig((prev) => ({
                ...prev,
                orientation:
                  prev.orientation === 'portrait' ? 'landscape' : 'portrait',
              }))
            }
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-zinc-200 bg-[#171B22] hover:bg-[#202630] border border-[#272D38] rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCw className="w-3.5 h-3.5 text-amber-400" />
            <span>
              {isLandscape
                ? `Paisagem ${dims.landscapeCmLabel}`
                : `Retrato ${dims.portraitCmLabel}`}
            </span>
          </button>

          {/* Guide quick toggle */}
          <button
            type="button"
            onClick={() =>
              onChangeConfig((prev) => ({
                ...prev,
                guideOpacity: prev.guideOpacity > 0 ? 0 : 45,
              }))
            }
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
              config.guideOpacity > 0
                ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40'
                : 'bg-[#171B22] text-zinc-300 border-[#272D38] hover:bg-[#202630]'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>
              {config.guideOpacity > 0
                ? `Guia SVG ${config.guideOpacity}%`
                : 'Mostrar Guia SVG'}
            </span>
          </button>

          {isPolaroid && photoImg && (
            <button
              type="button"
              onClick={onOpenPolaroidCrop}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-amber-300 bg-amber-500/12 hover:bg-amber-500/20 border border-amber-500/40 rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <Crop className="w-3.5 h-3.5" />
              <span>Recortar 1:1</span>
            </button>
          )}

          {isCalMode && config.showMiniPhoto && (
            <span className="hidden xl:inline-flex items-center gap-1.5 text-xs text-zinc-400 whitespace-nowrap">
              <Move className="w-3.5 h-3.5 text-zinc-500" />
              <span>Arraste a mini-foto no preview</span>
            </span>
          )}
        </div>

        {/* Zoom controls */}
        <div className="flex items-center gap-1 p-0.5 bg-[#141820] border border-[#232832] rounded-md shrink-0">
          {(
            [
              ['fit', 'Ajustar'],
              ['50', 'Médio'],
              ['100', 'Detalhe'],
            ] as [ZoomMode, string][]
          ).map(([z, label]) => (
            <button
              key={z}
              type="button"
              onClick={() => setZoomMode(z)}
              className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                zoomMode === z
                  ? 'bg-[#262C37] text-zinc-100'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Darkroom Preview Area */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsFileDropOver(true);
        }}
        onDragLeave={() => setIsFileDropOver(false)}
        onDrop={handleDropOnPreview}
        className="relative flex-1 overflow-auto p-4 sm:p-6 flex items-center justify-center"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.045) 1px, transparent 0)',
          backgroundSize: '20px 20px',
        }}
      >
        {/* Sheet Frame + Canvas + SVG Guide Overlay */}
        <div
          className="relative shadow-[0_24px_70px_rgba(0,0,0,0.75)] ring-1 ring-white/10 select-none"
          style={getCanvasStyle()}
        >
          <canvas
            ref={canvasRef}
            width={canvasW}
            height={canvasH}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={() => {
              if (!dragStateRef.current.active) setIsHoveringMini(false);
            }}
            className="block w-full h-full touch-none"
            style={{
              cursor: isDraggingMini
                ? 'grabbing'
                : isHoveringMini
                  ? 'grab'
                  : 'default',
            }}
          />

          {/* Preview-only SVG template overlay for the active mode */}
          {config.guideOpacity > 0 && (
            <svg
              viewBox={
                isLandscape
                  ? `0 0 ${dims.svgViewBoxH} ${dims.svgViewBoxW}`
                  : `0 0 ${dims.svgViewBoxW} ${dims.svgViewBoxH}`
              }
              className="absolute inset-0 w-full h-full pointer-events-none"
              style={{ opacity: config.guideOpacity / 100 }}
              aria-hidden="true"
            >
              <g
                transform={
                  isLandscape
                    ? `translate(0, ${dims.svgViewBoxW}) rotate(-90)`
                    : undefined
                }
              >
                {mode === '3x4_cal' && (
                  <>
                    <rect x="8.25" y="8.57" width="85.04" height="113.39" fill="rgba(6,182,212,0.14)" stroke="#06B6D4" strokeWidth="0.7" />
                    <rect x="94.23" y="8.57" width="85.04" height="113.39" fill="rgba(6,182,212,0.14)" stroke="#06B6D4" strokeWidth="0.7" />
                    <rect x="180.21" y="8.57" width="85.04" height="113.39" fill="rgba(6,182,212,0.14)" stroke="#06B6D4" strokeWidth="0.7" />
                    <rect x="8.25" y="122.74" width="85.04" height="113.39" fill="rgba(6,182,212,0.14)" stroke="#06B6D4" strokeWidth="0.7" />
                    <rect x="94.23" y="122.74" width="85.04" height="113.39" fill="rgba(6,182,212,0.14)" stroke="#06B6D4" strokeWidth="0.7" />
                    <rect x="180.21" y="122.74" width="85.04" height="113.39" fill="rgba(6,182,212,0.14)" stroke="#06B6D4" strokeWidth="0.7" />
                    <rect
                      x="53"
                      y="192.3"
                      width="179.03"
                      height="268.54"
                      transform="translate(-184.05 469.09) rotate(-90)"
                      fill="rgba(245,158,11,0.10)"
                      stroke="#F59E0B"
                      strokeWidth="0.7"
                    />
                    <rect
                      x="205.14"
                      y="267.66"
                      width="63.83"
                      height="85.11"
                      fill="rgba(244,63,94,0.18)"
                      stroke="#F43F5E"
                      strokeWidth="0.8"
                    />
                  </>
                )}

                {mode === '5x5' && (
                  <>
                    <rect x="0" y="8.57" width="141.73" height="141.73" fill="rgba(6,182,212,0.14)" stroke="#06B6D4" strokeWidth="0.7" />
                    <rect x="0" y="150.31" width="141.73" height="141.73" fill="rgba(6,182,212,0.14)" stroke="#06B6D4" strokeWidth="0.7" />
                    <rect x="141.73" y="8.57" width="141.73" height="141.73" fill="rgba(6,182,212,0.14)" stroke="#06B6D4" strokeWidth="0.7" />
                    <rect x="141.73" y="150.31" width="141.73" height="141.73" fill="rgba(6,182,212,0.14)" stroke="#06B6D4" strokeWidth="0.7" />
                  </>
                )}

                {mode === '5x7' && (
                  <>
                    <rect x="0" y="8.57" width="141.73" height="198.43" fill="rgba(6,182,212,0.14)" stroke="#06B6D4" strokeWidth="0.7" />
                    <rect x="141.73" y="8.57" width="141.73" height="198.43" fill="rgba(6,182,212,0.14)" stroke="#06B6D4" strokeWidth="0.7" />
                    <rect x="0" y="207" width="141.73" height="198.43" fill="rgba(6,182,212,0.14)" stroke="#06B6D4" strokeWidth="0.7" />
                    <rect x="141.73" y="207" width="141.73" height="198.43" fill="rgba(6,182,212,0.14)" stroke="#06B6D4" strokeWidth="0.7" />
                  </>
                )}

                {mode === 'polaroid' && (
                  <>
                    {/* Outer 9x12 sheet + top guillotine cut reference */}
                    <rect
                      x="0.35"
                      y="0.35"
                      width="254.42"
                      height="339.46"
                      fill="none"
                      stroke="#94A3B8"
                      strokeWidth="0.7"
                    />
                    <line
                      x1="0"
                      y1="42.52"
                      x2="255.12"
                      y2="42.52"
                      stroke="#F59E0B"
                      strokeWidth="0.7"
                      strokeDasharray="4 2.5"
                    />
                    {/* Centered 1:1 square photo guide (7.80 x 7.80 cm) */}
                    <rect
                      x="17.01"
                      y="59.53"
                      width="221.1"
                      height="221.1"
                      fill="rgba(6,182,212,0.14)"
                      stroke="#06B6D4"
                      strokeWidth="0.8"
                    />
                    {/* Caption safe zone */}
                    <rect
                      x="17.01"
                      y="286"
                      width="221.1"
                      height="48"
                      fill="rgba(245,158,11,0.10)"
                      stroke="#F59E0B"
                      strokeWidth="0.7"
                      strokeDasharray="3 2"
                    />
                  </>
                )}
              </g>
            </svg>
          )}
        </div>

        {/* Full-viewport file drop overlay */}
        {isFileDropOver && (
          <div className="absolute inset-4 rounded-xl border-2 border-dashed border-amber-400 bg-[#0B0D10]/85 backdrop-blur-xs flex flex-col items-center justify-center gap-3 pointer-events-none z-20">
            <Upload className="w-10 h-10 text-amber-400" />
            <p className="text-base font-semibold text-zinc-100">
              {isPolaroid
                ? 'Solte a foto para recortar em Polaroid 1:1'
                : `Solte a foto ${spec.labelShort} para preencher a folha`}
            </p>
            <p className="text-xs text-zinc-400">
              {isCalMode
                ? 'Preenchimento automático das 6 fotos + mini-foto do calendário'
                : isPolaroid
                  ? 'Abre o recorte quadrado 1:1 com zoom e bordas brancas na folha 9×12'
                  : `Preenchimento automático das ${spec.cols * spec.rows} posições ${spec.labelShort} na folha 10×15`}
            </p>
          </div>
        )}
      </div>

      {/* Bottom Export Confirmation & Specs Bar */}
      <footer className="shrink-0 border-t border-[#1E232C] bg-[#0D1015] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono tabular-nums text-zinc-300">
          <Maximize2 className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span className="font-medium text-zinc-100">{specSummary}</span>
          {lastExport ? (
            <>
              <span aria-hidden="true" className="text-zinc-600">·</span>
              <span className="text-emerald-400 font-medium">
                Exportado: {lastExport.filename} ({formatBytes(lastExport.bytes)})
              </span>
            </>
          ) : (
            <>
              <span aria-hidden="true" className="text-zinc-600">·</span>
              <span className="text-zinc-500">
                Atalhos: Ctrl+Enter ou Ctrl+S para exportar
              </span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={onExportJpeg}
          className="sm:hidden inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-zinc-950 bg-amber-500 rounded-md"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Exportar JPEG</span>
        </button>
      </footer>
    </main>
  );
};
