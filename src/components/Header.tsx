import React from 'react';
import { Download, FileCode2 } from 'lucide-react';
import { LIRA_LOGO_DATA_URI } from '../assets/embeddedAssets';
import { Orientation, SHEET_PORTRAIT_H, SHEET_PORTRAIT_W } from '../types/layout';

interface HeaderProps {
  orientation: Orientation;
  onExportJpeg: () => void;
  onDownloadOfflineHtml: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  orientation,
  onExportJpeg,
  onDownloadOfflineHtml,
}) => {
  const isLandscape = orientation === 'landscape';
  const dimPx = isLandscape
    ? `${SHEET_PORTRAIT_H} × ${SHEET_PORTRAIT_W} px`
    : `${SHEET_PORTRAIT_W} × ${SHEET_PORTRAIT_H} px`;
  const dimCm = isLandscape ? '15 × 10 cm' : '10 × 15 cm';

  return (
    <header className="h-16 shrink-0 border-b border-[#232832] bg-[#101318] px-4 lg:px-6 flex items-center justify-between gap-4">
      {/* Zone 1: Hardcoded Lira Fotografias Logo integrated cleanly into dark header */}
      <div className="flex items-center shrink-0 min-w-0">
        <div className="h-11 px-2.5 py-1 rounded-lg bg-[#161B23]/80 border border-white/8 flex items-center shadow-[0_2px_10px_rgba(0,0,0,0.45)]">
          <img
            src={LIRA_LOGO_DATA_URI}
            alt="Lira Fotografias"
            referrerPolicy="no-referrer"
            className="h-8 w-auto max-w-[220px] object-contain drop-shadow-[0_1px_3px_rgba(0,0,0,0.7)]"
          />
        </div>
      </div>

      {/* Zone 2: Clean unboxed spec summary */}
      <div className="hidden md:flex items-center gap-2.5 text-xs text-zinc-400 font-mono tabular-nums whitespace-nowrap">
        <span className="text-zinc-200 font-medium">3×4 + Calendário</span>
        <span aria-hidden="true">·</span>
        <span>{dimCm}</span>
        <span aria-hidden="true">·</span>
        <span className="text-amber-400 font-medium">300 ppcm</span>
        <span aria-hidden="true">·</span>
        <span>{dimPx}</span>
      </div>

      {/* Zone 3: Actions */}
      <div className="flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          onClick={onDownloadOfflineHtml}
          title="Baixar versão completa em arquivo HTML único para usar offline no laboratório"
          className="hidden sm:inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-zinc-200 bg-[#1A1E26] hover:bg-[#232834] border border-[#2A303D] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
        >
          <FileCode2 className="w-4 h-4 text-zinc-400" />
          <span>HTML Único Offline</span>
        </button>

        <button
          type="button"
          onClick={onExportJpeg}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-zinc-950 bg-amber-500 hover:bg-amber-400 active:bg-amber-600 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
        >
          <Download className="w-4 h-4" />
          <span>Exportar JPEG 300 ppcm (Qualidade Máxima)</span>
        </button>
      </div>
    </header>
  );
};
