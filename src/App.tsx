import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Header } from './components/Header';
import { PolaroidCropModal } from './components/PolaroidCropModal';
import { LastExportInfo, PreviewCanvas } from './components/PreviewCanvas';
import { SidebarControls } from './components/SidebarControls';
import {
  ChaveiroBulkItem,
  ChaveiroPhotoSlot,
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
  drawImageWithAspectTransform,
  exportBolaNatalBulkAsZip,
  exportChaveiroBulkAsZip,
  exportPolaroidBulkAsZip,
  exportSheetAsJpeg,
  getAspectCoverZoom,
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

function safeRevokeBlobUrl(url?: string | null) {
  if (!url || !url.startsWith('blob:')) return;
  try {
    URL.revokeObjectURL(url);
  } catch {
    // Ignore
  }
}

function renderAspectCropCanvas(
  sourceImg: CanvasImageSource,
  ratioW: number,
  ratioH: number,
  zoom: number,
  offset: { x: number; y: number }
): HTMLCanvasElement | null {
  const srcW =
    sourceImg instanceof HTMLImageElement
      ? sourceImg.naturalWidth || sourceImg.width
      : sourceImg instanceof HTMLCanvasElement
        ? sourceImg.width
        : typeof ImageBitmap !== 'undefined' && sourceImg instanceof ImageBitmap
          ? sourceImg.width
          : 0;
  const srcH =
    sourceImg instanceof HTMLImageElement
      ? sourceImg.naturalHeight || sourceImg.height
      : sourceImg instanceof HTMLCanvasElement
        ? sourceImg.height
        : typeof ImageBitmap !== 'undefined' && sourceImg instanceof ImageBitmap
          ? sourceImg.height
          : 0;
  if (!srcW || !srcH) return null;

  const outW = ratioW === 3 && ratioH === 4 ? 1800 : 1800;
  const outH = Math.round((outW * ratioH) / ratioW);
  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  drawImageWithAspectTransform(ctx, sourceImg, srcW, srcH, 0, 0, outW, outH, zoom, offset);
  return canvas;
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
    bola_natal: readStoredConfigForMode('bola_natal'),
    '3x4_cliente': readStoredConfigForMode('3x4_cliente'),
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

  // Polaroid & Bola de Natal 1:1 and 3x4_cliente 3:4 cropped canvas state
  const [polaroidCroppedCanvas, setPolaroidCroppedCanvas] = useState<HTMLCanvasElement | null>(null);
  const [polaroidCroppedPreviewUrl, setPolaroidCroppedPreviewUrl] = useState<string | null>(null);
  const [bolaCroppedCanvas, setBolaCroppedCanvas] = useState<HTMLCanvasElement | null>(null);
  const [bolaCroppedPreviewUrl, setBolaCroppedPreviewUrl] = useState<string | null>(null);
  const [clienteACroppedCanvas, setClienteACroppedCanvas] = useState<HTMLCanvasElement | null>(null);
  const [clienteACroppedPreviewUrl, setClienteACroppedPreviewUrl] = useState<string | null>(null);
  const [clienteACropState, setClienteACropState] = useState<{
    zoom: number;
    offset: { x: number; y: number };
  } | null>(null);

  // 3x4_cliente Chaveiro Foto B (single mode)
  const [clienteBImg, setClienteBImg] = useState<CanvasImageSource | null>(null);
  const [clienteBName, setClienteBName] = useState<string | null>(null);
  const [clienteBPreviewUrl, setClienteBPreviewUrl] = useState<string | null>(null);
  const [clienteBDimensions, setClienteBDimensions] = useState<{ w: number; h: number } | null>(null);
  const [clienteBCroppedCanvas, setClienteBCroppedCanvas] = useState<HTMLCanvasElement | null>(null);
  const [clienteBCroppedPreviewUrl, setClienteBCroppedPreviewUrl] = useState<string | null>(null);
  const [clienteBCropState, setClienteBCropState] = useState<{
    zoom: number;
    offset: { x: number; y: number };
  } | null>(null);

  const [isCropModalOpen, setIsCropModalOpen] = useState(false);
  const [cropTargetMode, setCropTargetMode] = useState<
    'polaroid' | 'bola_natal' | 'cliente_a' | 'cliente_b'
  >('polaroid');

  // Bulk mode states (isolated per mode so switching modes preserves batches)
  const [polaroidBulkItems, setPolaroidBulkItems] = useState<PolaroidBulkItem[]>([]);
  const [selectedBulkId, setSelectedBulkId] = useState<string | null>(null);
  const [bolaBulkItems, setBolaBulkItems] = useState<PolaroidBulkItem[]>([]);
  const [selectedBolaBulkId, setSelectedBolaBulkId] = useState<string | null>(null);
  const [chaveiroBulkItems, setChaveiroBulkItems] = useState<ChaveiroBulkItem[]>([]);
  const [selectedChaveiroBulkId, setSelectedChaveiroBulkId] = useState<string | null>(null);
  const [cropTargetBulkId, setCropTargetBulkId] = useState<string | null>(null);
  const [bulkExportProgress, setBulkExportProgress] =
    useState<PolaroidBulkExportProgress | null>(null);

  const bulkItemsRef = useRef<PolaroidBulkItem[]>([]);
  bulkItemsRef.current = polaroidBulkItems;
  const bolaBulkItemsRef = useRef<PolaroidBulkItem[]>([]);
  bolaBulkItemsRef.current = bolaBulkItems;
  const chaveiroBulkItemsRef = useRef<ChaveiroBulkItem[]>([]);
  chaveiroBulkItemsRef.current = chaveiroBulkItems;

  useEffect(() => {
    return () => {
      [...bulkItemsRef.current, ...bolaBulkItemsRef.current].forEach((it) => {
        try {
          URL.revokeObjectURL(it.objectUrl);
        } catch {
          // Ignore
        }
      });
      chaveiroBulkItemsRef.current.forEach((it) => {
        safeRevokeBlobUrl(it.photoA?.objectUrl);
        safeRevokeBlobUrl(it.photoB?.objectUrl);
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
        setBolaCroppedCanvas(null);
        setBolaCroppedPreviewUrl(null);
        setClienteACroppedCanvas(null);
        setClienteACroppedPreviewUrl(null);
        setClienteACropState(null);

        if (mode === 'polaroid' || mode === 'bola_natal') {
          setCropTargetMode(mode);
          setCropTargetBulkId(null);
          setIsCropModalOpen(true);
        } else if (mode === '3x4_cliente') {
          setCropTargetMode('cliente_a');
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

  const handleSelectClienteBFile = useCallback(
    async (file: File) => {
      try {
        const dataUrl = await readFileAsDataUrl(file);
        const img = await loadImageFromUrl(dataUrl);
        setClienteBImg(img);
        setClienteBName(file.name);
        setClienteBPreviewUrl(dataUrl);
        setClienteBDimensions({ w: img.naturalWidth, h: img.naturalHeight });
        setClienteBCroppedCanvas(null);
        setClienteBCroppedPreviewUrl(null);
        setClienteBCropState(null);
        setCropTargetMode('cliente_b');
        setCropTargetBulkId(null);
        setIsCropModalOpen(true);
      } catch {
        showToast('Não foi possível ler a Foto B selecionada.');
      }
    },
    [showToast]
  );

  const handleClearClienteB = useCallback(() => {
    setClienteBImg(null);
    setClienteBName(null);
    setClienteBPreviewUrl(null);
    setClienteBDimensions(null);
    setClienteBCroppedCanvas(null);
    setClienteBCroppedPreviewUrl(null);
    setClienteBCropState(null);
  }, []);

  const createChaveiroSlotFromFile = useCallback(
    async (file: File): Promise<ChaveiroPhotoSlot> => {
      const objectUrl = URL.createObjectURL(file);
      try {
        const img = await loadImageFromUrl(objectUrl);
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        const coverZoom = getAspectCoverZoom(w, h, 3, 4);
        return {
          fileName: file.name,
          sourceImg: img,
          sourceDimensions: { w, h },
          objectUrl,
          cropZoom: coverZoom,
          cropOffset: { x: 0, y: 0 },
        };
      } catch (err) {
        URL.revokeObjectURL(objectUrl);
        throw err;
      }
    },
    []
  );

  const demoteChaveiroSheetToSingle = useCallback((item: ChaveiroBulkItem) => {
    if (item.photoA) {
      const slotA = item.photoA;
      setPhotoImg(slotA.sourceImg);
      setPhotoName(slotA.fileName);
      setPhotoPreviewUrl(slotA.objectUrl);
      setPhotoDimensions(slotA.sourceDimensions);
      setClienteACropState({ zoom: slotA.cropZoom, offset: slotA.cropOffset });
      const croppedA = renderAspectCropCanvas(
        slotA.sourceImg,
        3,
        4,
        slotA.cropZoom,
        slotA.cropOffset
      );
      setClienteACroppedCanvas(croppedA);
      setClienteACroppedPreviewUrl(
        croppedA ? croppedA.toDataURL('image/jpeg', 0.94) : null
      );
    } else {
      setPhotoImg(null);
      setPhotoName(null);
      setPhotoPreviewUrl(null);
      setPhotoDimensions(null);
      setClienteACropState(null);
      setClienteACroppedCanvas(null);
      setClienteACroppedPreviewUrl(null);
    }

    if (item.photoB) {
      const slotB = item.photoB;
      setClienteBImg(slotB.sourceImg);
      setClienteBName(slotB.fileName);
      setClienteBPreviewUrl(slotB.objectUrl);
      setClienteBDimensions(slotB.sourceDimensions);
      setClienteBCropState({ zoom: slotB.cropZoom, offset: slotB.cropOffset });
      const croppedB = renderAspectCropCanvas(
        slotB.sourceImg,
        3,
        4,
        slotB.cropZoom,
        slotB.cropOffset
      );
      setClienteBCroppedCanvas(croppedB);
      setClienteBCroppedPreviewUrl(
        croppedB ? croppedB.toDataURL('image/jpeg', 0.94) : null
      );
    } else {
      setClienteBImg(null);
      setClienteBName(null);
      setClienteBPreviewUrl(null);
      setClienteBDimensions(null);
      setClienteBCropState(null);
      setClienteBCroppedCanvas(null);
      setClienteBCroppedPreviewUrl(null);
    }

    setConfigsByMode((prevAll) => ({
      ...prevAll,
      '3x4_cliente': {
        ...prevAll['3x4_cliente'],
        clienteSwapCounts: item.swapCounts,
      },
    }));
  }, []);

  const handleAddChaveiroSheet = useCallback(() => {
    const newId = `chv_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const emptySheet: ChaveiroBulkItem = {
      id: newId,
      photoA: null,
      photoB: null,
      swapCounts: false,
    };

    const currentBulk = chaveiroBulkItemsRef.current;
    if (currentBulk.length === 0) {
      // Promote current single sheet into Sheet #1, preserving its photos, crops & swap state
      const slotA: ChaveiroPhotoSlot | null =
        photoImg && photoDimensions
          ? {
              fileName: photoName || 'foto_a.jpg',
              sourceImg: photoImg,
              sourceDimensions: photoDimensions,
              objectUrl: photoPreviewUrl || canvasSourceToDataUrl(photoImg) || '',
              cropZoom:
                clienteACropState?.zoom ??
                getAspectCoverZoom(photoDimensions.w, photoDimensions.h, 3, 4),
              cropOffset: clienteACropState?.offset ?? { x: 0, y: 0 },
            }
          : null;

      const slotB: ChaveiroPhotoSlot | null =
        clienteBImg && clienteBDimensions
          ? {
              fileName: clienteBName || 'foto_b.jpg',
              sourceImg: clienteBImg,
              sourceDimensions: clienteBDimensions,
              objectUrl: clienteBPreviewUrl || canvasSourceToDataUrl(clienteBImg) || '',
              cropZoom:
                clienteBCropState?.zoom ??
                getAspectCoverZoom(clienteBDimensions.w, clienteBDimensions.h, 3, 4),
              cropOffset: clienteBCropState?.offset ?? { x: 0, y: 0 },
            }
          : null;

      const sheet1: ChaveiroBulkItem = {
        id: `chv_${Date.now()}_init_${Math.random().toString(36).slice(2, 7)}`,
        photoA: slotA,
        photoB: slotB,
        swapCounts: configsByMode['3x4_cliente'].clienteSwapCounts,
      };

      setIsCropModalOpen(false);
      setCropTargetBulkId(null);
      setChaveiroBulkItems([sheet1, emptySheet]);
      setSelectedChaveiroBulkId(newId);
      showToast('Folha #2 adicionada. Modo lote visual ativado.');
      return;
    }

    setChaveiroBulkItems((prev) => [...prev, emptySheet]);
    setSelectedChaveiroBulkId(newId);
    showToast(`Folha #${currentBulk.length + 1} adicionada ao lote Chaveiro.`);
  }, [
    photoImg,
    photoDimensions,
    photoName,
    photoPreviewUrl,
    clienteACropState,
    clienteBImg,
    clienteBDimensions,
    clienteBName,
    clienteBPreviewUrl,
    clienteBCropState,
    configsByMode,
    showToast,
  ]);

  const handleReplaceChaveiroSlotFile = useCallback(
    async (id: string, slot: 'A' | 'B', file: File) => {
      try {
        const newSlot = await createChaveiroSlotFromFile(file);
        const existing = chaveiroBulkItemsRef.current.find((it) => it.id === id);
        const old = existing ? (slot === 'A' ? existing.photoA : existing.photoB) : null;
        safeRevokeBlobUrl(old?.objectUrl);

        setChaveiroBulkItems((prev) =>
          prev.map((item) => {
            if (item.id !== id) return item;
            return slot === 'A'
              ? { ...item, photoA: newSlot }
              : { ...item, photoB: newSlot };
          })
        );
        showToast(`Foto ${slot} atualizada na folha Chaveiro.`);
      } catch {
        showToast('Não foi possível ler a imagem selecionada.');
      }
    },
    [createChaveiroSlotFromFile, showToast]
  );

  const handleClearChaveiroSlot = useCallback(
    (id: string, slot: 'A' | 'B') => {
      const existing = chaveiroBulkItemsRef.current.find((it) => it.id === id);
      if (!existing) return;
      const old = slot === 'A' ? existing.photoA : existing.photoB;
      safeRevokeBlobUrl(old?.objectUrl);

      setChaveiroBulkItems((prev) =>
        prev.map((item) => {
          if (item.id !== id) return item;
          return slot === 'A' ? { ...item, photoA: null } : { ...item, photoB: null };
        })
      );
      if (
        cropTargetBulkId === id &&
        ((slot === 'A' && cropTargetMode === 'cliente_a') ||
          (slot === 'B' && cropTargetMode === 'cliente_b'))
      ) {
        setIsCropModalOpen(false);
        setCropTargetBulkId(null);
      }
      showToast(`Foto ${slot} removida da folha.`);
    },
    [cropTargetBulkId, cropTargetMode, showToast]
  );

  const handleRemoveChaveiroBulkItem = useCallback(
    (id: string) => {
      const prev = chaveiroBulkItemsRef.current;
      const idx = prev.findIndex((it) => it.id === id);
      if (idx === -1) return;

      const target = prev[idx];
      safeRevokeBlobUrl(target.photoA?.objectUrl);
      safeRevokeBlobUrl(target.photoB?.objectUrl);

      const next = prev.filter((it) => it.id !== id);

      if (cropTargetBulkId === id) {
        setIsCropModalOpen(false);
        setCropTargetBulkId(null);
      }

      if (next.length === 1) {
        // Seamlessly return to single-sheet view preserving the remaining sheet
        demoteChaveiroSheetToSingle(next[0]);
        setChaveiroBulkItems([]);
        setSelectedChaveiroBulkId(null);
        showToast('Voltou para o modo de 1 folha mantendo as fotos.');
        return;
      }

      setChaveiroBulkItems(next);
      setSelectedChaveiroBulkId((cur) => {
        if (cur !== id) return cur;
        if (next.length === 0) return null;
        return next[Math.min(idx, next.length - 1)].id;
      });
    },
    [cropTargetBulkId, demoteChaveiroSheetToSingle, showToast]
  );

  const handleClearChaveiroBulkItems = useCallback(() => {
    const prev = chaveiroBulkItemsRef.current;
    const keep =
      prev.find((it) => it.id === selectedChaveiroBulkId) ?? prev[0] ?? null;

    prev.forEach((it) => {
      if (keep && it.id === keep.id) return;
      safeRevokeBlobUrl(it.photoA?.objectUrl);
      safeRevokeBlobUrl(it.photoB?.objectUrl);
    });

    if (keep) {
      demoteChaveiroSheetToSingle(keep);
    }

    setChaveiroBulkItems([]);
    setSelectedChaveiroBulkId(null);
    setCropTargetBulkId(null);
    setIsCropModalOpen(false);
    showToast('Voltou para o modo de 1 folha mantendo a folha selecionada.');
  }, [selectedChaveiroBulkId, demoteChaveiroSheetToSingle, showToast]);

  const handleToggleChaveiroBulkSwap = useCallback((id: string) => {
    setChaveiroBulkItems((prev) =>
      prev.map((it) => (it.id === id ? { ...it, swapCounts: !it.swapCounts } : it))
    );
  }, []);

  const handleOpenChaveiroBulkCrop = useCallback((id: string, slot: 'A' | 'B') => {
    setSelectedChaveiroBulkId(id);
    setCropTargetBulkId(id);
    setCropTargetMode(slot === 'A' ? 'cliente_a' : 'cliente_b');
    setIsCropModalOpen(true);
  }, []);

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

      const isBola = mode === 'bola_natal';
      const activeItemsLen = isBola ? bolaBulkItems.length : polaroidBulkItems.length;
      const modeLabel = isBola ? 'Bola de Natal' : 'Polaroid';

      // Single photo when NOT in bulk mode -> preserve single 1:1 crop flow
      if (activeItemsLen === 0 && imageFiles.length === 1) {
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

      if (isBola) {
        if (bolaBulkItems.length > 0) {
          setBolaBulkItems((prev) => [...prev, ...created]);
          showToast(
            `${created.length} ${created.length === 1 ? 'foto adicionada' : 'fotos adicionadas'} ao lote ${modeLabel}.`
          );
        } else {
          setIsCropModalOpen(false);
          setCropTargetBulkId(null);
          setBolaBulkItems(created);
          setSelectedBolaBulkId(created[0].id);
          showToast(
            `Modo Lote ${modeLabel} ativado com ${created.length} fotos (corte 1:1 centralizado).`
          );
        }
        return;
      }

      if (polaroidBulkItems.length > 0) {
        setPolaroidBulkItems((prev) => [...prev, ...created]);
        showToast(
          `${created.length} ${created.length === 1 ? 'foto adicionada' : 'fotos adicionadas'} ao lote ${modeLabel}.`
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
          `Modo Lote ${modeLabel} ativado com ${created.length} fotos (corte 1:1 centralizado).`
        );
      }
    },
    [
      mode,
      bolaBulkItems.length,
      polaroidBulkItems.length,
      configsByMode.polaroid,
      createBulkItemFromFile,
      handleSelectPhotoFile,
      showToast,
    ]
  );

  const handleRemoveBulkItem = useCallback(
    (id: string) => {
      const isBola = mode === 'bola_natal';
      const setItems = isBola ? setBolaBulkItems : setPolaroidBulkItems;
      const setSelected = isBola ? setSelectedBolaBulkId : setSelectedBulkId;

      setItems((prev) => {
        const idx = prev.findIndex((it) => it.id === id);
        if (idx === -1) return prev;
        try {
          URL.revokeObjectURL(prev[idx].objectUrl);
        } catch {
          // Ignore
        }
        const next = prev.filter((it) => it.id !== id);
        setSelected((curSelected) => {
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
    [mode, cropTargetBulkId]
  );

  const handleClearBulkItems = useCallback(() => {
    const isBola = mode === 'bola_natal';
    const setItems = isBola ? setBolaBulkItems : setPolaroidBulkItems;
    const setSelected = isBola ? setSelectedBolaBulkId : setSelectedBulkId;

    setItems((prev) => {
      prev.forEach((it) => {
        try {
          URL.revokeObjectURL(it.objectUrl);
        } catch {
          // Ignore
        }
      });
      return [];
    });
    setSelected(null);
    setCropTargetBulkId(null);
    setIsCropModalOpen(false);
    showToast(isBola ? 'Lote Bola de Natal limpo.' : 'Lote Polaroid limpo.');
  }, [mode, showToast]);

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

  const handleOpenBulkItemCrop = useCallback(
    (id: string) => {
      if (mode === 'bola_natal') {
        setSelectedBolaBulkId(id);
        setCropTargetMode('bola_natal');
      } else {
        setSelectedBulkId(id);
        setCropTargetMode('polaroid');
      }
      setCropTargetBulkId(id);
      setIsCropModalOpen(true);
    },
    [mode]
  );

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
    } else if (mode === 'bola_natal') {
      setBolaCroppedCanvas(sample);
      setBolaCroppedPreviewUrl(dataUrl);
    } else if (mode === '3x4_cliente') {
      setClienteACroppedCanvas(sample);
      setClienteACroppedPreviewUrl(dataUrl);
      setClienteACropState(null);
    } else {
      setPolaroidCroppedCanvas(null);
      setPolaroidCroppedPreviewUrl(null);
      setBolaCroppedCanvas(null);
      setBolaCroppedPreviewUrl(null);
      setClienteACroppedCanvas(null);
      setClienteACroppedPreviewUrl(null);
      setClienteACropState(null);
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
    setBolaCroppedCanvas(null);
    setBolaCroppedPreviewUrl(null);
    setClienteACroppedCanvas(null);
    setClienteACroppedPreviewUrl(null);
    setClienteACropState(null);
  }, []);

  const handleConfirmPolaroidCrop = useCallback(
    (
      cropped: HTMLCanvasElement,
      cropState: { zoom: number; offset: { x: number; y: number } }
    ) => {
      if (cropTargetBulkId) {
        if (cropTargetMode === 'cliente_a' || cropTargetMode === 'cliente_b') {
          const isSlotA = cropTargetMode === 'cliente_a';
          setChaveiroBulkItems((prev) =>
            prev.map((item) => {
              if (item.id !== cropTargetBulkId) return item;
              if (isSlotA && item.photoA) {
                return {
                  ...item,
                  photoA: {
                    ...item.photoA,
                    cropZoom: cropState.zoom,
                    cropOffset: cropState.offset,
                  },
                };
              }
              if (!isSlotA && item.photoB) {
                return {
                  ...item,
                  photoB: {
                    ...item.photoB,
                    cropZoom: cropState.zoom,
                    cropOffset: cropState.offset,
                  },
                };
              }
              return item;
            })
          );
          setIsCropModalOpen(false);
          setCropTargetBulkId(null);
          showToast(
            `Recorte 3:4 da Foto ${isSlotA ? 'A' : 'B'} atualizado no lote Chaveiro.`
          );
          return;
        }

        const setItems =
          cropTargetMode === 'bola_natal' ? setBolaBulkItems : setPolaroidBulkItems;
        setItems((prev) =>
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
        showToast(
          cropTargetMode === 'bola_natal'
            ? 'Recorte 1:1 atualizado para a folha selecionada.'
            : 'Recorte 1:1 atualizado para a Polaroid selecionada.'
        );
        return;
      }

      if (cropTargetMode === 'cliente_a') {
        setClienteACroppedCanvas(cropped);
        setClienteACroppedPreviewUrl(cropped.toDataURL('image/png'));
        setClienteACropState(cropState);
        setIsCropModalOpen(false);
        showToast('Recorte 3:4 aplicado à Foto A.');
        return;
      }

      if (cropTargetMode === 'cliente_b') {
        setClienteBCroppedCanvas(cropped);
        setClienteBCroppedPreviewUrl(cropped.toDataURL('image/png'));
        setClienteBCropState(cropState);
        setIsCropModalOpen(false);
        showToast('Recorte 3:4 aplicado à Foto B.');
        return;
      }

      if (cropTargetMode === 'bola_natal') {
        setBolaCroppedCanvas(cropped);
        setBolaCroppedPreviewUrl(cropped.toDataURL('image/png'));
        setIsCropModalOpen(false);
        showToast('Recorte 1:1 aplicado às 2 bolas de Natal (10×15).');
        return;
      }

      setPolaroidCroppedCanvas(cropped);
      setPolaroidCroppedPreviewUrl(cropped.toDataURL('image/png'));
      setIsCropModalOpen(false);
      showToast('Recorte 1:1 aplicado à Polaroid 9×12.');
    },
    [cropTargetBulkId, cropTargetMode, showToast]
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
  const isBolaBulk = mode === 'bola_natal' && bolaBulkItems.length > 0;
  const isChaveiroBulk =
    mode === '3x4_cliente' &&
    config.clienteChaveiroMode &&
    chaveiroBulkItems.length > 0;
  const isActiveBulk = isPolaroidBulk || isBolaBulk || isChaveiroBulk;
  const activeBulkItems = mode === 'bola_natal' ? bolaBulkItems : polaroidBulkItems;
  const activeBulkCount = isChaveiroBulk
    ? chaveiroBulkItems.length
    : activeBulkItems.length;
  const activeSelectedBulkId = mode === 'bola_natal' ? selectedBolaBulkId : selectedBulkId;
  const activeCroppedCanvas =
    mode === 'bola_natal'
      ? bolaCroppedCanvas
      : mode === '3x4_cliente'
        ? clienteACroppedCanvas
        : polaroidCroppedCanvas;
  const activeCroppedPreviewUrl =
    mode === 'bola_natal'
      ? bolaCroppedPreviewUrl
      : mode === '3x4_cliente'
        ? clienteACroppedPreviewUrl
        : polaroidCroppedPreviewUrl;

  const handleExportJpeg = useCallback(async () => {
    if (isChaveiroBulk) {
      if (bulkExportProgress) return;
      try {
        const result = await exportChaveiroBulkAsZip({
          items: chaveiroBulkItems,
          baseConfig: config,
          onProgress: setBulkExportProgress,
        });
        setLastExport(result);
        showToast(`Lote ZIP exportado: ${result.filename} (${result.count} folhas).`);
      } catch {
        showToast('Erro ao gerar o arquivo .ZIP do lote Chaveiro.');
      } finally {
        setBulkExportProgress(null);
      }
      return;
    }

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

    if (isBolaBulk) {
      if (bulkExportProgress) return;
      try {
        const result = await exportBolaNatalBulkAsZip({
          items: bolaBulkItems,
          baseConfig: config,
          onProgress: setBulkExportProgress,
        });
        setLastExport(result);
        showToast(`Lote ZIP exportado: ${result.filename} (${result.count} folhas).`);
      } catch {
        showToast('Erro ao gerar o arquivo .ZIP do lote Bola de Natal.');
      } finally {
        setBulkExportProgress(null);
      }
      return;
    }

    const result = exportSheetAsJpeg({
      mode,
      config:
        mode === 'bola_natal' || mode === '3x4_cliente'
          ? { ...config, orientation: 'portrait' }
          : config,
      photoImg,
      polaroidCroppedImg: activeCroppedCanvas,
      clientePhotoBImg: mode === '3x4_cliente' ? clienteBImg : null,
      clientePhotoBCroppedImg: mode === '3x4_cliente' ? clienteBCroppedCanvas : null,
      calendarImg,
    });
    setLastExport(result);
    showToast(`Exportado: ${result.filename}`);
  }, [
    isChaveiroBulk,
    isPolaroidBulk,
    isBolaBulk,
    bulkExportProgress,
    chaveiroBulkItems,
    polaroidBulkItems,
    bolaBulkItems,
    mode,
    config,
    photoImg,
    activeCroppedCanvas,
    clienteBImg,
    clienteBCroppedCanvas,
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
    showToast('Arquivo HTML único offline baixado com os 6 modos embutidos.');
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

  const isClienteCrop = cropTargetMode === 'cliente_a' || cropTargetMode === 'cliente_b';
  const cropTargetList =
    cropTargetMode === 'bola_natal' ? bolaBulkItems : polaroidBulkItems;
  const cropTargetBulkItem =
    cropTargetBulkId && !isClienteCrop
      ? cropTargetList.find((it) => it.id === cropTargetBulkId) ?? null
      : null;
  const cropTargetChaveiroSlot =
    cropTargetBulkId && isClienteCrop
      ? (() => {
          const item = chaveiroBulkItems.find((it) => it.id === cropTargetBulkId);
          if (!item) return null;
          return cropTargetMode === 'cliente_a' ? item.photoA : item.photoB;
        })()
      : null;

  const cropModalSourceImg = cropTargetChaveiroSlot
    ? cropTargetChaveiroSlot.sourceImg
    : cropTargetBulkItem
      ? cropTargetBulkItem.sourceImg
      : cropTargetMode === 'cliente_b'
        ? clienteBImg
        : photoImg;
  const cropModalFileName = cropTargetChaveiroSlot
    ? cropTargetChaveiroSlot.fileName
    : cropTargetBulkItem
      ? cropTargetBulkItem.fileName
      : cropTargetMode === 'cliente_b'
        ? clienteBName
        : photoName;
  const cropModalInitialZoom = cropTargetChaveiroSlot
    ? cropTargetChaveiroSlot.cropZoom
    : cropTargetBulkItem
      ? cropTargetBulkItem.cropZoom
      : undefined;
  const cropModalInitialOffset = cropTargetChaveiroSlot
    ? cropTargetChaveiroSlot.cropOffset
    : cropTargetBulkItem
      ? cropTargetBulkItem.cropOffset
      : undefined;

  const handleOpenSingleCrop = useCallback(() => {
    if (!photoImg) return;
    if (mode === 'bola_natal') {
      setCropTargetMode('bola_natal');
    } else if (mode === '3x4_cliente') {
      setCropTargetMode('cliente_a');
    } else {
      setCropTargetMode('polaroid');
    }
    setCropTargetBulkId(null);
    setIsCropModalOpen(true);
  }, [mode, photoImg]);

  const handleOpenClienteCrop = useCallback(
    (slot: 'A' | 'B') => {
      if (slot === 'A' && !photoImg) return;
      if (slot === 'B' && !clienteBImg) return;
      setCropTargetMode(slot === 'A' ? 'cliente_a' : 'cliente_b');
      setCropTargetBulkId(null);
      setIsCropModalOpen(true);
    },
    [photoImg, clienteBImg]
  );

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-[#0B0D10] text-zinc-100">
      <Header
        mode={mode}
        onSelectMode={handleSelectMode}
        orientation={config.orientation}
        isPolaroidBulk={isActiveBulk}
        bulkCount={activeBulkCount}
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
          polaroidCroppedPreviewUrl={activeCroppedPreviewUrl}
          photoDimensions={photoDimensions}
          polaroidBulkItems={activeBulkItems}
          selectedBulkId={activeSelectedBulkId}
          onSelectPhotoFile={handleSelectPhotoFile}
          onSelectPhotoFiles={handleSelectPhotoFiles}
          onLoadSamplePhoto={handleLoadSamplePhoto}
          onClearPhoto={handleClearPhoto}
          onOpenPolaroidCrop={handleOpenSingleCrop}
          onSelectBulkItem={
            mode === 'bola_natal' ? setSelectedBolaBulkId : setSelectedBulkId
          }
          onRemoveBulkItem={handleRemoveBulkItem}
          onClearBulkItems={handleClearBulkItems}
          onUpdateSelectedBulkItem={handleUpdateSelectedBulkItem}
          onApplyStyleToAllBulk={handleApplyStyleToAllBulk}
          onOpenBulkItemCrop={handleOpenBulkItemCrop}
          clienteBName={clienteBName}
          clienteBPreviewUrl={clienteBPreviewUrl}
          clienteBCroppedPreviewUrl={clienteBCroppedPreviewUrl}
          clienteBDimensions={clienteBDimensions}
          onOpenClienteCrop={handleOpenClienteCrop}
          onSelectClienteBFile={handleSelectClienteBFile}
          onClearClienteB={handleClearClienteB}
          chaveiroBulkItems={chaveiroBulkItems}
          selectedChaveiroBulkId={selectedChaveiroBulkId}
          onSelectChaveiroBulkItem={setSelectedChaveiroBulkId}
          onRemoveChaveiroBulkItem={handleRemoveChaveiroBulkItem}
          onClearChaveiroBulkItems={handleClearChaveiroBulkItems}
          onAddChaveiroSheet={handleAddChaveiroSheet}
          onClearChaveiroSlot={handleClearChaveiroSlot}
          onOpenChaveiroBulkCrop={handleOpenChaveiroBulkCrop}
          onReplaceChaveiroSlotFile={handleReplaceChaveiroSlotFile}
          onToggleChaveiroBulkSwap={handleToggleChaveiroBulkSwap}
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
          polaroidCroppedImg={activeCroppedCanvas}
          clientePhotoBImg={clienteBImg}
          clientePhotoBCroppedImg={clienteBCroppedCanvas}
          calendarImg={calendarImg}
          polaroidBulkItems={activeBulkItems}
          selectedBulkId={activeSelectedBulkId}
          onSelectBulkItem={
            mode === 'bola_natal' ? setSelectedBolaBulkId : setSelectedBulkId
          }
          onRemoveBulkItem={handleRemoveBulkItem}
          onOpenBulkItemCrop={handleOpenBulkItemCrop}
          chaveiroBulkItems={chaveiroBulkItems}
          selectedChaveiroBulkId={selectedChaveiroBulkId}
          onSelectChaveiroBulkItem={setSelectedChaveiroBulkId}
          onRemoveChaveiroBulkItem={handleRemoveChaveiroBulkItem}
          onOpenChaveiroBulkCrop={handleOpenChaveiroBulkCrop}
          onAddChaveiroSheet={handleAddChaveiroSheet}
          onOpenClienteCrop={handleOpenClienteCrop}
          bulkExportProgress={bulkExportProgress}
          onSelectPhotoFile={handleSelectPhotoFile}
          onSelectPhotoFiles={handleSelectPhotoFiles}
          onOpenPolaroidCrop={handleOpenSingleCrop}
          onExportJpeg={() => void handleExportJpeg()}
          lastExport={lastExport}
        />
      </div>

      <PolaroidCropModal
        isOpen={isCropModalOpen}
        aspectRatio={isClienteCrop ? { w: 3, h: 4 } : { w: 1, h: 1 }}
        title={
          cropTargetMode === 'cliente_a'
            ? config.clienteChaveiroMode
              ? 'Recorte 3:4 — Foto A (Chaveiro)'
              : 'Recorte 3:4 (Enviado pelo cliente)'
            : cropTargetMode === 'cliente_b'
              ? 'Recorte 3:4 — Foto B (Chaveiro)'
              : cropTargetMode === 'bola_natal'
                ? 'Recorte Quadrado 1:1 (Bola de Natal)'
                : 'Recorte Quadrado 1:1 (Polaroid)'
        }
        sourceImg={cropModalSourceImg}
        fileName={cropModalFileName}
        initialZoom={cropModalInitialZoom}
        initialOffset={cropModalInitialOffset}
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
