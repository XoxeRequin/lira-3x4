import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Maximize, Minimize, Move, X, ZoomIn, ZoomOut } from 'lucide-react';

interface PolaroidCropModalProps {
  isOpen: boolean;
  sourceImg: CanvasImageSource | null;
  fileName?: string | null;
  initialZoom?: number;
  initialOffset?: { x: number; y: number };
  onCancel: () => void;
  onConfirm: (
    croppedCanvas: HTMLCanvasElement,
    cropState: { zoom: number; offset: { x: number; y: number } }
  ) => void;
}

const PREVIEW_SIZE = 380;
const OUTPUT_SIZE = 2400; // >= 2340 px @ 300 ppcm for lossless Polaroid print quality

function getImgSize(img: CanvasImageSource | null): { w: number; h: number } {
  if (!img) return { w: 0, h: 0 };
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

export const PolaroidCropModal: React.FC<PolaroidCropModalProps> = ({
  isOpen,
  sourceImg,
  fileName,
  initialZoom,
  initialOffset,
  onCancel,
  onConfirm,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  }>({ active: false, startX: 0, startY: 0, originX: 0, originY: 0 });

  // zoom = 1.0 means "contain fit" (entire photo visible inside 1:1 square with white borders on shorter sides).
  // zoom < 1.0 zooms out even further with white borders on all 4 sides.
  const [zoom, setZoom] = useState(initialZoom ?? 1.0);
  const [offset, setOffset] = useState(initialOffset ?? { x: 0, y: 0 }); // Normalized relative to square size (-1..1+)

  const { w: srcW, h: srcH } = getImgSize(sourceImg);
  const coverZoom =
    srcW > 0 && srcH > 0 ? Math.max(srcW, srcH) / Math.min(srcW, srcH) : 1;

  // Initialize framing whenever modal opens
  useEffect(() => {
    if (isOpen) {
      setZoom(initialZoom ?? 1.0);
      setOffset(initialOffset ? { ...initialOffset } : { x: 0, y: 0 });
    }
  }, [isOpen, sourceImg, initialZoom, initialOffset]);

  // Keyboard Escape / Enter support
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onCancel]);

  const drawCrop = useCallback(
    (
      ctx: CanvasRenderingContext2D,
      size: number,
      img: CanvasImageSource,
      z: number,
      off: { x: number; y: number }
    ) => {
      const { w, h } = getImgSize(img);
      ctx.save();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, size, size);

      if (w > 0 && h > 0) {
        const baseScale = size / Math.max(w, h);
        const drawW = w * baseScale * z;
        const drawH = h * baseScale * z;
        const dx = (size - drawW) / 2 + off.x * size;
        const dy = (size - drawH) / 2 + off.y * size;

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, dx, dy, drawW, drawH);
      }
      ctx.restore();
    },
    []
  );

  // Render interactive crop preview
  useEffect(() => {
    if (!isOpen || !sourceImg) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const target = Math.round(PREVIEW_SIZE * dpr);
    if (canvas.width !== target || canvas.height !== target) {
      canvas.width = target;
      canvas.height = target;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawCrop(ctx, target, sourceImg, zoom, offset);
  }, [isOpen, sourceImg, zoom, offset, drawCrop]);

  if (!isOpen || !sourceImg) return null;

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      originX: offset.x,
      originY: offset.y,
    };
    canvas.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current.active || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    if (!rect.width) return;
    const deltaX = (e.clientX - dragRef.current.startX) / rect.width;
    const deltaY = (e.clientY - dragRef.current.startY) / rect.height;
    setOffset({
      x: Math.max(-1.2, Math.min(1.2, dragRef.current.originX + deltaX)),
      y: Math.max(-1.2, Math.min(1.2, dragRef.current.originY + deltaY)),
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragRef.current.active) {
      dragRef.current.active = false;
      try {
        canvasRef.current?.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const step = e.deltaY < 0 ? 0.08 : -0.08;
    setZoom((prev) => Number(Math.max(0.35, Math.min(3.5, prev + step)).toFixed(2)));
  };

  const handleConfirm = () => {
    const out = document.createElement('canvas');
    out.width = OUTPUT_SIZE;
    out.height = OUTPUT_SIZE;
    const ctx = out.getContext('2d');
    if (ctx) {
      drawCrop(ctx, OUTPUT_SIZE, sourceImg, zoom, offset);
    }
    onConfirm(out, { zoom, offset: { ...offset } });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="polaroid-crop-title"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-[460px] rounded-xl bg-[#13161C] border border-[#2A303D] shadow-[0_24px_70px_rgba(0,0,0,0.85)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-4 py-3 border-b border-[#232832] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 id="polaroid-crop-title" className="text-sm font-semibold text-zinc-100">
              Recorte Quadrado 1:1 (Polaroid)
            </h2>
            <p className="text-[11px] text-zinc-400 truncate mt-0.5">
              {fileName ? `${fileName} · ` : ''}
              Arraste para mover · áreas vazias ficam brancas (#FFFFFF)
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Fechar janela de recorte"
            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-[#1E232D] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Square Crop Stage */}
        <div className="p-4 flex flex-col items-center gap-4 bg-[#0B0D10]">
          <div className="relative w-full max-w-[360px] aspect-square rounded-lg overflow-hidden ring-1 ring-white/15 shadow-lg bg-white">
            <canvas
              ref={canvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onWheel={handleWheel}
              className="w-full h-full block cursor-grab active:cursor-grabbing touch-none"
            />
            {/* Subtle rule-of-thirds overlay */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                backgroundImage:
                  'linear-gradient(to right, rgba(15,23,42,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(15,23,42,0.12) 1px, transparent 1px)',
                backgroundSize: '33.333% 33.333%',
              }}
            />
          </div>

          {/* Quick Fit Buttons */}
          <div className="w-full max-w-[360px] grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setZoom(1.0);
                setOffset({ x: 0, y: 0 });
              }}
              className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                Math.abs(zoom - 1.0) < 0.02
                  ? 'bg-amber-500/15 text-amber-300 border-amber-500/45'
                  : 'bg-[#161A22] text-zinc-200 border-[#2A303D] hover:bg-[#1E232D]'
              }`}
            >
              <Minimize className="w-3.5 h-3.5" />
              <span>Encaixar Tudo</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setZoom(Number(coverZoom.toFixed(2)));
                setOffset({ x: 0, y: 0 });
              }}
              className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                Math.abs(zoom - coverZoom) < 0.03 && coverZoom > 1.02
                  ? 'bg-amber-500/15 text-amber-300 border-amber-500/45'
                  : 'bg-[#161A22] text-zinc-200 border-[#2A303D] hover:bg-[#1E232D]'
              }`}
            >
              <Maximize className="w-3.5 h-3.5" />
              <span>Preencher 1:1</span>
            </button>
          </div>

          {/* Zoom Slider */}
          <div className="w-full max-w-[360px] space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-zinc-300 font-medium inline-flex items-center gap-1.5">
                <Move className="w-3.5 h-3.5 text-zinc-500" />
                <span>Zoom (In / Out com borda branca)</span>
              </span>
              <span className="font-mono tabular-nums text-amber-400 font-semibold">
                {Math.round(zoom * 100)}%
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setZoom((z) => Number(Math.max(0.35, z - 0.1).toFixed(2)))
                }
                title="Diminuir zoom"
                className="p-1.5 rounded bg-[#161A22] hover:bg-[#222834] border border-[#2A303D] text-zinc-300 cursor-pointer"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <input
                type="range"
                min={0.35}
                max={3.5}
                step={0.01}
                value={zoom}
                onChange={(e) => setZoom(parseFloat(e.target.value))}
                className="flex-1"
              />
              <button
                type="button"
                onClick={() =>
                  setZoom((z) => Number(Math.min(3.5, z + 0.1).toFixed(2)))
                }
                title="Aumentar zoom"
                className="p-1.5 rounded bg-[#161A22] hover:bg-[#222834] border border-[#2A303D] text-zinc-300 cursor-pointer"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-4 py-3 border-t border-[#232832] bg-[#13161C] flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="px-3.5 py-2 text-xs font-medium text-zinc-300 bg-[#1A1E26] hover:bg-[#232934] border border-[#2D3442] rounded-lg transition-colors cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-zinc-950 bg-amber-500 hover:bg-amber-400 rounded-lg transition-colors cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Aplicar Recorte 1:1</span>
          </button>
        </div>
      </div>
    </div>
  );
};
