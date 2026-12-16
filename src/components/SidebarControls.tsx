import React, { useRef, useState } from 'react';
import {
  ChevronDown,
  Upload,
  Trash2,
  RotateCcw,
  Save,
  Calendar,
  Grid3X3,
  Layers,
  Sliders,
  UserSquare2,
} from 'lucide-react';
import {
  CutLinesMode,
  LayoutConfig,
  Orientation,
  PPCM,
  PPMM,
} from '../types/layout';

interface SidebarControlsProps {
  config: LayoutConfig;
  onChangeConfig: (updater: (prev: LayoutConfig) => LayoutConfig) => void;
  photoName: string | null;
  photoPreviewUrl: string | null;
  photoDimensions: { w: number; h: number } | null;
  onSelectPhotoFile: (file: File) => void;
  onLoadSamplePhoto: () => void;
  onClearPhoto: () => void;
  calendarName: string | null;
  isCustomCalendar: boolean;
  onSelectCalendarFile: (file: File) => void;
  onClearCalendar: () => void;
  onSavePreset: () => void;
  onRestoreSvgDefaults: () => void;
}

interface SectionProps {
  title: string;
  icon: React.ReactNode;
  isOpen: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}

const AccordionSection: React.FC<SectionProps> = ({
  title,
  icon,
  isOpen,
  onToggle,
  children,
}) => (
  <section className="border-b border-[#232832]">
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={isOpen}
      className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[#171B22] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-amber-500"
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <span className="text-amber-400 shrink-0">{icon}</span>
        <span className="text-sm font-semibold text-zinc-100 truncate">{title}</span>
      </div>
      <ChevronDown
        className={`w-4 h-4 text-zinc-400 shrink-0 transition-transform duration-150 ${
          isOpen ? 'rotate-180' : ''
        }`}
      />
    </button>
    {isOpen && <div className="px-4 pb-4 pt-1 space-y-4">{children}</div>}
  </section>
);

interface NumericSliderRowProps {
  label: string;
  unit: string;
  value: number;
  min: number;
  max: number;
  step: number;
  decimals?: number;
  subLabel?: string;
  onChange: (val: number) => void;
}

const NumericSliderRow: React.FC<NumericSliderRowProps> = ({
  label,
  unit,
  value,
  min,
  max,
  step,
  decimals = 2,
  subLabel,
  onChange,
}) => {
  const safeVal = Number.isFinite(value) ? value : 0;
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label className="text-xs font-medium text-zinc-300 truncate">{label}</label>
        <div className="flex items-center gap-1.5 shrink-0">
          {subLabel && (
            <span className="text-[11px] font-mono tabular-nums text-zinc-500">
              {subLabel}
            </span>
          )}
          <div className="flex items-center bg-[#0B0D10] border border-[#262C37] rounded px-1.5 py-0.5 focus-within:border-amber-500">
            <input
              type="number"
              value={Number(safeVal.toFixed(decimals))}
              min={min}
              max={max}
              step={step}
              onChange={(e) => {
                const parsed = parseFloat(e.target.value);
                if (!Number.isNaN(parsed)) onChange(parsed);
              }}
              className="w-14 bg-transparent text-right text-xs font-mono tabular-nums text-zinc-100 focus:outline-none"
            />
            <span className="text-[11px] font-mono text-zinc-500 ml-1">{unit}</span>
          </div>
        </div>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={Math.min(max, Math.max(min, safeVal))}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full"
      />
    </div>
  );
};

export const SidebarControls: React.FC<SidebarControlsProps> = ({
  config,
  onChangeConfig,
  photoName,
  photoPreviewUrl,
  photoDimensions,
  onSelectPhotoFile,
  onLoadSamplePhoto,
  onClearPhoto,
  calendarName,
  isCustomCalendar,
  onSelectCalendarFile,
  onClearCalendar,
  onSavePreset,
  onRestoreSvgDefaults,
}) => {
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    files: true,
    grid: true,
    calendar: false,
    mini: true,
    presets: true,
  });

  const [photoDragOver, setPhotoDragOver] = useState(false);
  const [calDragOver, setCalDragOver] = useState(false);

  const photoInputRef = useRef<HTMLInputElement>(null);
  const calInputRef = useRef<HTMLInputElement>(null);

  const toggle = (key: string) =>
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));

  const handleFileDrop = (
    e: React.DragEvent,
    callback: (f: File) => void,
    setOver: (v: boolean) => void
  ) => {
    e.preventDefault();
    e.stopPropagation();
    setOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      callback(file);
    }
  };

  const miniWpx = Math.max(30, Math.round(config.miniWCm * PPCM));
  const miniHpx = Math.round(miniWpx * (4 / 3));
  const miniHCm = miniHpx / PPCM;

  return (
    <aside className="w-full lg:w-[390px] xl:w-[410px] shrink-0 bg-[#13161C] border-b lg:border-b-0 lg:border-r border-[#232832] overflow-y-auto">
      {/* Hidden file inputs */}
      <input
        ref={photoInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onSelectPhotoFile(f);
          e.target.value = '';
        }}
      />
      <input
        ref={calInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onSelectCalendarFile(f);
          e.target.value = '';
        }}
      />

      {/* 1. Arquivos & Guia */}
      <AccordionSection
        title="Arquivos & Guia"
        icon={<Layers className="w-4 h-4" />}
        isOpen={openSections.files}
        onToggle={() => toggle('files')}
      >
        {/* Client 3x4 photo dropzone */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-200">
              Foto 3×4 do Cliente (já cortada)
            </span>
            {!photoPreviewUrl && (
              <button
                type="button"
                onClick={onLoadSamplePhoto}
                className="text-[11px] font-medium text-amber-400 hover:text-amber-300 underline underline-offset-2 cursor-pointer"
              >
                Carregar foto teste
              </button>
            )}
          </div>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setPhotoDragOver(true);
            }}
            onDragLeave={() => setPhotoDragOver(false)}
            onDrop={(e) => handleFileDrop(e, onSelectPhotoFile, setPhotoDragOver)}
            onClick={() => photoInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                photoInputRef.current?.click();
              }
            }}
            className={`rounded-lg border border-dashed p-3 transition-colors cursor-pointer ${
              photoDragOver
                ? 'border-amber-400 bg-amber-500/10'
                : 'border-[#2E3543] bg-[#0E1116] hover:border-zinc-500'
            }`}
          >
            {photoPreviewUrl ? (
              <div className="flex items-center gap-3">
                <img
                  src={photoPreviewUrl}
                  alt="Miniatura 3x4"
                  referrerPolicy="no-referrer"
                  className="w-12 h-16 object-cover rounded border border-[#2A303D] shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-zinc-100 truncate">
                    {photoName || 'Foto carregada'}
                  </p>
                  {photoDimensions && (
                    <p className="text-[11px] font-mono tabular-nums text-zinc-400 mt-0.5">
                      {photoDimensions.w} × {photoDimensions.h} px
                    </p>
                  )}
                  <div className="flex items-center gap-3 mt-2">
                    <span className="text-[11px] font-medium text-amber-400 hover:underline">
                      Substituir
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onClearPhoto();
                      }}
                      className="text-[11px] font-medium text-rose-400 hover:text-rose-300 cursor-pointer"
                    >
                      Limpar
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-3 py-1">
                <div className="w-10 h-10 rounded-lg bg-[#1A1E26] flex items-center justify-center shrink-0 text-zinc-400">
                  <Upload className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-zinc-200">
                    Arraste a foto 3×4 ou clique aqui
                  </p>
                  <p className="text-[11px] text-zinc-500 mt-0.5">
                    Preenche as 6 fotos + mini-foto (JPG, PNG, WebP)
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Pocket Calendar (2027.png embedded default + localStorage cache) */}
        <div className="space-y-2 pt-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-200">
              Calendário de Bolso
            </span>
            <span className="text-[11px] font-mono text-zinc-400">
              {isCustomCalendar ? 'Cache localStorage' : 'Padrão 2027.png ativo'}
            </span>
          </div>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setCalDragOver(true);
            }}
            onDragLeave={() => setCalDragOver(false)}
            onDrop={(e) => handleFileDrop(e, onSelectCalendarFile, setCalDragOver)}
            className={`rounded-lg border p-2.5 flex items-center justify-between gap-2 transition-colors ${
              calDragOver
                ? 'border-amber-400 bg-amber-500/10'
                : 'border-[#262C37] bg-[#0E1116]'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Calendar className="w-4 h-4 text-amber-400 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-medium text-zinc-200 truncate">
                  {isCustomCalendar
                    ? calendarName || 'Calendário personalizado'
                    : '2027.png (Padrão Embutido)'}
                </p>
                <p className="text-[11px] text-zinc-500 truncate">
                  {isCustomCalendar
                    ? 'Salvo automaticamente no navegador'
                    : 'Envie outra imagem para substituir'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => calInputRef.current?.click()}
                className="px-2.5 py-1.5 text-xs font-medium text-zinc-200 bg-[#1A1E26] hover:bg-[#232934] border border-[#2A303D] rounded transition-colors cursor-pointer"
              >
                Trocar
              </button>
              {isCustomCalendar && (
                <button
                  type="button"
                  onClick={onClearCalendar}
                  title="Limpar cache e restaurar o 2027.png padrão"
                  className="p-1.5 text-zinc-400 hover:text-rose-400 bg-[#1A1E26] hover:bg-[#232934] border border-[#2A303D] rounded transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* SVG Guide Overlay Opacity */}
        <div className="pt-1 space-y-2">
          <NumericSliderRow
            label="Guia modelo 3x4.svg (somente preview)"
            unit="%"
            value={config.guideOpacity}
            min={0}
            max={100}
            step={5}
            decimals={0}
            onChange={(val) =>
              onChangeConfig((prev) => ({
                ...prev,
                guideOpacity: Math.min(100, Math.max(0, val)),
              }))
            }
          />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                onChangeConfig((prev) => ({ ...prev, guideOpacity: 0 }))
              }
              className={`px-2.5 py-1 text-[11px] font-medium rounded border transition-colors cursor-pointer ${
                config.guideOpacity === 0
                  ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                  : 'bg-[#0E1116] text-zinc-400 border-[#262C37] hover:text-zinc-200'
              }`}
            >
              Ocultar guia
            </button>
            <button
              type="button"
              onClick={() =>
                onChangeConfig((prev) => ({ ...prev, guideOpacity: 45 }))
              }
              className={`px-2.5 py-1 text-[11px] font-medium rounded border transition-colors cursor-pointer ${
                config.guideOpacity === 45
                  ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                  : 'bg-[#0E1116] text-zinc-400 border-[#262C37] hover:text-zinc-200'
              }`}
            >
              Conferência 45%
            </button>
          </div>
        </div>
      </AccordionSection>

      {/* 2. Grade das 6 Fotos 3x4 */}
      <AccordionSection
        title="Grade das 6 Fotos 3×4"
        icon={<Grid3X3 className="w-4 h-4" />}
        isOpen={openSections.grid}
        onToggle={() => toggle('grid')}
      >
        <NumericSliderRow
          label="Espaçamento horizontal"
          unit="mm"
          value={config.gridGapHMm}
          min={0}
          max={6}
          step={0.1}
          decimals={2}
          subLabel={`${Math.round(config.gridGapHMm * PPMM)} px`}
          onChange={(val) =>
            onChangeConfig((prev) => ({ ...prev, gridGapHMm: Math.max(0, val) }))
          }
        />
        <NumericSliderRow
          label="Espaçamento vertical"
          unit="mm"
          value={config.gridGapVMm}
          min={0}
          max={6}
          step={0.1}
          decimals={2}
          subLabel={`${Math.round(config.gridGapVMm * PPMM)} px`}
          onChange={(val) =>
            onChangeConfig((prev) => ({ ...prev, gridGapVMm: Math.max(0, val) }))
          }
        />
        <NumericSliderRow
          label="Deslocamento X da grade"
          unit="mm"
          value={config.gridOffsetXMm}
          min={-8}
          max={8}
          step={0.1}
          decimals={2}
          subLabel={`x=${87 + Math.round(config.gridOffsetXMm * PPMM)} px`}
          onChange={(val) =>
            onChangeConfig((prev) => ({ ...prev, gridOffsetXMm: val }))
          }
        />
        <NumericSliderRow
          label="Deslocamento Y da grade"
          unit="mm"
          value={config.gridOffsetYMm}
          min={-8}
          max={8}
          step={0.1}
          decimals={2}
          subLabel={`y=${91 + Math.round(config.gridOffsetYMm * PPMM)} px`}
          onChange={(val) =>
            onChangeConfig((prev) => ({ ...prev, gridOffsetYMm: val }))
          }
        />

        <div className="space-y-1.5 pt-1">
          <span className="text-xs font-medium text-zinc-300 block">
            Linhas de corte finas
          </span>
          <div className="grid grid-cols-3 gap-1 p-1 bg-[#0B0D10] border border-[#232832] rounded-lg">
            {(
              [
                ['off', 'Desligadas'],
                ['preview', 'Só Preview'],
                ['both', 'Com Exportação'],
              ] as [CutLinesMode, string][]
            ).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                onClick={() =>
                  onChangeConfig((prev) => ({ ...prev, cutLinesMode: mode }))
                }
                className={`px-2 py-1.5 text-[11px] font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  config.cutLinesMode === mode
                    ? 'bg-amber-500 text-zinc-950 font-semibold'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </AccordionSection>

      {/* 3. Calendário de Bolso */}
      <AccordionSection
        title="Calendário de Bolso"
        icon={<Calendar className="w-4 h-4" />}
        isOpen={openSections.calendar}
        onToggle={() => toggle('calendar')}
      >
        <label className="flex items-center justify-between gap-2 text-xs text-zinc-200 cursor-pointer">
          <span>Manter proporção da arte</span>
          <input
            type="checkbox"
            checked={config.calKeepAspect}
            onChange={(e) =>
              onChangeConfig((prev) => ({
                ...prev,
                calKeepAspect: e.target.checked,
              }))
            }
            className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
          />
        </label>

        <NumericSliderRow
          label="Largura do calendário"
          unit="cm"
          value={config.calWCm}
          min={5}
          max={10}
          step={0.02}
          decimals={2}
          subLabel={`${Math.round(config.calWCm * PPCM)} px`}
          onChange={(newW) =>
            onChangeConfig((prev) => {
              const safeW = Math.max(2, newW);
              const nextH = prev.calKeepAspect
                ? safeW / prev.calNaturalAspect
                : prev.calHCm;
              return { ...prev, calWCm: safeW, calHCm: nextH };
            })
          }
        />
        <NumericSliderRow
          label="Altura do calendário"
          unit="cm"
          value={config.calHCm}
          min={3}
          max={8}
          step={0.02}
          decimals={2}
          subLabel={`${Math.round(config.calHCm * PPCM)} px`}
          onChange={(newH) =>
            onChangeConfig((prev) => {
              const safeH = Math.max(2, newH);
              const nextW = prev.calKeepAspect
                ? safeH * prev.calNaturalAspect
                : prev.calWCm;
              return { ...prev, calHCm: safeH, calWCm: nextW };
            })
          }
        />
        <NumericSliderRow
          label="Posição X"
          unit="cm"
          value={config.calXCm}
          min={0}
          max={3}
          step={0.01}
          decimals={2}
          subLabel={`${Math.round(config.calXCm * PPCM)} px`}
          onChange={(val) =>
            onChangeConfig((prev) => ({ ...prev, calXCm: val }))
          }
        />
        <NumericSliderRow
          label="Posição Y"
          unit="cm"
          value={config.calYCm}
          min={6}
          max={11}
          step={0.01}
          decimals={2}
          subLabel={`${Math.round(config.calYCm * PPCM)} px`}
          onChange={(val) =>
            onChangeConfig((prev) => ({ ...prev, calYCm: val }))
          }
        />
      </AccordionSection>

      {/* 4. Mini-Foto (Canto Direito do Calendário) */}
      <AccordionSection
        title="Mini-Foto (Canto Direito)"
        icon={<UserSquare2 className="w-4 h-4" />}
        isOpen={openSections.mini}
        onToggle={() => toggle('mini')}
      >
        <label className="flex items-center justify-between gap-2 text-xs font-medium text-zinc-200 cursor-pointer">
          <span>Exibir mini-foto 3×4 sobre o calendário</span>
          <input
            type="checkbox"
            checked={config.showMiniPhoto}
            onChange={(e) =>
              onChangeConfig((prev) => ({
                ...prev,
                showMiniPhoto: e.target.checked,
              }))
            }
            className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
          />
        </label>

        {config.showMiniPhoto && (
          <div className="space-y-4">
            <p className="text-[11px] text-zinc-400 leading-relaxed">
              Arraste a mini-foto diretamente sobre o preview ou ajuste com precisão abaixo.
            </p>

            <NumericSliderRow
              label="Largura (proporção 3:4 fixa)"
              unit="cm"
              value={config.miniWCm}
              min={1.0}
              max={4.0}
              step={0.01}
              decimals={2}
              subLabel={`${miniWpx}×${miniHpx} px (${miniHCm.toFixed(2)} cm alt.)`}
              onChange={(val) =>
                onChangeConfig((prev) => ({
                  ...prev,
                  miniWCm: Math.max(0.5, val),
                }))
              }
            />
            <NumericSliderRow
              label="Posição X"
              unit="cm"
              value={config.miniXCm}
              min={0}
              max={9.5}
              step={0.01}
              decimals={2}
              subLabel={`${Math.round(config.miniXCm * PPCM)} px`}
              onChange={(val) =>
                onChangeConfig((prev) => ({ ...prev, miniXCm: val }))
              }
            />
            <NumericSliderRow
              label="Posição Y"
              unit="cm"
              value={config.miniYCm}
              min={6}
              max={14}
              step={0.01}
              decimals={2}
              subLabel={`${Math.round(config.miniYCm * PPCM)} px`}
              onChange={(val) =>
                onChangeConfig((prev) => ({ ...prev, miniYCm: val }))
              }
            />
            <NumericSliderRow
              label="Borda branca fina opcional"
              unit="mm"
              value={config.miniBorderMm}
              min={0}
              max={3}
              step={0.1}
              decimals={1}
              subLabel={`${Math.round(config.miniBorderMm * PPMM)} px`}
              onChange={(val) =>
                onChangeConfig((prev) => ({
                  ...prev,
                  miniBorderMm: Math.max(0, val),
                }))
              }
            />
          </div>
        )}
      </AccordionSection>

      {/* 5. Folha & Presets */}
      <AccordionSection
        title="Folha & Presets"
        icon={<Sliders className="w-4 h-4" />}
        isOpen={openSections.presets}
        onToggle={() => toggle('presets')}
      >
        {/* Orientation */}
        <div className="space-y-1.5">
          <span className="text-xs font-medium text-zinc-300 block">
            Orientação da folha (300 ppcm)
          </span>
          <div className="grid grid-cols-2 gap-1 p-1 bg-[#0B0D10] border border-[#232832] rounded-lg">
            {(
              [
                ['portrait', 'Retrato 10×15'],
                ['landscape', 'Paisagem 15×10'],
              ] as [Orientation, string][]
            ).map(([ori, label]) => (
              <button
                key={ori}
                type="button"
                onClick={() =>
                  onChangeConfig((prev) => ({ ...prev, orientation: ori }))
                }
                className={`px-2 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  config.orientation === ori
                    ? 'bg-amber-500 text-zinc-950 font-semibold'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Sheet background color */}
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-medium text-zinc-300">
            Cor de fundo da folha
          </span>
          <div className="flex items-center gap-2">
            {['#FFFFFF', '#F8FAFC', '#000000'].map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() =>
                  onChangeConfig((prev) => ({ ...prev, sheetBgColor: hex }))
                }
                title={hex}
                className={`w-5 h-5 rounded border cursor-pointer ${
                  config.sheetBgColor.toUpperCase() === hex
                    ? 'border-amber-400 ring-1 ring-amber-400'
                    : 'border-[#374050]'
                }`}
                style={{ backgroundColor: hex }}
              />
            ))}
            <label className="flex items-center gap-1.5 bg-[#0B0D10] border border-[#262C37] rounded px-1.5 py-0.5 cursor-pointer">
              <input
                type="color"
                value={config.sheetBgColor}
                onChange={(e) =>
                  onChangeConfig((prev) => ({
                    ...prev,
                    sheetBgColor: e.target.value.toUpperCase(),
                  }))
                }
                className="w-4 h-4 bg-transparent border-0 p-0 cursor-pointer"
              />
              <span className="text-[11px] font-mono text-zinc-300">
                {config.sheetBgColor.toUpperCase()}
              </span>
            </label>
          </div>
        </div>

        {/* Preset Actions */}
        <div className="grid grid-cols-1 gap-2 pt-2">
          <button
            type="button"
            onClick={onSavePreset}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-zinc-100 bg-[#1D222C] hover:bg-[#262C38] border border-[#303848] rounded-lg transition-colors cursor-pointer"
          >
            <Save className="w-3.5 h-3.5 text-amber-400" />
            <span>Salvar Configuração Atual como Padrão</span>
          </button>
          <button
            type="button"
            onClick={onRestoreSvgDefaults}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-zinc-300 bg-[#0E1116] hover:bg-[#171B22] border border-[#262C37] rounded-lg transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 text-zinc-400" />
            <span>Restaurar Coordenadas do SVG</span>
          </button>
        </div>
      </AccordionSection>
    </aside>
  );
};
