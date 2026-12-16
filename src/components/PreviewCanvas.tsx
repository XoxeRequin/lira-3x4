import React, { useEffect, useRef, useState } from 'react';
import {
  Download,
  Eye,
  Maximize2,
  Move,
  RotateCw,
  Upload,
} from 'lucide-react';
import {
  LayoutConfig,
  PPCM,
  SHEET_PORTRAIT_H,
  SHEET_PORTRAIT_W,
  SVG_VIEWBOX_H,
  SVG_VIEWBOX_W,
  ZoomMode,
} from '../types/layout';
import {
  clientToSheetCoords,
  computeSheetGeometry,
  formatBytes,
  renderSheetToCanvas,
} from '../utils/canvasRenderer';

export interface LastExportInfo {
  filename: string;
  bytes: number;
  width: number;
  height: number;
}

interface PreviewCanvasProps {
  config: LayoutConfig;
  onChangeConfig: (updater: (prev: LayoutConfig) => LayoutConfig) => void;
  photoImg: CanvasImageSource | null;
  calendarImg: CanvasImageSource | null;
  onSelectPhotoFile: (file: File) => void;
  onExportJpeg: () => void;
  lastExport: LastExportInfo | null;
}

export const PreviewCanvas: React.FC<PreviewCanvasProps> = ({
  config,
  onChangeConfig,
  photoImg,
  calendarImg,
  onSelectPhotoFile,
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

  const isLandscape = config.orientation === 'landscape';
  const canvasW = isLandscape ? SHEET_PORTRAIT_H : SHEET_PORTRAIT_W;
  const canvasH = isLandscape ? SHEET_PORTRAIT_W : SHEET_PORTRAIT_H;

  // Render preview via requestAnimationFrame for smooth slider & drag responsiveness
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
    }

    rafRef.current = requestAnimationFrame(() => {
      renderSheetToCanvas(canvas, {
        config,
        photoImg,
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
  }, [config, photoImg, calendarImg, isDraggingMini, isHoveringMini]);

  const hitTestMini = (sheetX: number, sheetY: number): boolean => {
    if (!config.showMiniPhoto) return false;
    const geom = computeSheetGeometry(config);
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
    if (!canvas || !config.showMiniPhoto) return;

    const pt = clientToSheetCoords(e.clientX, e.clientY, canvas, config.orientation);
    if (hitTestMini(pt.x, pt.y)) {
      const geom = computeSheetGeometry(config);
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

    const pt = clientToSheetCoords(e.clientX, e.clientY, canvas, config.orientation);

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

  const specSummary = isLandscape
    ? '4500 × 3000 px (15 × 10 cm @ 300 ppcm)'
    : '3000 × 4500 px (10 × 15 cm @ 300 ppcm)';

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
            <span>{isLandscape ? 'Paisagem 15×10' : 'Retrato 10×15'}</span>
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

          {config.showMiniPhoto && (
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

          {/* Preview-only modelo 3x4.svg overlay */}
          {config.guideOpacity > 0 && (
            <svg
              viewBox={
                isLandscape
                  ? `0 0 ${SVG_VIEWBOX_H} ${SVG_VIEWBOX_W}`
                  : `0 0 ${SVG_VIEWBOX_W} ${SVG_VIEWBOX_H}`
              }
              className="absolute inset-0 w-full h-full pointer-events-none"
              style={{ opacity: config.guideOpacity / 100 }}
              aria-hidden="true"
            >
              <g
                transform={
                  isLandscape
                    ? `translate(0, ${SVG_VIEWBOX_W}) rotate(-90)`
                    : undefined
                }
              >
                {/* 6 upper 3x4 boxes */}
                <rect x="8.25" y="8.57" width="85.04" height="113.39" fill="rgba(6,182,212,0.14)" stroke="#06B6D4" strokeWidth="0.7" />
                <rect x="94.23" y="8.57" width="85.04" height="113.39" fill="rgba(6,182,212,0.14)" stroke="#06B6D4" strokeWidth="0.7" />
                <rect x="180.21" y="8.57" width="85.04" height="113.39" fill="rgba(6,182,212,0.14)" stroke="#06B6D4" strokeWidth="0.7" />
                <rect x="8.25" y="122.74" width="85.04" height="113.39" fill="rgba(6,182,212,0.14)" stroke="#06B6D4" strokeWidth="0.7" />
                <rect x="94.23" y="122.74" width="85.04" height="113.39" fill="rgba(6,182,212,0.14)" stroke="#06B6D4" strokeWidth="0.7" />
                <rect x="180.21" y="122.74" width="85.04" height="113.39" fill="rgba(6,182,212,0.14)" stroke="#06B6D4" strokeWidth="0.7" />

                {/* Rotated calendar area from modelo 3x4.svg */}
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

                {/* Mini 3x4 box over calendar */}
                <rect
                  x="205.14"
                  y="267.66"
                  width="63.83"
                  height="85.11"
                  fill="rgba(244,63,94,0.18)"
                  stroke="#F43F5E"
                  strokeWidth="0.8"
                />
              </g>
            </svg>
          )}
        </div>

        {/* Full-viewport file drop overlay */}
        {isFileDropOver && (
          <div className="absolute inset-4 rounded-xl border-2 border-dashed border-amber-400 bg-[#0B0D10]/85 backdrop-blur-xs flex flex-col items-center justify-center gap-3 pointer-events-none z-20">
            <Upload className="w-10 h-10 text-amber-400" />
            <p className="text-base font-semibold text-zinc-100">
              Solte a foto 3×4 para preencher a folha
            </p>
            <p className="text-xs text-zinc-400">
              Preenchimento automático das 6 fotos + mini-foto do calendário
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
