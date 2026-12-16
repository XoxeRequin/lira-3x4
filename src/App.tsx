import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Header } from './components/Header';
import { LastExportInfo, PreviewCanvas } from './components/PreviewCanvas';
import { SidebarControls } from './components/SidebarControls';
import {
  DEFAULT_CALENDAR_ASSET_URL,
  LayoutConfig,
  STORAGE_KEYS,
  SVG_DEFAULT_CONFIG,
} from './types/layout';
import {
  createDefaultCalendar2027Canvas,
  createSamplePortraitCanvas,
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

function readInitialConfig(): LayoutConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PRESET_CONFIG);
    if (raw) {
      return { ...SVG_DEFAULT_CONFIG, ...JSON.parse(raw) };
    }
  } catch {
    // Ignore malformed stored preset
  }
  return { ...SVG_DEFAULT_CONFIG };
}

export default function App() {
  const [config, setConfig] = useState<LayoutConfig>(readInitialConfig);

  // Customer 3x4 photo state
  const [photoImg, setPhotoImg] = useState<CanvasImageSource | null>(null);
  const [photoName, setPhotoName] = useState<string | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [photoDimensions, setPhotoDimensions] = useState<{ w: number; h: number } | null>(null);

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

  // Load embedded 2027.png default + check localStorage cached calendar on mount
  useEffect(() => {
    let cancelled = false;

    loadImageFromUrl(DEFAULT_CALENDAR_ASSET_URL)
      .then((defaultImg) => {
        if (cancelled) return;
        setDefaultCalendarImg(defaultImg);

        // Only apply default if no custom cached calendar is stored
        let savedCalUrl: string | null = null;
        try {
          savedCalUrl = localStorage.getItem(STORAGE_KEYS.CALENDAR_DATA_URL);
        } catch {
          savedCalUrl = null;
        }
        if (!savedCalUrl) {
          setCalendarImg(defaultImg);
          setIsCustomCalendar(false);
          setConfig((prev) => ({
            ...prev,
            calNaturalAspect: defaultImg.naturalWidth / defaultImg.naturalHeight,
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
            setConfig((prev) => ({
              ...prev,
              calNaturalAspect: img.naturalWidth / img.naturalHeight,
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
        setPhotoImg(img);
        setPhotoName(file.name);
        setPhotoPreviewUrl(dataUrl);
        setPhotoDimensions({ w: img.naturalWidth, h: img.naturalHeight });
        showToast(`Foto "${file.name}" aplicada às 6 posições + mini-foto.`);
      } catch {
        showToast('Não foi possível ler a imagem selecionada.');
      }
    },
    [showToast]
  );

  const handleLoadSamplePhoto = useCallback(() => {
    const sample = createSamplePortraitCanvas();
    setPhotoImg(sample);
    setPhotoName('retrato_teste_3x4.png');
    setPhotoPreviewUrl(sample.toDataURL('image/png'));
    setPhotoDimensions({ w: sample.width, h: sample.height });
    showToast('Foto de teste 3×4 carregada.');
  }, [showToast]);

  const handleClearPhoto = useCallback(() => {
    setPhotoImg(null);
    setPhotoName(null);
    setPhotoPreviewUrl(null);
    setPhotoDimensions(null);
  }, []);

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
        setConfig((prev) => ({
          ...prev,
          calNaturalAspect: aspect,
          calHCm: prev.calKeepAspect
            ? Number((prev.calWCm / aspect).toFixed(4))
            : prev.calHCm,
        }));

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
      setConfig((prev) => ({
        ...prev,
        calNaturalAspect: aspect,
        calWCm: SVG_DEFAULT_CONFIG.calWCm,
        calHCm: prev.calKeepAspect
          ? Number((SVG_DEFAULT_CONFIG.calWCm / aspect).toFixed(4))
          : SVG_DEFAULT_CONFIG.calHCm,
      }));
    } else {
      setCalendarImg(createDefaultCalendar2027Canvas());
      loadImageFromUrl(DEFAULT_CALENDAR_ASSET_URL)
        .then((img) => {
          setDefaultCalendarImg(img);
          setCalendarImg(img);
        })
        .catch(() => {});
      setConfig((prev) => ({
        ...prev,
        calNaturalAspect: SVG_DEFAULT_CONFIG.calNaturalAspect,
        calWCm: SVG_DEFAULT_CONFIG.calWCm,
        calHCm: SVG_DEFAULT_CONFIG.calHCm,
      }));
    }

    setCalendarDataUrl(null);
    setCalendarName(null);
    setIsCustomCalendar(false);
    showToast('Cache limpo. Calendário 2027.png padrão restaurado.');
  }, [defaultCalendarImg, showToast]);

  const handleSavePreset = useCallback(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.PRESET_CONFIG, JSON.stringify(config));
      showToast('Configuração atual salva como padrão.');
    } catch {
      showToast('Não foi possível salvar a configuração no navegador.');
    }
  }, [config, showToast]);

  const handleRestoreSvgDefaults = useCallback(() => {
    setConfig((prev) => ({
      ...SVG_DEFAULT_CONFIG,
      orientation: prev.orientation,
      calNaturalAspect: isCustomCalendar
        ? prev.calNaturalAspect
        : defaultCalendarImg
          ? defaultCalendarImg.naturalWidth / defaultCalendarImg.naturalHeight
          : SVG_DEFAULT_CONFIG.calNaturalAspect,
    }));
    showToast('Coordenadas originais do modelo 3x4.svg restauradas.');
  }, [defaultCalendarImg, isCustomCalendar, showToast]);

  const handleExportJpeg = useCallback(() => {
    const result = exportSheetAsJpeg({
      config,
      photoImg,
      calendarImg,
    });
    setLastExport(result);
    showToast(`Exportado: ${result.filename}`);
  }, [config, photoImg, calendarImg, showToast]);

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
    link.download = 'lira-3x4-calendario-offline.html';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    showToast('Arquivo HTML único offline baixado com logo e 2027.png embutidos.');
  }, [calendarDataUrl, calendarImg, calendarName, defaultCalendarImg, showToast]);

  // Global keyboard shortcuts: Ctrl+Enter and Ctrl+S
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === 'Enter' || e.key.toLowerCase() === 's')) {
        e.preventDefault();
        handleExportJpeg();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleExportJpeg]);

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-[#0B0D10] text-zinc-100">
      <Header
        orientation={config.orientation}
        onExportJpeg={handleExportJpeg}
        onDownloadOfflineHtml={handleDownloadOfflineHtml}
      />

      <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
        <SidebarControls
          config={config}
          onChangeConfig={setConfig}
          photoName={photoName}
          photoPreviewUrl={photoPreviewUrl}
          photoDimensions={photoDimensions}
          onSelectPhotoFile={handleSelectPhotoFile}
          onLoadSamplePhoto={handleLoadSamplePhoto}
          onClearPhoto={handleClearPhoto}
          calendarName={calendarName}
          isCustomCalendar={isCustomCalendar}
          onSelectCalendarFile={handleSelectCalendarFile}
          onClearCalendar={handleClearCalendar}
          onSavePreset={handleSavePreset}
          onRestoreSvgDefaults={handleRestoreSvgDefaults}
        />

        <PreviewCanvas
          config={config}
          onChangeConfig={setConfig}
          photoImg={photoImg}
          calendarImg={calendarImg}
          onSelectPhotoFile={handleSelectPhotoFile}
          onExportJpeg={handleExportJpeg}
          lastExport={lastExport}
        />
      </div>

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
