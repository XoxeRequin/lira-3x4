export const PPCM = 300; // Strictly 300 pixels per centimeter
export const PPMM = 30;  // Strictly 30 pixels per millimeter

export const SHEET_PORTRAIT_W = 3000;
export const SHEET_PORTRAIT_H = 4500;

export const PHOTO_3X4_W = 900;  // 3.00 cm @ 300 ppcm
export const PHOTO_3X4_H = 1200; // 4.00 cm @ 300 ppcm

export const SVG_VIEWBOX_W = 283.46;
export const SVG_VIEWBOX_H = 425.2;

export const DEFAULT_CALENDAR_ASSET_URL = `${import.meta.env.BASE_URL}assets/aistudio/2027_24946e14.png`;

export const STORAGE_KEYS = {
  CALENDAR_DATA_URL: 'lira_lab_calendar_2027_v1',
  CALENDAR_NAME: 'lira_lab_calendar_name_v1',
  PRESET_CONFIG: 'lira_lab_preset_config_v1',
} as const;

export type Orientation = 'portrait' | 'landscape';
export type CutLinesMode = 'off' | 'preview' | 'both';
export type ZoomMode = 'fit' | '50' | '100';

export interface LayoutConfig {
  orientation: Orientation;
  sheetBgColor: string;
  guideOpacity: number; // 0 to 100 (preview only)

  // 6-photo grid adjustments
  gridOffsetXMm: number; // delta from 87 px (in mm)
  gridOffsetYMm: number; // delta from 91 px (in mm)
  gridGapHMm: number;    // gap between columns in mm (SVG default = 10/30 mm)
  gridGapVMm: number;    // gap between rows in mm (SVG default = 8/30 mm)
  cutLinesMode: CutLinesMode;

  // Pocket calendar (2027)
  calXCm: number;
  calYCm: number;
  calWCm: number;
  calHCm: number;
  calKeepAspect: boolean;
  calNaturalAspect: number; // w / h

  // Mini 3x4 photo over calendar
  showMiniPhoto: boolean;
  miniXCm: number;
  miniYCm: number;
  miniWCm: number; // height is always miniWCm * (4/3)
  miniBorderMm: number;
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
};

export const MODELO_3X4_SVG_XML = `<?xml version="1.0" encoding="UTF-8"?>
<svg id="Camada_1" xmlns="http://www.w3.org/2000/svg" version="1.1" viewBox="0 0 283.46 425.2">
  <defs>
    <style>
      .st0 { fill: #fff; }
    </style>
  </defs>
  <rect x="8.25" y="8.57" width="85.04" height="113.39"/>
  <rect x="94.23" y="8.57" width="85.04" height="113.39"/>
  <rect x="180.21" y="8.57" width="85.04" height="113.39"/>
  <rect x="8.25" y="122.74" width="85.04" height="113.39"/>
  <rect x="94.23" y="122.74" width="85.04" height="113.39"/>
  <rect x="180.21" y="122.74" width="85.04" height="113.39"/>
  <rect x="53" y="192.3" width="179.03" height="268.54" transform="translate(-184.05 469.09) rotate(-90)"/>
  <rect class="st0" x="205.14" y="267.66" width="63.83" height="85.11"/>
</svg>`;
