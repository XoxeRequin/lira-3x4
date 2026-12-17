export const PPCM = 300; // Strictly 300 pixels per centimeter
export const PPMM = 30;  // Strictly 30 pixels per millimeter

export const SHEET_PORTRAIT_W = 3000;
export const SHEET_PORTRAIT_H = 4500;

export const SHEET_POLAROID_W = 2700; // 9.00 cm @ 300 ppcm
export const SHEET_POLAROID_H = 3600; // 12.00 cm @ 300 ppcm

export const PHOTO_3X4_W = 900;  // 3.00 cm @ 300 ppcm
export const PHOTO_3X4_H = 1200; // 4.00 cm @ 300 ppcm

export const PHOTO_5X5_W = 1500; // 5.00 cm @ 300 ppcm
export const PHOTO_5X5_H = 1500; // 5.00 cm @ 300 ppcm

export const PHOTO_5X7_W = 1500; // 5.00 cm @ 300 ppcm
export const PHOTO_5X7_H = 2100; // 7.00 cm @ 300 ppcm

export const PHOTO_POLAROID_DEFAULT_CM = 7.8; // 2340 × 2340 px (margins 0.60 cm = 180 px)
export const PHOTO_POLAROID_W = Math.round(PHOTO_POLAROID_DEFAULT_CM * PPCM); // 2340 px
export const PHOTO_POLAROID_H = Math.round(PHOTO_POLAROID_DEFAULT_CM * PPCM); // 2340 px

export const SVG_VIEWBOX_W = 283.46;
export const SVG_VIEWBOX_H = 425.2;

export const POLAROID_SVG_VIEWBOX_W = 255.12; // 9.00 cm in pt
export const POLAROID_SVG_VIEWBOX_H = 340.16; // 12.00 cm in pt

export const DEFAULT_CALENDAR_ASSET_URL = `${import.meta.env.BASE_URL}assets/aistudio/2027_f53459db.png`;

export type EditorMode = '3x4_cal' | '5x5' | '5x7' | 'polaroid';

export type PolaroidFontFamily = string;

export interface PolaroidFontOption {
  id: string;
  label: string;
  hint: string;
}

export const POLAROID_FONTS: PolaroidFontOption[] = [
  { id: 'Caveat', label: 'Caveat', hint: 'Manuscrita clássica' },
  { id: 'Patrick Hand', label: 'Patrick Hand', hint: 'Caneta marcador' },
  { id: 'Indie Flower', label: 'Indie Flower', hint: 'Leve e descontraída' },
  { id: 'Shadows Into Light', label: 'Shadows Into Light', hint: 'Traço fino elegante' },
];

export const POLAROID_EXTRA_FONTS: PolaroidFontOption[] = [
  { id: 'Dancing Script', label: 'Dancing Script', hint: 'Cursiva elegante' },
  { id: 'Pacifico', label: 'Pacifico', hint: 'Pincel retrô' },
  { id: 'Kalam', label: 'Kalam', hint: 'Caneta esferográfica' },
  { id: 'Gloria Hallelujah', label: 'Gloria Hallelujah', hint: 'Manuscrita divertida' },
  { id: 'Homemade Apple', label: 'Homemade Apple', hint: 'Letra corrida natural' },
  { id: 'Architects Daughter', label: 'Architects Daughter', hint: 'Traço técnico à mão' },
  { id: 'Satisfy', label: 'Satisfy', hint: 'Caligrafia fluida' },
  { id: 'Gochi Hand', label: 'Gochi Hand', hint: 'Marcador suave' },
  { id: 'Reenie Beanie', label: 'Reenie Beanie', hint: 'Caneta fina solta' },
  { id: 'Covered By Your Grace', label: 'Covered By Your Grace', hint: 'Caderno espontâneo' },
  { id: 'Permanent Marker', label: 'Permanent Marker', hint: 'Marcador grosso' },
  { id: 'Bad Script', label: 'Bad Script', hint: 'Manuscrita delicada' },
];

export const POLAROID_ALL_PRELOADED_FONTS: PolaroidFontOption[] = [
  ...POLAROID_FONTS,
  ...POLAROID_EXTRA_FONTS,
];

export const EDITOR_MODES: {
  id: EditorMode;
  label: string;
  shortLabel: string;
  description: string;
}[] = [
  {
    id: '3x4_cal',
    label: '3×4 + Calendário',
    shortLabel: '3×4 + Calendário',
    description: '6 fotos 3×4 cm + calendário 2027 e mini-foto',
  },
  {
    id: '5x5',
    label: '5×5 (Folha 10×15)',
    shortLabel: '5×5 (10×15)',
    description: '4 fotos 5×5 cm (2×2) · sem calendário',
  },
  {
    id: '5x7',
    label: '5×7 (Folha 10×15)',
    shortLabel: '5×7 (10×15)',
    description: '4 fotos 5×7 cm (2×2) · sem calendário',
  },
  {
    id: 'polaroid',
    label: 'Polaroid (Folha 9×12)',
    shortLabel: 'Polaroid',
    description: 'Folha 9×12 cm · foto 1:1 centralizada e legenda',
  },
];

export const STORAGE_KEYS = {
  CALENDAR_DATA_URL: 'lira_lab_calendar_2027_v1',
  CALENDAR_NAME: 'lira_lab_calendar_name_v1',
  LEGACY_PRESET_3X4: 'lira_lab_preset_config_v1',
  presetForMode: (mode: EditorMode) => `lira_lab_preset_${mode}_v1`,
} as const;

export type Orientation = 'portrait' | 'landscape';
export type CutLinesMode = 'off' | 'preview' | 'both';
export type ZoomMode = 'fit' | '50' | '100';

export interface LayoutConfig {
  orientation: Orientation;
  sheetBgColor: string;
  guideOpacity: number; // 0 to 100 (preview only)

  // Photo grid adjustments
  gridOffsetXMm: number; // delta from SVG base X (in mm)
  gridOffsetYMm: number; // delta from SVG base Y (in mm)
  gridGapHMm: number;    // gap between columns in mm
  gridGapVMm: number;    // gap between rows in mm
  cutLinesMode: CutLinesMode;

  // Pocket calendar (2027) — used only in '3x4_cal'
  calXCm: number;
  calYCm: number;
  calWCm: number;
  calHCm: number;
  calKeepAspect: boolean;
  calNaturalAspect: number; // w / h

  // Mini 3x4 photo over calendar — used only in '3x4_cal'
  showMiniPhoto: boolean;
  miniXCm: number;
  miniYCm: number;
  miniWCm: number; // height is always miniWCm * (4/3)
  miniBorderMm: number;

  // Polaroid 9x12 settings — used only in 'polaroid'
  polaroidPhotoSizeCm: number;
  polaroidCaption: string;
  polaroidFont: PolaroidFontFamily;
  polaroidFontSizeMm: number;
  polaroidTextColor: string;
  polaroidCaptionOffsetYMm: number;
}

export interface PolaroidBulkItem {
  id: string;
  fileName: string;
  sourceImg: CanvasImageSource;
  sourceDimensions: { w: number; h: number };
  objectUrl: string;
  cropZoom: number;
  cropOffset: { x: number; y: number };
  caption: string;
  font: PolaroidFontFamily;
  fontSizeMm: number;
  textColor: string;
  captionOffsetYMm: number;
}

export interface PolaroidBulkExportProgress {
  current: number;
  total: number;
  phase: 'fonts' | 'rendering' | 'zipping';
}

export const SVG_DEFAULT_CONFIG: LayoutConfig = {
  orientation: 'portrait',
  sheetBgColor: '#FFFFFF',
  guideOpacity: 0,

  gridOffsetXMm: 0,
  gridOffsetYMm: 0,
  gridGapHMm: 10 / PPMM, // 0.3333... mm -> 10 px
  gridGapVMm: 8 / PPMM,  // 0.2666... mm -> 8 px
  cutLinesMode: 'preview',

  calXCm: 87 / PPCM,     // 0.29 cm -> 87 px
  calYCm: 2509 / PPCM,   // 8.3633 cm -> 2509 px
  calWCm: 2842 / PPCM,   // 9.4733 cm -> 2842 px
  calHCm: 1895 / PPCM,   // 6.3167 cm -> 1895 px
  calKeepAspect: true,
  calNaturalAspect: 2842 / 1895,

  showMiniPhoto: true,
  miniXCm: 2171 / PPCM,  // 7.2367 cm -> 2171 px
  miniYCm: 2833 / PPCM,  // 9.4433 cm -> 2833 px
  miniWCm: 676 / PPCM,   // 2.2533 cm -> 676 px (h = 901 px)
  miniBorderMm: 0,

  polaroidPhotoSizeCm: PHOTO_POLAROID_DEFAULT_CM,
  polaroidCaption: '',
  polaroidFont: 'Caveat',
  polaroidFontSizeMm: 5.5,
  polaroidTextColor: '#18181B',
  polaroidCaptionOffsetYMm: 0,
};

export const SVG_DEFAULT_5X5_CONFIG: LayoutConfig = {
  ...SVG_DEFAULT_CONFIG,
  gridOffsetXMm: 0,
  gridOffsetYMm: 0,
  gridGapHMm: 0,
  gridGapVMm: 0,
  showMiniPhoto: false,
};

export const SVG_DEFAULT_5X7_CONFIG: LayoutConfig = {
  ...SVG_DEFAULT_CONFIG,
  gridOffsetXMm: 0,
  gridOffsetYMm: 0,
  gridGapHMm: 0,
  gridGapVMm: 0,
  showMiniPhoto: false,
};

export const SVG_DEFAULT_POLAROID_CONFIG: LayoutConfig = {
  ...SVG_DEFAULT_CONFIG,
  gridOffsetXMm: 0,
  gridOffsetYMm: 0,
  gridGapHMm: 0,
  gridGapVMm: 0,
  showMiniPhoto: false,
  cutLinesMode: 'preview',
  polaroidPhotoSizeCm: PHOTO_POLAROID_DEFAULT_CM, // 7.80 cm = 2340 px
  polaroidCaption: '',
  polaroidFont: 'Caveat',
  polaroidFontSizeMm: 5.5,
  polaroidTextColor: '#18181B',
  polaroidCaptionOffsetYMm: 0,
};

export function getDefaultConfigForMode(mode: EditorMode): LayoutConfig {
  if (mode === '5x5') return { ...SVG_DEFAULT_5X5_CONFIG };
  if (mode === '5x7') return { ...SVG_DEFAULT_5X7_CONFIG };
  if (mode === 'polaroid') return { ...SVG_DEFAULT_POLAROID_CONFIG };
  return { ...SVG_DEFAULT_CONFIG };
}

export interface SheetDimensions {
  portraitW: number;
  portraitH: number;
  w: number;
  h: number;
  cmLabel: string;
  portraitCmLabel: string;
  landscapeCmLabel: string;
  svgViewBoxW: number;
  svgViewBoxH: number;
}

export function getSheetDimensions(
  mode: EditorMode,
  orientation: Orientation
): SheetDimensions {
  const isPolaroid = mode === 'polaroid';
  const portraitW = isPolaroid ? SHEET_POLAROID_W : SHEET_PORTRAIT_W;
  const portraitH = isPolaroid ? SHEET_POLAROID_H : SHEET_PORTRAIT_H;
  const isLandscape = orientation === 'landscape';
  const portraitCmLabel = isPolaroid ? '9×12' : '10×15';
  const landscapeCmLabel = isPolaroid ? '12×9' : '15×10';
  return {
    portraitW,
    portraitH,
    w: isLandscape ? portraitH : portraitW,
    h: isLandscape ? portraitW : portraitH,
    cmLabel: isLandscape
      ? isPolaroid
        ? '12 × 9 cm'
        : '15 × 10 cm'
      : isPolaroid
        ? '9 × 12 cm'
        : '10 × 15 cm',
    portraitCmLabel,
    landscapeCmLabel,
    svgViewBoxW: isPolaroid ? POLAROID_SVG_VIEWBOX_W : SVG_VIEWBOX_W,
    svgViewBoxH: isPolaroid ? POLAROID_SVG_VIEWBOX_H : SVG_VIEWBOX_H,
  };
}

export interface ModeGridSpec {
  cols: number;
  rows: number;
  baseX: number;
  baseY: number;
  photoW: number;
  photoH: number;
  labelShort: string;
}

export function getModeGridSpec(mode: EditorMode): ModeGridSpec {
  if (mode === '5x5') {
    return {
      cols: 2,
      rows: 2,
      baseX: 0,
      baseY: 91, // 8.57 * (4500 / 425.2) = 90.70 -> 91 px
      photoW: PHOTO_5X5_W,
      photoH: PHOTO_5X5_H,
      labelShort: '5×5',
    };
  }
  if (mode === '5x7') {
    return {
      cols: 2,
      rows: 2,
      baseX: 0,
      baseY: 91, // 8.57 * (4500 / 425.2) = 90.70 -> 91 px
      photoW: PHOTO_5X7_W,
      photoH: PHOTO_5X7_H,
      labelShort: '5×7',
    };
  }
  if (mode === 'polaroid') {
    return {
      cols: 1,
      rows: 1,
      baseX: 180,
      baseY: 630,
      photoW: PHOTO_POLAROID_W,
      photoH: PHOTO_POLAROID_H,
      labelShort: 'Polaroid',
    };
  }
  return {
    cols: 3,
    rows: 2,
    baseX: 87,
    baseY: 91,
    photoW: PHOTO_3X4_W,
    photoH: PHOTO_3X4_H,
    labelShort: '3×4',
  };
}
