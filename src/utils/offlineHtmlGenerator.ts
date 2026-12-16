import { FAVICON_DATA_URI, LIRA_LOGO_DATA_URI } from '../assets/embeddedAssets';

/**
 * Generates a 100% self-contained single-file HTML application
 * (embedded CSS, embedded hardcoded Lira logo Base64, embedded 2027.png Base64,
 * and vanilla JS with zero external dependencies) for offline photo lab use.
 */
export function buildStandaloneOfflineHtml(options: {
  defaultCalendarDataUrl?: string | null;
  customCalendarDataUrl?: string | null;
  customCalendarName?: string | null;
}): string {
  const safeDefaultCal = JSON.stringify(options.defaultCalendarDataUrl || '');
  const safeCustomCal = JSON.stringify(options.customCalendarDataUrl || '');
  const safeCustomCalName = JSON.stringify(options.customCalendarName || '');
  const safeLogo = JSON.stringify(LIRA_LOGO_DATA_URI);

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<link rel="icon" type="image/png" href="${FAVICON_DATA_URI}" />
<link rel="apple-touch-icon" href="${FAVICON_DATA_URI}" />
<title>Lira Lab 3x4 — Montagem com Calendário (300 ppcm)</title>
<style>
  :root {
    --bg: #0B0D10;
    --panel: #13161C;
    --well: #0E1116;
    --border: #232832;
    --text: #F4F4F5;
    --muted: #9CA3AF;
    --accent: #F59E0B;
    --accent-hover: #FBBF24;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { height: 100%; background: var(--bg); color: var(--text); font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
  .app { display: flex; flex-direction: column; height: 100vh; overflow: hidden; }
  header {
    height: 64px; flex-shrink: 0; background: #101318; border-bottom: 1px solid var(--border);
    padding: 0 20px; display: flex; align-items: center; justify-content: space-between; gap: 16px;
  }
  .logo-box {
    height: 44px; padding: 4px 10px;
    background: rgba(22, 27, 35, 0.85);
    border: 1px solid rgba(255, 255, 255, 0.08);
    border-radius: 8px;
    display: inline-flex; align-items: center;
    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.45);
  }
  .logo-box img {
    height: 32px; width: auto; max-width: 220px; object-fit: contain;
    filter: drop-shadow(0 1px 3px rgba(0, 0, 0, 0.7));
  }
  .meta-line { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; color: var(--muted); white-space: nowrap; }
  .meta-line strong { color: var(--accent); }
  .btn-primary {
    background: var(--accent); color: #09090B; border: none; border-radius: 8px; padding: 9px 16px;
    font-size: 13px; font-weight: 700; cursor: pointer; white-space: nowrap;
  }
  .btn-primary:hover { background: var(--accent-hover); }
  .btn-sec {
    background: #1A1E26; color: var(--text); border: 1px solid #2D3442; border-radius: 6px;
    padding: 6px 10px; font-size: 12px; font-weight: 500; cursor: pointer; white-space: nowrap;
  }
  .btn-sec:hover { background: #232934; }
  .workspace { display: flex; flex: 1; min-height: 0; }
  aside {
    width: 380px; flex-shrink: 0; background: var(--panel); border-right: 1px solid var(--border);
    overflow-y: auto;
  }
  details { border-bottom: 1px solid var(--border); }
  summary {
    padding: 13px 16px; font-size: 13px; font-weight: 600; cursor: pointer; list-style: none;
    display: flex; align-items: center; justify-content: space-between;
  }
  summary:hover { background: #171B22; }
  .sec-body { padding: 4px 16px 16px; display: flex; flex-direction: column; gap: 12px; }
  .dropzone {
    border: 1px dashed #323948; background: var(--well); border-radius: 8px; padding: 12px;
    cursor: pointer; text-align: center; font-size: 12px; color: var(--muted);
  }
  .dropzone.over { border-color: var(--accent); background: rgba(245,158,11,0.08); }
  .cal-box {
    border: 1px solid #262C37; background: var(--well); border-radius: 8px; padding: 10px;
    display: flex; align-items: center; justify-content: space-between; gap: 8px;
  }
  .row { display: flex; flex-direction: column; gap: 5px; }
  .row-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; font-size: 12px; color: #D4D4D8; }
  .num-wrap { display: inline-flex; align-items: center; background: var(--bg); border: 1px solid #282E3A; border-radius: 4px; padding: 2px 6px; }
  .num-wrap input { width: 54px; background: transparent; border: none; color: var(--text); text-align: right; font-family: ui-monospace, monospace; font-size: 12px; outline: none; }
  .num-wrap span { font-size: 11px; color: var(--muted); margin-left: 4px; font-family: ui-monospace, monospace; }
  input[type="range"] { width: 100%; accent-color: var(--accent); cursor: pointer; }
  .seg { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; background: var(--bg); padding: 3px; border-radius: 7px; border: 1px solid var(--border); }
  .seg.two { grid-template-columns: repeat(2, 1fr); }
  .seg button { background: transparent; border: none; color: var(--muted); font-size: 11px; padding: 6px 4px; border-radius: 5px; cursor: pointer; font-weight: 500; }
  .seg button.active { background: var(--accent); color: #09090B; font-weight: 700; }
  main { flex: 1; display: flex; flex-direction: column; min-width: 0; background: #080A0D; }
  .toolbar {
    height: 46px; flex-shrink: 0; background: #0D1015; border-bottom: 1px solid #1E232C;
    padding: 0 16px; display: flex; align-items: center; justify-content: space-between; gap: 12px;
  }
  .stage {
    flex: 1; overflow: auto; padding: 20px; display: flex; align-items: center; justify-content: center;
    background-image: radial-gradient(circle at 1px 1px, rgba(255,255,255,0.045) 1px, transparent 0);
    background-size: 20px 20px;
  }
  .sheet-frame { position: relative; box-shadow: 0 24px 70px rgba(0,0,0,0.75); border: 1px solid rgba(255,255,255,0.1); }
  .sheet-frame canvas { display: block; width: 100%; height: 100%; touch-action: none; }
  .svg-guide { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
  footer {
    border-top: 1px solid #1E232C; background: #0D1015; padding: 9px 16px;
    font-family: ui-monospace, monospace; font-size: 12px; color: var(--muted);
    display: flex; justify-content: space-between; flex-wrap: wrap; gap: 8px;
  }
  .toast {
    position: fixed; bottom: 52px; right: 20px; background: #181C24; border: 1px solid #303746;
    color: var(--text); padding: 10px 14px; border-radius: 8px; font-size: 12px; display: none; z-index: 50;
  }
  @media (max-width: 960px) {
    .workspace { flex-direction: column; overflow-y: auto; }
    aside { width: 100%; border-right: none; border-bottom: 1px solid var(--border); max-height: 50vh; }
    .meta-line { display: none; }
  }
</style>
</head>
<body>
<div class="app">
  <header>
    <div class="logo-box">
      <img id="headerLogo" alt="Lira Fotografias">
    </div>
    <div class="meta-line" id="headerMeta">Folha 10 × 15 cm · <strong>300 ppcm</strong> · 3000 × 4500 px</div>
    <button class="btn-primary" id="btnExport">Exportar JPEG 300 ppcm (Qualidade Máxima)</button>
  </header>

  <div class="workspace">
    <aside>
      <details open>
        <summary>1. Arquivos & Guia</summary>
        <div class="sec-body">
          <div class="dropzone" id="photoDrop">
            <strong id="photoLabel">Arraste ou clique para enviar Foto 3×4</strong>
            <div style="margin-top:4px;font-size:11px;">Preenche as 6 fotos + mini-foto (JPG/PNG/WebP)</div>
          </div>
          <div style="display:flex;gap:8px;">
            <button class="btn-sec" id="btnSamplePhoto" style="flex:1">Foto Teste</button>
            <button class="btn-sec" id="btnClearPhoto" style="flex:1">Limpar Foto</button>
          </div>
          <div class="cal-box">
            <div style="min-width:0;">
              <div style="font-size:12px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" id="calTitle">2027.png (Padrão Embutido)</div>
              <div style="font-size:11px;color:#9CA3AF;" id="calStatus">Padrão 2027.png ativo</div>
            </div>
            <div style="display:flex;gap:6px;flex-shrink:0;">
              <button class="btn-sec" id="btnCalUpload">Trocar</button>
              <button class="btn-sec" id="btnCalClear" style="display:none;">Limpar</button>
            </div>
          </div>
          <div class="row">
            <div class="row-head"><span>Opacidade guia modelo 3x4.svg</span><div class="num-wrap"><input type="number" id="inGuide" min="0" max="100" step="5"><span>%</span></div></div>
            <input type="range" id="rgGuide" min="0" max="100" step="5">
          </div>
        </div>
      </details>

      <details open>
        <summary>2. Grade das 6 Fotos 3×4</summary>
        <div class="sec-body">
          <div class="row">
            <div class="row-head"><span>Espaçamento horizontal</span><div class="num-wrap"><input type="number" id="inGapH" min="0" max="6" step="0.1"><span>mm</span></div></div>
            <input type="range" id="rgGapH" min="0" max="6" step="0.1">
          </div>
          <div class="row">
            <div class="row-head"><span>Espaçamento vertical</span><div class="num-wrap"><input type="number" id="inGapV" min="0" max="6" step="0.1"><span>mm</span></div></div>
            <input type="range" id="rgGapV" min="0" max="6" step="0.1">
          </div>
          <div class="row">
            <div class="row-head"><span>Deslocamento X</span><div class="num-wrap"><input type="number" id="inOffX" min="-8" max="8" step="0.1"><span>mm</span></div></div>
            <input type="range" id="rgOffX" min="-8" max="8" step="0.1">
          </div>
          <div class="row">
            <div class="row-head"><span>Deslocamento Y</span><div class="num-wrap"><input type="number" id="inOffY" min="-8" max="8" step="0.1"><span>mm</span></div></div>
            <input type="range" id="rgOffY" min="-8" max="8" step="0.1">
          </div>
          <div class="row">
            <div class="row-head"><span>Linhas de corte finas</span></div>
            <div class="seg" id="cutSeg">
              <button data-cut="off">Desligadas</button>
              <button data-cut="preview" class="active">Só Preview</button>
              <button data-cut="both">Com Exportação</button>
            </div>
          </div>
        </div>
      </details>

      <details>
        <summary>3. Calendário de Bolso</summary>
        <div class="sec-body">
          <label style="display:flex;justify-content:space-between;font-size:12px;">
            <span>Manter proporção da arte</span>
            <input type="checkbox" id="chkCalAspect" checked>
          </label>
          <div class="row">
            <div class="row-head"><span>Largura</span><div class="num-wrap"><input type="number" id="inCalW" min="5" max="10" step="0.02"><span>cm</span></div></div>
            <input type="range" id="rgCalW" min="5" max="10" step="0.02">
          </div>
          <div class="row">
            <div class="row-head"><span>Altura</span><div class="num-wrap"><input type="number" id="inCalH" min="3" max="8" step="0.02"><span>cm</span></div></div>
            <input type="range" id="rgCalH" min="3" max="8" step="0.02">
          </div>
          <div class="row">
            <div class="row-head"><span>Posição X</span><div class="num-wrap"><input type="number" id="inCalX" min="0" max="3" step="0.01"><span>cm</span></div></div>
            <input type="range" id="rgCalX" min="0" max="3" step="0.01">
          </div>
          <div class="row">
            <div class="row-head"><span>Posição Y</span><div class="num-wrap"><input type="number" id="inCalY" min="6" max="11" step="0.01"><span>cm</span></div></div>
            <input type="range" id="rgCalY" min="6" max="11" step="0.01">
          </div>
        </div>
      </details>

      <details open>
        <summary>4. Mini-Foto (Canto Direito)</summary>
        <div class="sec-body">
          <label style="display:flex;justify-content:space-between;font-size:12px;">
            <span>Exibir mini-foto sobre calendário</span>
            <input type="checkbox" id="chkMini" checked>
          </label>
          <div class="row">
            <div class="row-head"><span>Largura (3:4)</span><div class="num-wrap"><input type="number" id="inMiniW" min="1" max="4" step="0.01"><span>cm</span></div></div>
            <input type="range" id="rgMiniW" min="1" max="4" step="0.01">
          </div>
          <div class="row">
            <div class="row-head"><span>Posição X (arraste no preview)</span><div class="num-wrap"><input type="number" id="inMiniX" min="0" max="9.5" step="0.01"><span>cm</span></div></div>
            <input type="range" id="rgMiniX" min="0" max="9.5" step="0.01">
          </div>
          <div class="row">
            <div class="row-head"><span>Posição Y</span><div class="num-wrap"><input type="number" id="inMiniY" min="6" max="14" step="0.01"><span>cm</span></div></div>
            <input type="range" id="rgMiniY" min="6" max="14" step="0.01">
          </div>
          <div class="row">
            <div class="row-head"><span>Borda branca fina</span><div class="num-wrap"><input type="number" id="inMiniBorder" min="0" max="3" step="0.1"><span>mm</span></div></div>
            <input type="range" id="rgMiniBorder" min="0" max="3" step="0.1">
          </div>
        </div>
      </details>

      <details open>
        <summary>5. Folha & Presets</summary>
        <div class="sec-body">
          <div class="seg two" id="oriSeg">
            <button data-ori="portrait" class="active">Retrato 10×15</button>
            <button data-ori="landscape">Paisagem 15×10</button>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;font-size:12px;">
            <span>Fundo da folha</span>
            <input type="color" id="inBgColor" value="#FFFFFF">
          </div>
          <button class="btn-sec" id="btnSavePreset">Salvar Configuração Atual como Padrão</button>
          <button class="btn-sec" id="btnResetSvg">Restaurar Coordenadas do SVG</button>
        </div>
      </details>
    </aside>

    <main>
      <div class="toolbar">
        <div style="display:flex;gap:8px;align-items:center;">
          <button class="btn-sec" id="btnQuickGuide">Guia SVG</button>
          <span style="font-size:12px;color:#9CA3AF;">Arraste a mini-foto diretamente sobre o preview</span>
        </div>
        <span style="font-size:11px;color:#71717A;font-family:ui-monospace,monospace;">Ctrl+Enter / Ctrl+S</span>
      </div>
      <div class="stage" id="stageDrop">
        <div class="sheet-frame" id="sheetFrame">
          <canvas id="previewCanvas" width="3000" height="4500"></canvas>
          <svg id="svgGuide" class="svg-guide" viewBox="0 0 283.46 425.2" style="opacity:0">
            <g id="svgGuideGroup">
              <rect x="8.25" y="8.57" width="85.04" height="113.39" fill="rgba(6,182,212,0.14)" stroke="#06B6D4" stroke-width="0.7"/>
              <rect x="94.23" y="8.57" width="85.04" height="113.39" fill="rgba(6,182,212,0.14)" stroke="#06B6D4" stroke-width="0.7"/>
              <rect x="180.21" y="8.57" width="85.04" height="113.39" fill="rgba(6,182,212,0.14)" stroke="#06B6D4" stroke-width="0.7"/>
              <rect x="8.25" y="122.74" width="85.04" height="113.39" fill="rgba(6,182,212,0.14)" stroke="#06B6D4" stroke-width="0.7"/>
              <rect x="94.23" y="122.74" width="85.04" height="113.39" fill="rgba(6,182,212,0.14)" stroke="#06B6D4" stroke-width="0.7"/>
              <rect x="180.21" y="122.74" width="85.04" height="113.39" fill="rgba(6,182,212,0.14)" stroke="#06B6D4" stroke-width="0.7"/>
              <rect x="53" y="192.3" width="179.03" height="268.54" transform="translate(-184.05 469.09) rotate(-90)" fill="rgba(245,158,11,0.10)" stroke="#F59E0B" stroke-width="0.7"/>
              <rect x="205.14" y="267.66" width="63.83" height="85.11" fill="rgba(244,63,94,0.18)" stroke="#F43F5E" stroke-width="0.8"/>
            </g>
          </svg>
        </div>
      </div>
      <footer>
        <span id="footerSpecs">3000 × 4500 px (10 × 15 cm @ 300 ppcm)</span>
        <span id="footerExport">Pronto para exportação em qualidade máxima (JPEG 1.0)</span>
      </footer>
    </main>
  </div>
</div>
<div class="toast" id="toast"></div>
<input type="file" id="filePhoto" accept="image/jpeg,image/png,image/webp" hidden>
<input type="file" id="fileCal" accept="image/jpeg,image/png,image/webp" hidden>

<script>
(function() {
  const PPCM = 300, PPMM = 30, W = 3000, H = 4500;
  const KEYS = {
    CAL: 'lira_lab_calendar_2027_v1',
    CAL_NAME: 'lira_lab_calendar_name_v1',
    PRESET: 'lira_lab_preset_config_v1'
  };
  const DEFAULTS = {
    orientation: 'portrait', sheetBgColor: '#FFFFFF', guideOpacity: 0,
    gridOffsetXMm: 0, gridOffsetYMm: 0, gridGapHMm: 10 / 30, gridGapVMm: 8 / 30,
    cutLinesMode: 'preview', calXCm: 87 / 300, calYCm: 2509 / 300,
    calWCm: 2842 / 300, calHCm: 1895 / 300, calKeepAspect: true, calNaturalAspect: 2842 / 1895,
    showMiniPhoto: true, miniXCm: 2171 / 300, miniYCm: 2833 / 300, miniWCm: 676 / 300, miniBorderMm: 0
  };
  let cfg = Object.assign({}, DEFAULTS);
  try {
    const saved = localStorage.getItem(KEYS.PRESET);
    if (saved) cfg = Object.assign({}, DEFAULTS, JSON.parse(saved));
  } catch (e) {}

  const HARDCODED_LOGO_URI = ${safeLogo};
  const DEFAULT_CAL_URI = ${safeDefaultCal};
  const INITIAL_CUSTOM_CAL_URI = ${safeCustomCal};
  const INITIAL_CUSTOM_CAL_NAME = ${safeCustomCalName};

  let photoImg = null;
  let calendarImg = makeFallbackCal();
  let isCustomCal = false;
  let customCalName = '';
  let dragging = false, dragOffX = 0, dragOffY = 0;

  const $ = (id) => document.getElementById(id);
  const canvas = $('previewCanvas');
  $('headerLogo').src = HARDCODED_LOGO_URI;

  function toast(msg) {
    const t = $('toast');
    t.textContent = msg;
    t.style.display = 'block';
    clearTimeout(t._tm);
    t._tm = setTimeout(() => { t.style.display = 'none'; }, 2600);
  }

  function makeFallbackCal() {
    const c = document.createElement('canvas');
    c.width = 2842; c.height = 1895;
    const x = c.getContext('2d');
    x.fillStyle = '#00634A'; x.fillRect(0, 0, c.width, c.height);
    x.fillStyle = '#FFFFFF'; x.font = 'bold 72px sans-serif'; x.textAlign = 'center';
    x.fillText('2027', c.width / 2, c.height / 2);
    return c;
  }

  function loadImgFromDataUrl(dataUrl, cb) {
    const img = new Image();
    img.onload = () => cb(img);
    img.src = dataUrl;
  }

  function geom() {
    const sx = 87 + Math.round(cfg.gridOffsetXMm * PPMM);
    const sy = 91 + Math.round(cfg.gridOffsetYMm * PPMM);
    const gx = Math.round(cfg.gridGapHMm * PPMM);
    const gy = Math.round(cfg.gridGapVMm * PPMM);
    const photos = [];
    for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) photos.push({ x: sx + c * (900 + gx), y: sy + r * (1200 + gy), w: 900, h: 1200 });
    const mw = Math.max(30, Math.round(cfg.miniWCm * PPCM));
    return {
      photos,
      cal: { x: Math.round(cfg.calXCm * PPCM), y: Math.round(cfg.calYCm * PPCM), w: Math.round(cfg.calWCm * PPCM), h: Math.round(cfg.calHCm * PPCM) },
      mini: { x: Math.round(cfg.miniXCm * PPCM), y: Math.round(cfg.miniYCm * PPCM), w: mw, h: Math.round(mw * 4 / 3) },
      border: Math.max(0, Math.round(cfg.miniBorderMm * PPMM))
    };
  }

  function drawCover(ctx, img, dx, dy, dw, dh) {
    const sw0 = img.naturalWidth || img.width, sh0 = img.naturalHeight || img.height;
    if (!sw0 || !sh0) return;
    const sr = sw0 / sh0, dr = dw / dh;
    let sx = 0, sy = 0, sw = sw0, sh = sh0;
    if (Math.abs(sr - dr) > 0.002) {
      if (sr > dr) { sw = sh0 * dr; sx = (sw0 - sw) / 2; }
      else { sh = sw0 / dr; sy = (sh0 - sh) / 2; }
    }
    ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
  }

  function renderSheet(target, isExport) {
    const land = cfg.orientation === 'landscape';
    const tw = land ? H : W, th = land ? W : H;
    if (target.width !== tw) target.width = tw;
    if (target.height !== th) target.height = th;
    const ctx = target.getContext('2d');
    ctx.save();
    ctx.fillStyle = cfg.sheetBgColor || '#FFFFFF';
    ctx.fillRect(0, 0, tw, th);
    if (land) { ctx.translate(0, th); ctx.rotate(-Math.PI / 2); }
    const g = geom();
    g.photos.forEach((r, i) => {
      if (photoImg) drawCover(ctx, photoImg, r.x, r.y, r.w, r.h);
      else if (!isExport) {
        ctx.fillStyle = '#F3F4F6'; ctx.fillRect(r.x, r.y, r.w, r.h);
        ctx.strokeStyle = '#CBD5E1'; ctx.lineWidth = 4; ctx.setLineDash([16, 12]);
        ctx.strokeRect(r.x + 2, r.y + 2, r.w - 4, r.h - 4); ctx.setLineDash([]);
        ctx.fillStyle = '#64748B'; ctx.font = 'bold 48px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('Foto 3×4 #' + (i + 1), r.x + r.w / 2, r.y + r.h / 2);
      }
    });
    if (cfg.cutLinesMode === 'both' || (!isExport && cfg.cutLinesMode === 'preview')) {
      ctx.strokeStyle = isExport ? 'rgba(120,120,120,0.45)' : 'rgba(15,23,42,0.45)';
      ctx.lineWidth = isExport ? 2 : 3;
      g.photos.forEach(r => ctx.strokeRect(r.x, r.y, r.w, r.h));
    }
    if (calendarImg) ctx.drawImage(calendarImg, g.cal.x, g.cal.y, g.cal.w, g.cal.h);
    if (cfg.showMiniPhoto) {
      if (g.border > 0 && (photoImg || !isExport)) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(g.mini.x - g.border, g.mini.y - g.border, g.mini.w + g.border * 2, g.mini.h + g.border * 2);
      }
      if (photoImg) drawCover(ctx, photoImg, g.mini.x, g.mini.y, g.mini.w, g.mini.h);
      else if (!isExport) {
        ctx.fillStyle = 'rgba(241,245,249,0.9)'; ctx.fillRect(g.mini.x, g.mini.y, g.mini.w, g.mini.h);
        ctx.strokeStyle = '#64748B'; ctx.lineWidth = 4; ctx.strokeRect(g.mini.x, g.mini.y, g.mini.w, g.mini.h);
      }
    }
    ctx.restore();
  }

  function syncUi() {
    const land = cfg.orientation === 'landscape';
    const frame = $('sheetFrame');
    if (land) {
      frame.style.width = 'min(100%, 820px)'; frame.style.height = 'auto'; frame.style.aspectRatio = '3 / 2';
      $('svgGuide').setAttribute('viewBox', '0 0 425.2 283.46');
      $('svgGuideGroup').setAttribute('transform', 'translate(0, 283.46) rotate(-90)');
      $('headerMeta').innerHTML = 'Folha 15 × 10 cm · <strong>300 ppcm</strong> · 4500 × 3000 px';
      $('footerSpecs').textContent = '4500 × 3000 px (15 × 10 cm @ 300 ppcm)';
    } else {
      frame.style.height = 'min(calc(100vh - 180px), 740px)'; frame.style.width = 'auto'; frame.style.aspectRatio = '2 / 3';
      $('svgGuide').setAttribute('viewBox', '0 0 283.46 425.2');
      $('svgGuideGroup').removeAttribute('transform');
      $('headerMeta').innerHTML = 'Folha 10 × 15 cm · <strong>300 ppcm</strong> · 3000 × 4500 px';
      $('footerSpecs').textContent = '3000 × 4500 px (10 × 15 cm @ 300 ppcm)';
    }
    $('svgGuide').style.opacity = String(cfg.guideOpacity / 100);
    const map = [
      ['Guide','guideOpacity',0],['GapH','gridGapHMm',2],['GapV','gridGapVMm',2],
      ['OffX','gridOffsetXMm',2],['OffY','gridOffsetYMm',2],['CalW','calWCm',2],['CalH','calHCm',2],
      ['CalX','calXCm',2],['CalY','calYCm',2],['MiniW','miniWCm',2],['MiniX','miniXCm',2],
      ['MiniY','miniYCm',2],['MiniBorder','miniBorderMm',1]
    ];
    map.forEach(([id, key, dec]) => {
      $('in' + id).value = Number(cfg[key]).toFixed(dec);
      $('rg' + id).value = cfg[key];
    });
    $('chkCalAspect').checked = cfg.calKeepAspect;
    $('chkMini').checked = cfg.showMiniPhoto;
    $('inBgColor').value = cfg.sheetBgColor;
    $('calTitle').textContent = isCustomCal ? (customCalName || 'Calendário personalizado') : '2027.png (Padrão Embutido)';
    $('calStatus').textContent = isCustomCal ? 'Cache localStorage ativo' : 'Padrão 2027.png ativo';
    $('btnCalClear').style.display = isCustomCal ? 'inline-block' : 'none';
    document.querySelectorAll('#cutSeg button').forEach(b => b.classList.toggle('active', b.dataset.cut === cfg.cutLinesMode));
    document.querySelectorAll('#oriSeg button').forEach(b => b.classList.toggle('active', b.dataset.ori === cfg.orientation));
    renderSheet(canvas, false);
  }

  function bindPair(id, key, onCustom) {
    const handler = (val) => {
      const n = parseFloat(val);
      if (isNaN(n)) return;
      if (onCustom) onCustom(n); else cfg[key] = n;
      syncUi();
    };
    $('in' + id).addEventListener('input', e => handler(e.target.value));
    $('rg' + id).addEventListener('input', e => handler(e.target.value));
  }

  bindPair('Guide', 'guideOpacity');
  bindPair('GapH', 'gridGapHMm');
  bindPair('GapV', 'gridGapVMm');
  bindPair('OffX', 'gridOffsetXMm');
  bindPair('OffY', 'gridOffsetYMm');
  bindPair('CalW', 'calWCm', n => { cfg.calWCm = n; if (cfg.calKeepAspect) cfg.calHCm = n / cfg.calNaturalAspect; });
  bindPair('CalH', 'calHCm', n => { cfg.calHCm = n; if (cfg.calKeepAspect) cfg.calWCm = n * cfg.calNaturalAspect; });
  bindPair('CalX', 'calXCm');
  bindPair('CalY', 'calYCm');
  bindPair('MiniW', 'miniWCm');
  bindPair('MiniX', 'miniXCm');
  bindPair('MiniY', 'miniYCm');
  bindPair('MiniBorder', 'miniBorderMm');

  $('chkCalAspect').onchange = e => { cfg.calKeepAspect = e.target.checked; syncUi(); };
  $('chkMini').onchange = e => { cfg.showMiniPhoto = e.target.checked; syncUi(); };
  $('inBgColor').oninput = e => { cfg.sheetBgColor = e.target.value.toUpperCase(); syncUi(); };
  document.querySelectorAll('#cutSeg button').forEach(b => b.onclick = () => { cfg.cutLinesMode = b.dataset.cut; syncUi(); });
  document.querySelectorAll('#oriSeg button').forEach(b => b.onclick = () => { cfg.orientation = b.dataset.ori; syncUi(); });
  $('btnQuickGuide').onclick = () => { cfg.guideOpacity = cfg.guideOpacity > 0 ? 0 : 45; syncUi(); };

  function handlePhotoFile(f) {
    const r = new FileReader();
    r.onload = () => loadImgFromDataUrl(r.result, img => { photoImg = img; $('photoLabel').textContent = f.name; syncUi(); });
    r.readAsDataURL(f);
  }
  function handleCalFile(f) {
    const r = new FileReader();
    r.onload = () => {
      try {
        localStorage.setItem(KEYS.CAL, r.result);
        localStorage.setItem(KEYS.CAL_NAME, f.name);
      } catch (e) {}
      loadImgFromDataUrl(r.result, img => {
        calendarImg = img; isCustomCal = true; customCalName = f.name;
        cfg.calNaturalAspect = img.naturalWidth / img.naturalHeight;
        if (cfg.calKeepAspect) cfg.calHCm = cfg.calWCm / cfg.calNaturalAspect;
        syncUi(); toast('Calendário salvo no navegador.');
      });
    };
    r.readAsDataURL(f);
  }

  $('photoDrop').onclick = () => $('filePhoto').click();
  $('filePhoto').onchange = e => { if (e.target.files[0]) handlePhotoFile(e.target.files[0]); };
  $('btnCalUpload').onclick = () => $('fileCal').click();
  $('fileCal').onchange = e => { if (e.target.files[0]) handleCalFile(e.target.files[0]); };
  $('btnCalClear').onclick = () => {
    try { localStorage.removeItem(KEYS.CAL); localStorage.removeItem(KEYS.CAL_NAME); } catch (e) {}
    isCustomCal = false; customCalName = '';
    if (DEFAULT_CAL_URI) {
      loadImgFromDataUrl(DEFAULT_CAL_URI, img => {
        calendarImg = img;
        cfg.calNaturalAspect = img.naturalWidth / img.naturalHeight;
        cfg.calWCm = DEFAULTS.calWCm;
        cfg.calHCm = cfg.calKeepAspect ? (cfg.calWCm / cfg.calNaturalAspect) : DEFAULTS.calHCm;
        syncUi(); toast('Cache limpo. 2027.png padrão restaurado.');
      });
    } else {
      calendarImg = makeFallbackCal(); syncUi();
    }
  };
  $('btnClearPhoto').onclick = () => { photoImg = null; $('photoLabel').textContent = 'Arraste ou clique para enviar Foto 3×4'; syncUi(); };
  $('btnSamplePhoto').onclick = () => {
    const c = document.createElement('canvas'); c.width = 900; c.height = 1200;
    const x = c.getContext('2d'); x.fillStyle = '#E2E8F0'; x.fillRect(0, 0, 900, 1200);
    x.fillStyle = '#334155'; x.beginPath(); x.ellipse(450, 1180, 320, 260, 0, Math.PI, Math.PI * 2); x.fill();
    x.fillStyle = '#F1C2A5'; x.beginPath(); x.ellipse(450, 520, 150, 195, 0, 0, Math.PI * 2); x.fill();
    photoImg = c; $('photoLabel').textContent = 'Foto Teste 3×4 (900×1200)'; syncUi();
  };
  $('btnSavePreset').onclick = () => { try { localStorage.setItem(KEYS.PRESET, JSON.stringify(cfg)); toast('Configuração padrão salva!'); } catch (e) {} };
  $('btnResetSvg').onclick = () => { cfg = Object.assign({}, DEFAULTS); syncUi(); toast('Coordenadas do SVG restauradas.'); };

  [$('photoDrop'), $('stageDrop')].forEach(el => {
    el.ondragover = e => { e.preventDefault(); el.classList.add('over'); };
    el.ondragleave = () => el.classList.remove('over');
    el.ondrop = e => { e.preventDefault(); el.classList.remove('over'); if (e.dataTransfer.files[0]) handlePhotoFile(e.dataTransfer.files[0]); };
  });

  function toSheetPt(cx, cy) {
    const r = canvas.getBoundingClientRect();
    const nx = (cx - r.left) / r.width, ny = (cy - r.top) / r.height;
    return cfg.orientation === 'portrait' ? { x: nx * W, y: ny * H } : { x: W - ny * W, y: nx * H };
  }
  canvas.onpointerdown = e => {
    if (!cfg.showMiniPhoto) return;
    const pt = toSheetPt(e.clientX, e.clientY), m = geom().mini;
    if (pt.x >= m.x && pt.x <= m.x + m.w && pt.y >= m.y && pt.y <= m.y + m.h) {
      dragging = true; dragOffX = pt.x - m.x; dragOffY = pt.y - m.y; canvas.setPointerCapture(e.pointerId);
    }
  };
  canvas.onpointermove = e => {
    if (!dragging) return;
    const pt = toSheetPt(e.clientX, e.clientY);
    cfg.miniXCm = Number(((pt.x - dragOffX) / PPCM).toFixed(2));
    cfg.miniYCm = Number(((pt.y - dragOffY) / PPCM).toFixed(2));
    syncUi();
  };
  canvas.onpointerup = () => { dragging = false; };

  function doExport() {
    const off = document.createElement('canvas');
    renderSheet(off, true);
    const url = off.toDataURL('image/jpeg', 1.0);
    const bin = atob(url.split(',')[1]);
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    const blob = new Blob([arr], { type: 'image/jpeg' });
    const d = new Date(), p = n => String(n).padStart(2, '0');
    const name = '3x4_calendario_' + d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + '_' + p(d.getHours()) + '-' + p(d.getMinutes()) + '.jpg';
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click();
    $('footerExport').textContent = 'Exportado: ' + name + ' (' + (blob.size / 1048576).toFixed(2).replace('.', ',') + ' MB)';
    toast('JPEG 300 ppcm exportado!');
  }
  $('btnExport').onclick = doExport;
  window.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && (e.key === 'Enter' || e.key.toLowerCase() === 's')) {
      e.preventDefault(); doExport();
    }
  });

  const savedCal = localStorage.getItem(KEYS.CAL) || INITIAL_CUSTOM_CAL_URI;
  const savedCalName = localStorage.getItem(KEYS.CAL_NAME) || INITIAL_CUSTOM_CAL_NAME;
  if (savedCal) {
    loadImgFromDataUrl(savedCal, img => {
      calendarImg = img; isCustomCal = true; customCalName = savedCalName || 'Calendário salvo';
      cfg.calNaturalAspect = img.naturalWidth / img.naturalHeight; syncUi();
    });
  } else if (DEFAULT_CAL_URI) {
    loadImgFromDataUrl(DEFAULT_CAL_URI, img => {
      calendarImg = img; isCustomCal = false;
      cfg.calNaturalAspect = img.naturalWidth / img.naturalHeight; syncUi();
    });
  }
  syncUi();
})();
</script>
</body>
</html>`;
}
