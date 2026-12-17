import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Header } from './components/Header';
import { PolaroidCropModal } from './components/PolaroidCropModal';
import { LastExportInfo, PreviewCanvas } from './components/PreviewCanvas';
import { SidebarControls } from './components/SidebarControls';
import {
  DEFAULT_CALENDAR_ASSET_URL,
  EDITOR_MODES,
  EditorMode,
  getDefaultConfigForMode,
  getModeGridSpec,
  LayoutConfig,
  PolaroidBulkExportProgress,
  PolaroidBulkItem,
  STORAGE_KEYS,
  SVG_DEFAULT_CONFIG,
} from './types/layout';
import {
  createDefaultCalendar2027Canvas,
  createSamplePortraitCanvas,
  exportPolaroidBulkAsZip,
  exportSheetAsJpeg,
} from './utils/canvasRenderer';
import { buildStandaloneOfflineHtml } from './utils/offlineHtmlGenerator';

function loadImageFromUrl(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = url;
  });
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });
}

function canvasSourceToDataUrl(src: CanvasImageSource): string | null {
  try {
    const w =
      src instanceof HTMLImageElement
        ? src.naturalWidth || src.width
        : src instanceof HTMLCanvasElement
          ? src.width
          : 0;
    const h =
      src instanceof HTMLImageElement
        ? src.naturalHeight || src.height
        : src instanceof HTMLCanvasElement
          ? src.height
          : 0;
    if (!w || !h) return null;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(src, 0, 0, w, h);
    return c.toDataURL('image/jpeg', 0.96);
  } catch {
    return null;
  }
}

function readStoredConfigForMode(mode: EditorMode): LayoutConfig {
  const defaults = getDefaultConfigForMode(mode);
  try {
    const raw =
      localStorage.getItem(STORAGE_KEYS.presetForMode(mode)) ??
      (mode === '3x4_cal'
        ? localStorage.getItem(STORAGE_KEYS.LEGACY_PRESET_3X4)
        : null);
    if (raw) {
      return { ...defaults, ...JSON.parse(raw) };
    }
  } catch {
    // Ignore malformed stored preset
  }
  return defaults;
}

function readAllInitialConfigs(): Record<EditorMode, LayoutConfig> {
  return {
    '3x4_cal': readStoredConfigForMode('3x4_cal'),
    '5x5': readStoredConfigForMode('5x5'),
    '5x7': readStoredConfigForMode('5x7'),
    polaroid: readStoredConfigForMode('polaroid'),
  };
}

export default function App() {
  // Always start in '3x4_cal' mode on page open/reload
  const [mode, setMode] = useState<EditorMode>('3x4_cal');
  const [configsByMode, setConfigsByMode] = useState<Record<EditorMode, LayoutConfig>>(
    readAllInitialConfigs
  );

  const config = configsByMode[mode];

  const handleChangeConfig = useCallback(
    (updater: (prev: LayoutConfig) => LayoutConfig) => {
      setConfigsByMode((prevAll) => ({
        ...prevAll,
        [mode]: updater(prevAll[mode]),
      }));
    },
    [mode]
  );

  // Customer photo state
  const [photoImg, setPhotoImg] = useState<CanvasImageSource | null>(null);
  const [photoName, setPhotoName] = useState<string | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [photoDimensions, setPhotoDimensions] = useState<{ w: number; h: number } | null>(null);

  // Polaroid 1:1 cropped canvas state (preserves raw photoImg for re-cropping in single mode)
  const [polaroidCroppedCanvas, setPolaroidCroppedCanvas] = useState<HTMLCanvasElement | null>(null);
  const [polaroidCroppedPreviewUrl, setPolaroidCroppedPreviewUrl] = useState<string | null>(null);
  const [isCropModalOpen, setIsCropModalOpen] = useState(false);

  // Polaroid Bulk mode state (activated automatically when >1 photos are uploaded in Polaroid mode)
  const [polaroidBulkItems, setPolaroidBulkItems] = useState<PolaroidBulkItem[]>([]);
  const [selectedBulkId, setSelectedBulkId] = useState<string | null>(null);
  const [cropTargetBulkId, setCropTargetBulkId] = useState<string | null>(null);
  const [bulkExportProgress, setBulkExportProgress] =
    useState<PolaroidBulkExportProgress | null>(null);

  const bulkItemsRef = useRef<PolaroidBulkItem[]>([]);
  bulkItemsRef.current = polaroidBulkItems;

  useEffect(() => {
    return () => {
      bulkItemsRef.current.forEach((it) => {
        try {
          URL.revokeObjectURL(it.objectUrl);
        } catch {
          // Ignore
        }
      });
    };
  }, []);

  // Pocket calendar: starts with synchronous fallback canvas while 2027.png / cached image loads
  const [calendarImg, setCalendarImg] = useState<CanvasImageSource>(() =>
    createDefaultCalendar2027Canvas()
  );
  const [defaultCalendarImg, setDefaultCalendarImg] = useState<HTMLImageElement | null>(null);
  const [calendarDataUrl, setCalendarDataUrl] = useState<string | null>(null);
  const [calendarName, setCalendarName] = useState<string | null>(null);
  const [isCustomCalendar, setIsCustomCalendar] = useState(false);

  const [lastExport, setLastExport] = useState<LastExportInfo | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2800);
  }, []);

  const handleSelectMode = useCallback(
    (nextMode: EditorMode) => {
      if (nextMode === mode) return;
      setMode(nextMode);
      const item = EDITOR_MODES.find((m) => m.id === nextMode);
      if (item) {
        showToast(`Modo alterado para ${item.label}.`);
      }
    },
    [mode, showToast]
  );

  // Load embedded 2027.png default + check localStorage cached calendar on mount
  useEffect(() => {
    let cancelled = false;

    loadImageFromUrl(DEFAULT_CALENDAR_ASSET_URL)
      .then((defaultImg) => {
        if (cancelled) return;
        setDefaultCalendarImg(defaultImg);

        let savedCalUrl: string | null = null;
        try {
          savedCalUrl = localStorage.getItem(STORAGE_KEYS.CALENDAR_DATA_URL);
        } catch {
          savedCalUrl = null;
        }
        if (!savedCalUrl) {
          setCalendarImg(defaultImg);
          setIsCustomCalendar(false);
          setConfigsByMode((prevAll) => ({
            ...prevAll,
            '3x4_cal': {
              ...prevAll['3x4_cal'],
              calNaturalAspect: defaultImg.naturalWidth / defaultImg.naturalHeight,
            },
          }));
        }
      })
      .catch(() => {
        // Keep procedural fallback if asset fails to load
      });

    try {
      const savedCalUrl = localStorage.getItem(STORAGE_KEYS.CALENDAR_DATA_URL);
      const savedCalName = localStorage.getItem(STORAGE_KEYS.CALENDAR_NAME);
      if (savedCalUrl) {
        loadImageFromUrl(savedCalUrl)
          .then((img) => {
            if (cancelled) return;
            setCalendarImg(img);
            setCalendarDataUrl(savedCalUrl);
            setCalendarName(savedCalName || 'Calendário salvo');
            setIsCustomCalendar(true);
            setConfigsByMode((prevAll) => ({
              ...prevAll,
              '3x4_cal': {
                ...prevAll['3x4_cal'],
                calNaturalAspect: img.naturalWidth / img.naturalHeight,
              },
            }));
          })
          .catch(() => {
            // Fallback to default 2027.png if cached entry is corrupted
          });
      }
    } catch {
      // Ignore storage access errors
    }

    return () => {
      cancelled = true;
    };
  }, []);

  const handleSelectPhotoFile = useCallback(
    async (file: File) => {
      try {
        const dataUrl = await readFileAsDataUrl(file);
        const img = await loadImageFromUrl(dataUrl);
        const spec = getModeGridSpec(mode);
        setPhotoImg(img);
        setPhotoName(file.name);
        setPhotoPreviewUrl(dataUrl);
        setPhotoDimensions({ w: img.naturalWidth, h: img.naturalHeight });
        setPolaroidCroppedCanvas(null);
        setPolaroidCroppedPreviewUrl(null);

        if (mode === 'polaroid') {
          setCropTargetBulkId(null);
          setIsCropModalOpen(true);
        } else {
          showToast(
            mode === '3x4_cal'
              ? `Foto "${file.name}" aplicada às 6 posições + mini-foto.`
              : `Foto "${file.name}" aplicada às ${spec.cols * spec.rows} posições ${spec.labelShort}.`
          );
        }
      } catch {
        showToast('Não foi possível ler a imagem selecionada.');
      }
    },
    [mode, showToast]
  );

  const createBulkItemFromFile = useCallback(
    async (file: File, baseConfig: LayoutConfig): Promise<PolaroidBulkItem> => {
      const objectUrl = URL.createObjectURL(file);
      try {
        const img = await loadImageFromUrl(objectUrl);
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        const coverZoom =
          w > 0 && h > 0 ? Number((Math.max(w, h) / Math.min(w, h)).toFixed(4)) : 1;
        return {
          id: `pol_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
          fileName: file.name,
          sourceImg: img,
          sourceDimensions: { w, h },
          objectUrl,
          cropZoom: coverZoom,
          cropOffset: { x: 0, y: 0 },
          caption: '',
          font: baseConfig.polaroidFont,
          fontSizeMm: baseConfig.polaroidFontSizeMm,
          textColor: baseConfig.polaroidTextColor,
          captionOffsetYMm: baseConfig.polaroidCaptionOffsetYMm,
        };
      } catch (err) {
        URL.revokeObjectURL(objectUrl);
        throw err;
      }
    },
    []
  );

  const handleSelectPhotoFiles = useCallback(
    async (files: File[]) => {
      const imageFiles = files.filter((f) => f.type.startsWith('image/'));
      if (imageFiles.length === 0) return;

      // Single photo when NOT in bulk mode -> preserve single Polaroid crop flow
      if (polaroidBulkItems.length === 0 && imageFiles.length === 1) {
        await handleSelectPhotoFile(imageFiles[0]);
        return;
      }

      const basePolaroidConfig = configsByMode.polaroid;
      const settled = await Promise.allSettled(
        imageFiles.map((file) => createBulkItemFromFile(file, basePolaroidConfig))
      );
      const created: PolaroidBulkItem[] = [];
      for (const res of settled) {
        if (res.status === 'fulfilled') created.push(res.value);
      }

      if (created.length === 0) {
        showToast('Não foi possível ler as imagens selecionadas.');
        return;
      }

      if (polaroidBulkItems.length > 0) {
        setPolaroidBulkItems((prev) => [...prev, ...created]);
        showToast(
          `${created.length} ${created.length === 1 ? 'foto adicionada' : 'fotos adicionadas'} ao lote Polaroid.`
        );
      } else {
        setPhotoImg(null);
        setPhotoName(null);
        setPhotoPreviewUrl(null);
        setPhotoDimensions(null);
        setPolaroidCroppedCanvas(null);
        setPolaroidCroppedPreviewUrl(null);
        setIsCropModalOpen(false);
        setCropTargetBulkId(null);
        setPolaroidBulkItems(created);
        setSelectedBulkId(created[0].id);
        showToast(
          `Modo Lote Polaroid ativado com ${created.length} fotos (corte 1:1 centralizado).`
        );
      }
    },
    [
      configsByMode.polaroid,
      createBulkItemFromFile,
      handleSelectPhotoFile,
      polaroidBulkItems.length,
      showToast,
    ]
  );

  const handleRemoveBulkItem = useCallback(
    (id: string) => {
      setPolaroidBulkItems((prev) => {
        const idx = prev.findIndex((it) => it.id === id);
        if (idx === -1) return prev;
        try {
          URL.revokeObjectURL(prev[idx].objectUrl);
        } catch {
          // Ignore
        }
        const next = prev.filter((it) => it.id !== id);
        setSelectedBulkId((curSelected) => {
          if (curSelected !== id) return curSelected;
          if (next.length === 0) return null;
          return next[Math.min(idx, next.length - 1)].id;
        });
        return next;
      });
      if (cropTargetBulkId === id) {
        setIsCropModalOpen(false);
        setCropTargetBulkId(null);
      }
    },
    [cropTargetBulkId]
  );

  const handleClearBulkItems = useCallback(() => {
    setPolaroidBulkItems((prev) => {
      prev.forEach((it) => {
        try {
          URL.revokeObjectURL(it.objectUrl);
        } catch {
          // Ignore
        }
      });
      return [];
    });
    setSelectedBulkId(null);
    setCropTargetBulkId(null);
    setIsCropModalOpen(false);
    showToast('Lote Polaroid limpo.');
  }, [showToast]);

  const handleUpdateSelectedBulkItem = useCallback(
    (patch: Partial<PolaroidBulkItem>) => {
      if (!selectedBulkId) return;
      setPolaroidBulkItems((prev) =>
        prev.map((item) =>
          item.id === selectedBulkId ? { ...item, ...patch } : item
        )
      );
    },
    [selectedBulkId]
  );

  const handleApplyStyleToAllBulk = useCallback(() => {
    if (!selectedBulkId) return;
    setPolaroidBulkItems((prev) => {
      const source = prev.find((it) => it.id === selectedBulkId);
      if (!source) return prev;
      return prev.map((it) => ({
        ...it,
        font: source.font,
        fontSizeMm: source.fontSizeMm,
        textColor: source.textColor,
        captionOffsetYMm: source.captionOffsetYMm,
      }));
    });
    showToast(`Estilo da legenda aplicado a todas as ${polaroidBulkItems.length} fotos.`);
  }, [polaroidBulkItems.length, selectedBulkId, showToast]);

  const handleOpenBulkItemCrop = useCallback((id: string) => {
    setSelectedBulkId(id);
    setCropTargetBulkId(id);
    setIsCropModalOpen(true);
  }, []);

  const handleLoadSamplePhoto = useCallback(() => {
    const sample = createSamplePortraitCanvas(mode);
    const spec = getModeGridSpec(mode);
    const nameSlug = mode === '3x4_cal' ? '3x4' : mode;
    const dataUrl = sample.toDataURL('image/png');
    setPhotoImg(sample);
    setPhotoName(`retrato_teste_${nameSlug}.png`);
    setPhotoPreviewUrl(dataUrl);
    setPhotoDimensions({ w: sample.width, h: sample.height });
    if (mode === 'polaroid') {
      setPolaroidCroppedCanvas(sample);
      setPolaroidCroppedPreviewUrl(dataUrl);
    } else {
      setPolaroidCroppedCanvas(null);
      setPolaroidCroppedPreviewUrl(null);
    }
    showToast(`Foto de teste ${spec.labelShort} carregada.`);
  }, [mode, showToast]);

  const handleClearPhoto = useCallback(() => {
    setPhotoImg(null);
    setPhotoName(null);
    setPhotoPreviewUrl(null);
    setPhotoDimensions(null);
    setPolaroidCroppedCanvas(null);
    setPolaroidCroppedPreviewUrl(null);
  }, []);

  const handleConfirmPolaroidCrop = useCallback(
    (
      cropped: HTMLCanvasElement,
      cropState: { zoom: number; offset: { x: number; y: number } }
    ) => {
      if (cropTargetBulkId) {
        setPolaroidBulkItems((prev) =>
          prev.map((item) =>
            item.id === cropTargetBulkId
              ? {
                  ...item,
                  cropZoom: cropState.zoom,
                  cropOffset: cropState.offset,
                }
              : item
          )
        );
        setIsCropModalOpen(false);
        setCropTargetBulkId(null);
        showToast('Recorte 1:1 atualizado para a Polaroid selecionada.');
        return;
      }

      setPolaroidCroppedCanvas(cropped);
      setPolaroidCroppedPreviewUrl(cropped.toDataURL('image/png'));
      setIsCropModalOpen(false);
      showToast('Recorte 1:1 aplicado à Polaroid 9×12.');
    },
    [cropTargetBulkId, showToast]
  );

  const handleSelectCalendarFile = useCallback(
    async (file: File) => {
      try {
        const dataUrl = await readFileAsDataUrl(file);
        const img = await loadImageFromUrl(dataUrl);
        const aspect = img.naturalWidth / img.naturalHeight;

        setCalendarImg(img);
        setCalendarDataUrl(dataUrl);
        setCalendarName(file.name);
        setIsCustomCalendar(true);
        setConfigsByMode((prevAll) => {
          const cur = prevAll['3x4_cal'];
          return {
            ...prevAll,
            '3x4_cal': {
              ...cur,
              calNaturalAspect: aspect,
              calHCm: cur.calKeepAspect
                ? Number((cur.calWCm / aspect).toFixed(4))
                : cur.calHCm,
            },
          };
        });

        try {
          localStorage.setItem(STORAGE_KEYS.CALENDAR_DATA_URL, dataUrl);
          localStorage.setItem(STORAGE_KEYS.CALENDAR_NAME, file.name);
          showToast(`Calendário "${file.name}" salvo no navegador.`);
        } catch {
          showToast(
            `Calendário "${file.name}" carregado (arquivo grande demais para salvar no navegador).`
          );
        }
      } catch {
        showToast('Erro ao carregar a imagem do calendário.');
      }
    },
    [showToast]
  );

  const handleClearCalendar = useCallback(() => {
    try {
      localStorage.removeItem(STORAGE_KEYS.CALENDAR_DATA_URL);
      localStorage.removeItem(STORAGE_KEYS.CALENDAR_NAME);
    } catch {
      // Ignore
    }

    if (defaultCalendarImg) {
      const aspect = defaultCalendarImg.naturalWidth / defaultCalendarImg.naturalHeight;
      setCalendarImg(defaultCalendarImg);
      setConfigsByMode((prevAll) => {
        const cur = prevAll['3x4_cal'];
        return {
          ...prevAll,
          '3x4_cal': {
            ...cur,
            calNaturalAspect: aspect,
            calWCm: SVG_DEFAULT_CONFIG.calWCm,
            calHCm: cur.calKeepAspect
              ? Number((SVG_DEFAULT_CONFIG.calWCm / aspect).toFixed(4))
              : SVG_DEFAULT_CONFIG.calHCm,
          },
        };
      });
    } else {
      setCalendarImg(createDefaultCalendar2027Canvas());
      loadImageFromUrl(DEFAULT_CALENDAR_ASSET_URL)
        .then((img) => {
          setDefaultCalendarImg(img);
          setCalendarImg(img);
        })
        .catch(() => {});
      setConfigsByMode((prevAll) => ({
        ...prevAll,
        '3x4_cal': {
          ...prevAll['3x4_cal'],
          calNaturalAspect: SVG_DEFAULT_CONFIG.calNaturalAspect,
          calWCm: SVG_DEFAULT_CONFIG.calWCm,
          calHCm: SVG_DEFAULT_CONFIG.calHCm,
        },
      }));
    }

    setCalendarDataUrl(null);
    setCalendarName(null);
    setIsCustomCalendar(false);
    showToast('Cache limpo. Calendário 2027.png padrão restaurado.');
  }, [defaultCalendarImg, showToast]);

  const handleSavePreset = useCallback(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.presetForMode(mode), JSON.stringify(config));
      const item = EDITOR_MODES.find((m) => m.id === mode);
      showToast(`Padrão salvo para o modo ${item?.shortLabel || mode}.`);
    } catch {
      showToast('Não foi possível salvar a configuração no navegador.');
    }
  }, [config, mode, showToast]);

  const handleRestoreSvgDefaults = useCallback(() => {
    const base = getDefaultConfigForMode(mode);
    setConfigsByMode((prevAll) => {
      const cur = prevAll[mode];
      return {
        ...prevAll,
        [mode]: {
          ...base,
          orientation: cur.orientation,
          polaroidCaption: mode === 'polaroid' ? cur.polaroidCaption : base.polaroidCaption,
          calNaturalAspect:
            mode === '3x4_cal'
              ? isCustomCalendar
                ? cur.calNaturalAspect
                : defaultCalendarImg
                  ? defaultCalendarImg.naturalWidth / defaultCalendarImg.naturalHeight
                  : SVG_DEFAULT_CONFIG.calNaturalAspect
              : base.calNaturalAspect,
        },
      };
    });
    const spec = getModeGridSpec(mode);
    showToast(`Coordenadas originais do SVG (${spec.labelShort}) restauradas.`);
  }, [defaultCalendarImg, isCustomCalendar, mode, showToast]);

  const isPolaroidBulk = mode === 'polaroid' && polaroidBulkItems.length > 0;

  const handleExportJpeg = useCallback(async () => {
    if (isPolaroidBulk) {
      if (bulkExportProgress) return;
      try {
        const result = await exportPolaroidBulkAsZip({
          items: polaroidBulkItems,
          baseConfig: config,
          onProgress: setBulkExportProgress,
        });
        setLastExport(result);
        showToast(`Lote ZIP exportado: ${result.filename} (${result.count} fotos).`);
      } catch {
        showToast('Erro ao gerar o arquivo .ZIP do lote Polaroid.');
      } finally {
        setBulkExportProgress(null);
      }
      return;
    }

    const result = exportSheetAsJpeg({
      mode,
      config,
      photoImg,
      polaroidCroppedImg: polaroidCroppedCanvas,
      calendarImg,
    });
    setLastExport(result);
    showToast(`Exportado: ${result.filename}`);
  }, [
    isPolaroidBulk,
    bulkExportProgress,
    polaroidBulkItems,
    mode,
    config,
    photoImg,
    polaroidCroppedCanvas,
    calendarImg,
    showToast,
  ]);

  const handleDownloadOfflineHtml = useCallback(() => {
    const defaultCalUri = defaultCalendarImg
      ? canvasSourceToDataUrl(defaultCalendarImg)
      : canvasSourceToDataUrl(calendarImg);

    const html = buildStandaloneOfflineHtml({
      defaultCalendarDataUrl: defaultCalUri,
      customCalendarDataUrl: calendarDataUrl,
      customCalendarName: calendarName,
    });
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'lira-lab-montagem-offline.html';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    showToast('Arquivo HTML único offline baixado com os 4 modos embutidos.');
  }, [calendarDataUrl, calendarImg, calendarName, defaultCalendarImg, showToast]);

  // Global keyboard shortcuts: Ctrl+Enter and Ctrl+S (disabled while crop modal is open)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isCropModalOpen) return;
      if ((e.ctrlKey || e.metaKey) && (e.key === 'Enter' || e.key.toLowerCase() === 's')) {
        e.preventDefault();
        void handleExportJpeg();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleExportJpeg, isCropModalOpen]);

  const cropTargetBulkItem = cropTargetBulkId
    ? polaroidBulkItems.find((it) => it.id === cropTargetBulkId) ?? null
    : null;

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-[#0B0D10] text-zinc-100">
      <Header
        mode={mode}
        onSelectMode={handleSelectMode}
        orientation={config.orientation}
        isPolaroidBulk={isPolaroidBulk}
        bulkCount={polaroidBulkItems.length}
        bulkExportProgress={bulkExportProgress}
        onExportJpeg={() => void handleExportJpeg()}
        onDownloadOfflineHtml={handleDownloadOfflineHtml}
      />

      <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
        <SidebarControls
          mode={mode}
          config={config}
          onChangeConfig={handleChangeConfig}
          photoName={photoName}
          photoPreviewUrl={photoPreviewUrl}
          polaroidCroppedPreviewUrl={polaroidCroppedPreviewUrl}
          photoDimensions={photoDimensions}
          polaroidBulkItems={polaroidBulkItems}
          selectedBulkId={selectedBulkId}
          onSelectPhotoFile={handleSelectPhotoFile}
          onSelectPhotoFiles={handleSelectPhotoFiles}
          onLoadSamplePhoto={handleLoadSamplePhoto}
          onClearPhoto={handleClearPhoto}
          onOpenPolaroidCrop={() => {
            if (photoImg) {
              setCropTargetBulkId(null);
              setIsCropModalOpen(true);
            }
          }}
          onSelectBulkItem={setSelectedBulkId}
          onRemoveBulkItem={handleRemoveBulkItem}
          onClearBulkItems={handleClearBulkItems}
          onUpdateSelectedBulkItem={handleUpdateSelectedBulkItem}
          onApplyStyleToAllBulk={handleApplyStyleToAllBulk}
          onOpenBulkItemCrop={handleOpenBulkItemCrop}
          calendarName={calendarName}
          isCustomCalendar={isCustomCalendar}
          onSelectCalendarFile={handleSelectCalendarFile}
          onClearCalendar={handleClearCalendar}
          onSavePreset={handleSavePreset}
          onRestoreSvgDefaults={handleRestoreSvgDefaults}
        />

        <PreviewCanvas
          mode={mode}
          config={config}
          onChangeConfig={handleChangeConfig}
          photoImg={photoImg}
          polaroidCroppedImg={polaroidCroppedCanvas}
          calendarImg={calendarImg}
          polaroidBulkItems={polaroidBulkItems}
          selectedBulkId={selectedBulkId}
          onSelectBulkItem={setSelectedBulkId}
          onRemoveBulkItem={handleRemoveBulkItem}
          onOpenBulkItemCrop={handleOpenBulkItemCrop}
          bulkExportProgress={bulkExportProgress}
          onSelectPhotoFile={handleSelectPhotoFile}
          onSelectPhotoFiles={handleSelectPhotoFiles}
          onOpenPolaroidCrop={() => {
            if (photoImg) {
              setCropTargetBulkId(null);
              setIsCropModalOpen(true);
            }
          }}
          onExportJpeg={() => void handleExportJpeg()}
          lastExport={lastExport}
        />
      </div>

      <PolaroidCropModal
        isOpen={isCropModalOpen}
        sourceImg={cropTargetBulkItem ? cropTargetBulkItem.sourceImg : photoImg}
        fileName={cropTargetBulkItem ? cropTargetBulkItem.fileName : photoName}
        initialZoom={cropTargetBulkItem ? cropTargetBulkItem.cropZoom : undefined}
        initialOffset={cropTargetBulkItem ? cropTargetBulkItem.cropOffset : undefined}
        onCancel={() => {
          setIsCropModalOpen(false);
          setCropTargetBulkId(null);
        }}
        onConfirm={handleConfirmPolaroidCrop}
      />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-14 right-5 z-50 px-3.5 py-2.5 rounded-lg bg-[#181C24] border border-[#2F3645] text-xs font-medium text-zinc-100 shadow-lg"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
