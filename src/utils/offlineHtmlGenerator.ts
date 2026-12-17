import { FAVICON_DATA_URI, LIRA_LOGO_DATA_URI } from '../assets/embeddedAssets';

/**
 * Generates a 100% self-contained single-file HTML application
 * (embedded CSS, embedded hardcoded Lira logo & favicon Base64, embedded 2027.png Base64,
 * and vanilla JS with zero external dependencies) supporting all 4 modes offline:
 * 3x4 + Calendário, 5x5, 5x7, and Polaroid 9x12.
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
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Architects+Daughter&family=Bad+Script&family=Caveat:wght@500;700&family=Covered+By+Your+Grace&family=Dancing+Script&family=Gloria+Hallelujah&family=Gochi+Hand&family=Homemade+Apple&family=Indie+Flower&family=Kalam&family=Noto+Color+Emoji&family=Pacifico&family=Patrick+Hand&family=Permanent+Marker&family=Reenie+Beanie&family=Satisfy&family=Shadows+Into+Light&display=swap" rel="stylesheet" />
<title>Lira Lab — Montagem 3×4, 5×5, 5×7 e Polaroid (300 ppcm)</title>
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
    padding: 0 20px; display: flex; align-items: center; justify-content: space-between; gap: 14px; position: relative; z-index: 30;
  }
  .brand-left { display: flex; align-items: center; gap: 12px; min-width: 0; }
  .logo-box {
    height: 44px; padding: 4px 10px;
    background: rgba(22, 27, 35, 0.85);
    border: 1px solid rgba(255, 255, 255, 0.08);
    border-radius: 8px;
    display: inline-flex; align-items: center;
    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.45);
  }
  .logo-box img {
    height: 32px; width: auto; max-width: 200px; object-fit: contain;
    filter: drop-shadow(0 1px 3px rgba(0, 0, 0, 0.7));
  }
  .mode-wrap { position: relative; }
  .mode-btn {
    background: #161B23; color: var(--text); border: 1px solid #2A303D; border-radius: 8px;
    padding: 8px 12px; font-size: 12px; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; white-space: nowrap;
  }
  .mode-btn:hover { background: #1D222C; border-color: rgba(245, 158, 11, 0.5); }
  .mode-btn .lbl { color: var(--accent); }
  .mode-menu {
    display: none; position: absolute; left: 0; top: 100%; padding-top: 6px; width: 290px; z-index: 50;
  }
  .mode-wrap:hover .mode-menu, .mode-wrap.open .mode-menu { display: block; }
  .mode-menu-card {
    background: #141820; border: 1px solid #2C3340; border-radius: 8px; padding: 6px 0;
    box-shadow: 0 18px 45px rgba(0, 0, 0, 0.75);
  }
  .mode-item {
    width: 100%; text-align: left; background: transparent; border: none; color: var(--text);
    padding: 9px 14px; cursor: pointer; display: flex; justify-content: space-between; align-items: flex-start; gap: 8px;
  }
  .mode-item:hover { background: #1C212C; }
  .mode-item.active { background: rgba(245, 158, 11, 0.12); }
  .mode-item strong { display: block; font-size: 12px; }
  .mode-item.active strong { color: #FCD34D; }
  .mode-item span { display: block; font-size: 11px; color: var(--muted); margin-top: 2px; }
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
  .btn-amber {
    background: rgba(245, 158, 11, 0.14); color: #FCD34D; border: 1px solid rgba(245, 158, 11, 0.4);
    border-radius: 6px; padding: 7px 10px; font-size: 12px; font-weight: 600; cursor: pointer; white-space: nowrap;
  }
  .btn-amber:hover { background: rgba(245, 158, 11, 0.22); }
  .workspace { display: flex; flex: 1; min-height: 0; }
  aside {
    width: 390px; flex-shrink: 0; background: var(--panel); border-right: 1px solid var(--border);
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
  textarea.cap-input {
    width: 100%; background: var(--bg); color: var(--text); border: 1px solid #282E3A; border-radius: 8px;
    padding: 8px 10px; font-size: 13px; resize: vertical; outline: none; font-family: inherit;
  }
  textarea.cap-input:focus { border-color: var(--accent); }
  .font-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 6px; }
  .font-btn {
    text-align: left; background: var(--well); color: var(--text); border: 1px solid #282E3A;
    border-radius: 7px; padding: 7px 9px; cursor: pointer;
  }
  .font-btn.active { background: rgba(245,158,11,0.14); border-color: rgba(245,158,11,0.55); color: #FDE68A; }
  .font-btn .fname { font-size: 16px; display: block; line-height: 1.2; }
  .font-btn .fhint { font-size: 10px; color: var(--muted); display: block; margin-top: 2px; }
  .font-select, .font-custom-input {
    width: 100%; background: var(--bg); color: var(--text); border: 1px solid #282E3A;
    border-radius: 7px; padding: 7px 9px; font-size: 12px; outline: none;
  }
  .font-select:focus, .font-custom-input:focus { border-color: var(--accent); }
  .font-custom-row { display: flex; gap: 6px; align-items: center; }
  .font-custom-row .font-custom-input { flex: 1; min-width: 0; }
  .font-status { font-size: 11px; line-height: 1.3; display: none; }
  .font-status.ok { display: block; color: #34D399; }
  .font-status.err { display: block; color: #FB7185; }
  .swatch-row { display: flex; align-items: center; gap: 6px; }
  .swatch { width: 20px; height: 20px; border-radius: 4px; border: 1px solid #374050; cursor: pointer; }
  .swatch.active { border-color: var(--accent); box-shadow: 0 0 0 1px var(--accent); }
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
    color: var(--text); padding: 10px 14px; border-radius: 8px; font-size: 12px; display: none; z-index: 60;
  }
  /* Square Crop Modal */
  .modal-backdrop {
    display: none; position: fixed; inset: 0; z-index: 70; background: rgba(0, 0, 0, 0.82);
    align-items: center; justify-content: center; padding: 16px;
  }
  .modal-backdrop.open { display: flex; }
  .modal-card {
    width: 100%; max-width: 440px; background: #13161C; border: 1px solid #2A303D; border-radius: 12px;
    overflow: hidden; box-shadow: 0 24px 70px rgba(0, 0, 0, 0.85);
  }
  .modal-head { padding: 12px 16px; border-bottom: 1px solid var(--border); display: flex; justify-content: space-between; align-items: center; }
  .modal-head h3 { font-size: 14px; font-weight: 600; }
  .modal-head p { font-size: 11px; color: var(--muted); margin-top: 2px; }
  .modal-body { padding: 16px; background: #0B0D10; display: flex; flex-direction: column; align-items: center; gap: 14px; }
  .crop-box {
    width: 340px; max-width: 100%; aspect-ratio: 1 / 1; border-radius: 8px; overflow: hidden;
    background: #FFFFFF; border: 1px solid rgba(255,255,255,0.18); position: relative;
  }
  .crop-box canvas { width: 100%; height: 100%; display: block; cursor: grab; touch-action: none; }
  .crop-box canvas:active { cursor: grabbing; }
  .crop-grid {
    position: absolute; inset: 0; pointer-events: none;
    background-image: linear-gradient(to right, rgba(15,23,42,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(15,23,42,0.12) 1px, transparent 1px);
    background-size: 33.333% 33.333%;
  }
  .modal-foot { padding: 12px 16px; border-top: 1px solid var(--border); display: flex; justify-content: flex-end; gap: 8px; }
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
    <div class="brand-left">
      <div class="logo-box">
        <img id="headerLogo" alt="Lira Fotografias">
      </div>
      <div class="mode-wrap" id="modeWrap">
        <button class="mode-btn" id="modeBtn" type="button">
          <span class="lbl">Modo:</span>
          <span id="modeBtnLabel">3×4 + Calendário</span>
          <span>▾</span>
        </button>
        <div class="mode-menu">
          <div class="mode-menu-card">
            <button class="mode-item active" data-mode="3x4_cal" type="button">
              <div><strong>3×4 + Calendário</strong><span>6 fotos 3×4 cm + calendário 2027 e mini-foto</span></div>
            </button>
            <button class="mode-item" data-mode="5x5" type="button">
              <div><strong>5×5 (Folha 10×15)</strong><span>4 fotos 5×5 cm (2×2) · sem calendário</span></div>
            </button>
            <button class="mode-item" data-mode="5x7" type="button">
              <div><strong>5×7 (Folha 10×15)</strong><span>4 fotos 5×7 cm (2×2) · sem calendário</span></div>
            </button>
            <button class="mode-item" data-mode="polaroid" type="button">
              <div><strong>Polaroid (Folha 9×12)</strong><span>Folha 9×12 cm · recorte 1:1 e legenda com emojis</span></div>
            </button>
          </div>
        </div>
      </div>
    </div>
    <div class="meta-line" id="headerMeta">3×4 + Calendário · 10 × 15 cm · <strong>300 ppcm</strong> · 3000 × 4500 px</div>
    <button class="btn-primary" id="btnExport">Exportar JPEG 300 ppcm (Qualidade Máxima)</button>
  </header>

  <div class="workspace">
    <aside>
      <details open>
        <summary>1. Arquivos & Guia</summary>
        <div class="sec-body">
          <div class="dropzone" id="photoDrop">
            <strong id="photoLabel">Arraste ou clique para enviar Foto 3×4</strong>
            <div id="photoHint" style="margin-top:4px;font-size:11px;">Preenche as 6 fotos + mini-foto (JPG/PNG/WebP)</div>
          </div>
          <div style="display:flex;gap:8px;">
            <button class="btn-sec" id="btnSamplePhoto" style="flex:1">Carregar foto</button>
            <button class="btn-sec" id="btnClearPhoto" style="flex:1">Limpar Foto</button>
          </div>
          <button class="btn-amber" id="btnOpenCropSide" style="display:none;width:100%;">Ajustar Recorte 1:1 (Zoom / Borda Branca)</button>
          <div class="cal-box" id="calRowBox">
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
            <div class="row-head"><span id="guideLabel">Opacidade guia modelo 3x4.svg</span><div class="num-wrap"><input type="number" id="inGuide" min="0" max="100" step="5"><span>%</span></div></div>
            <input type="range" id="rgGuide" min="0" max="100" step="5">
          </div>
        </div>
      </details>

      <details open id="secPolaroidCaption" style="display:none;">
        <summary>2. Legenda Polaroid (Texto + Emojis)</summary>
        <div class="sec-body">
          <div class="row">
            <div class="row-head"><span>Texto abaixo da foto</span></div>
            <textarea class="cap-input" id="txtPolCaption" rows="3" placeholder="Ex.: Nosso dia especial ✨❤️"></textarea>
          </div>
          <div class="row">
            <div class="row-head"><span>Fonte manuscrita</span></div>
            <div class="font-grid" id="polFontGrid">
              <button type="button" class="font-btn active" data-font="Caveat"><span class="fname" style="font-family:'Caveat',sans-serif;">Caveat</span><span class="fhint">Manuscrita clássica</span></button>
              <button type="button" class="font-btn" data-font="Patrick Hand"><span class="fname" style="font-family:'Patrick Hand',sans-serif;">Patrick Hand</span><span class="fhint">Caneta marcador</span></button>
              <button type="button" class="font-btn" data-font="Indie Flower"><span class="fname" style="font-family:'Indie Flower',sans-serif;">Indie Flower</span><span class="fhint">Leve e descontraída</span></button>
              <button type="button" class="font-btn" data-font="Shadows Into Light"><span class="fname" style="font-family:'Shadows Into Light',sans-serif;">Shadows Into Light</span><span class="fhint">Traço fino</span></button>
            </div>
            <div style="font-size:11px;color:var(--muted);margin-top:4px;">Mais fontes estilo Polaroid</div>
            <select class="font-select" id="polFontSelect">
              <optgroup label="Atalhos rápidos">
                <option value="Caveat">Caveat — Manuscrita clássica</option>
                <option value="Patrick Hand">Patrick Hand — Caneta marcador</option>
                <option value="Indie Flower">Indie Flower — Leve e descontraída</option>
                <option value="Shadows Into Light">Shadows Into Light — Traço fino elegante</option>
              </optgroup>
              <optgroup label="Manuscritas, marcador e caligráficas">
                <option value="Dancing Script">Dancing Script — Cursiva elegante</option>
                <option value="Pacifico">Pacifico — Pincel retrô</option>
                <option value="Kalam">Kalam — Caneta esferográfica</option>
                <option value="Gloria Hallelujah">Gloria Hallelujah — Manuscrita divertida</option>
                <option value="Homemade Apple">Homemade Apple — Letra corrida natural</option>
                <option value="Architects Daughter">Architects Daughter — Traço técnico à mão</option>
                <option value="Satisfy">Satisfy — Caligrafia fluida</option>
                <option value="Gochi Hand">Gochi Hand — Marcador suave</option>
                <option value="Reenie Beanie">Reenie Beanie — Caneta fina solta</option>
                <option value="Covered By Your Grace">Covered By Your Grace — Caderno espontâneo</option>
                <option value="Permanent Marker">Permanent Marker — Marcador grosso</option>
                <option value="Bad Script">Bad Script — Manuscrita delicada</option>
              </optgroup>
            </select>
            <div style="font-size:11px;color:var(--muted);margin-top:2px;">Nome exato no Google Fonts</div>
            <div class="font-custom-row">
              <input type="text" class="font-custom-input" id="inPolCustomFont" placeholder="Ex.: Courgette ou Rochester">
              <button type="button" class="btn-sec" id="btnLoadPolFont" style="color:#FCD34D;">Carregar fonte</button>
            </div>
            <div class="font-status" id="polFontStatus"></div>
          </div>
          <div class="row">
            <div class="row-head"><span>Tamanho da fonte</span><div class="num-wrap"><input type="number" id="inPolFontMm" min="2.5" max="12" step="0.1"><span>mm</span></div></div>
            <input type="range" id="rgPolFontMm" min="2.5" max="12" step="0.1">
          </div>
          <div class="row">
            <div class="row-head"><span>Ajuste vertical da legenda (Y)</span><div class="num-wrap"><input type="number" id="inPolCapY" min="-15" max="15" step="0.2"><span>mm</span></div></div>
            <input type="range" id="rgPolCapY" min="-15" max="15" step="0.2">
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;font-size:12px;">
            <span>Cor da legenda</span>
            <div class="swatch-row">
              <button type="button" class="swatch active" data-col="#18181B" style="background:#18181B;"></button>
              <button type="button" class="swatch" data-col="#475569" style="background:#475569;"></button>
              <button type="button" class="swatch" data-col="#92400E" style="background:#92400E;"></button>
              <button type="button" class="swatch" data-col="#BE123C" style="background:#BE123C;"></button>
              <input type="color" id="inPolTextColor" value="#18181B">
            </div>
          </div>
        </div>
      </details>

      <details open id="secGrid">
        <summary id="gridSummary">2. Grade das 6 Fotos 3×4</summary>
        <div class="sec-body">
          <div id="stdGridControls" style="display:flex;flex-direction:column;gap:12px;">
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
              <div class="row-head"><span id="offYLabel">Deslocamento Y</span><div class="num-wrap"><input type="number" id="inOffY" min="-8" max="45" step="0.1"><span>mm</span></div></div>
              <input type="range" id="rgOffY" min="-8" max="45" step="0.1">
            </div>
          </div>

          <div id="polGridControls" style="display:none;flex-direction:column;gap:12px;">
            <div class="row">
              <div class="row-head"><span>Tamanho foto quadrada (1:1)</span><div class="num-wrap"><input type="number" id="inPolSize" min="5" max="8.8" step="0.05"><span>cm</span></div></div>
              <input type="range" id="rgPolSize" min="5" max="8.8" step="0.05">
            </div>
            <div id="polGeoInfo" style="background:#0B0D10;border:1px solid #232832;border-radius:7px;padding:8px 10px;font-family:ui-monospace,monospace;font-size:11px;color:#9CA3AF;line-height:1.5;"></div>
          </div>

          <div class="row">
            <div class="row-head"><span>Linhas de guia / corte</span></div>
            <div class="seg" id="cutSeg">
              <button data-cut="off">Desligadas</button>
              <button data-cut="preview" class="active">Só Preview</button>
              <button data-cut="both">Com Exportação</button>
            </div>
          </div>
        </div>
      </details>

      <details id="secCal">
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

      <details open id="secMini">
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
        <summary>Folha & Presets</summary>
        <div class="sec-body">
          <div class="seg two" id="oriSeg">
            <button data-ori="portrait" id="btnOriPortrait" class="active">Retrato 10×15</button>
            <button data-ori="landscape" id="btnOriLandscape">Paisagem 15×10</button>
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
          <button class="btn-amber" id="btnQuickCrop" style="display:none;">Recortar 1:1</button>
          <span id="toolbarHint" style="font-size:12px;color:#9CA3AF;">Arraste a mini-foto diretamente sobre o preview</span>
        </div>
        <span style="font-size:11px;color:#71717A;font-family:ui-monospace,monospace;">Ctrl+Enter / Ctrl+S</span>
      </div>
      <div class="stage" id="stageDrop">
        <div class="sheet-frame" id="sheetFrame">
          <canvas id="previewCanvas" width="3000" height="4500"></canvas>
          <svg id="svgGuide" class="svg-guide" viewBox="0 0 283.46 425.2" style="opacity:0">
            <g id="svgGuideGroup"></g>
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

<!-- Square 1:1 Crop Modal for Polaroid -->
<div class="modal-backdrop" id="cropModal">
  <div class="modal-card">
    <div class="modal-head">
      <div>
        <h3>Recorte Quadrado 1:1 (Polaroid)</h3>
        <p>Arraste e dê zoom (áreas vazias ficam em branco #FFFFFF)</p>
      </div>
      <button class="btn-sec" id="btnCropClose">✕</button>
    </div>
    <div class="modal-body">
      <div class="crop-box">
        <canvas id="cropCanvas" width="680" height="680"></canvas>
        <div class="crop-grid"></div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;width:340px;max-width:100%;">
        <button class="btn-sec" id="btnCropFit">Encaixar Tudo</button>
        <button class="btn-sec" id="btnCropFill">Preencher 1:1</button>
      </div>
      <div class="row" style="width:340px;max-width:100%;">
        <div class="row-head"><span>Zoom (In / Out com borda branca)</span><span id="lblCropZoom" style="color:var(--accent);font-family:monospace;">100%</span></div>
        <input type="range" id="rgCropZoom" min="0.35" max="3.5" step="0.01" value="1">
      </div>
    </div>
    <div class="modal-foot">
      <button class="btn-sec" id="btnCropCancel">Cancelar</button>
      <button class="btn-primary" id="btnCropApply">Aplicar Recorte 1:1</button>
    </div>
  </div>
</div>

<div class="toast" id="toast"></div>
<input type="file" id="filePhoto" accept="image/jpeg,image/png,image/webp" hidden>
<input type="file" id="fileCal" accept="image/jpeg,image/png,image/webp" hidden>

<script>
(function() {
  const PPCM = 300, PPMM = 30, W_10X15 = 3000, H_10X15 = 4500, W_POL = 2700, H_POL = 3600;
  const KEYS = {
    CAL: 'lira_lab_calendar_2027_v1',
    CAL_NAME: 'lira_lab_calendar_name_v1',
    LEGACY_PRESET: 'lira_lab_preset_config_v1',
    preset: (m) => 'lira_lab_preset_' + m + '_v1'
  };
  const BASE_3X4 = {
    orientation: 'portrait', sheetBgColor: '#FFFFFF', guideOpacity: 0,
    gridOffsetXMm: 0, gridOffsetYMm: 0, gridGapHMm: 10 / 30, gridGapVMm: 8 / 30,
    cutLinesMode: 'preview', calXCm: 87 / 300, calYCm: 2509 / 300,
    calWCm: 2842 / 300, calHCm: 1895 / 300, calKeepAspect: true, calNaturalAspect: 2842 / 1895,
    showMiniPhoto: true, miniXCm: 2171 / 300, miniYCm: 2833 / 300, miniWCm: 676 / 300, miniBorderMm: 0,
    polaroidPhotoSizeCm: 7.8,
    polaroidCaption: '', polaroidFont: 'Caveat', polaroidFontSizeMm: 5.5,
    polaroidTextColor: '#18181B', polaroidCaptionOffsetYMm: 0
  };
  const BASE_5X5 = Object.assign({}, BASE_3X4, { gridGapHMm: 0, gridGapVMm: 0, showMiniPhoto: false });
  const BASE_5X7 = Object.assign({}, BASE_3X4, { gridGapHMm: 0, gridGapVMm: 0, showMiniPhoto: false });
  const BASE_POL = Object.assign({}, BASE_3X4, { gridGapHMm: 0, gridGapVMm: 0, showMiniPhoto: false });

  function defaultsFor(m) {
    if (m === '5x5') return Object.assign({}, BASE_5X5);
    if (m === '5x7') return Object.assign({}, BASE_5X7);
    if (m === 'polaroid') return Object.assign({}, BASE_POL);
    return Object.assign({}, BASE_3X4);
  }
  function loadPresetFor(m) {
    const def = defaultsFor(m);
    try {
      const raw = localStorage.getItem(KEYS.preset(m)) || (m === '3x4_cal' ? localStorage.getItem(KEYS.LEGACY_PRESET) : null);
      if (raw) return Object.assign({}, def, JSON.parse(raw));
    } catch (e) {}
    return def;
  }

  let currentMode = '3x4_cal';
  const configs = {
    '3x4_cal': loadPresetFor('3x4_cal'),
    '5x5': loadPresetFor('5x5'),
    '5x7': loadPresetFor('5x7'),
    'polaroid': loadPresetFor('polaroid')
  };

  const HARDCODED_LOGO_URI = ${safeLogo};
  const DEFAULT_CAL_URI = ${safeDefaultCal};
  const INITIAL_CUSTOM_CAL_URI = ${safeCustomCal};
  const INITIAL_CUSTOM_CAL_NAME = ${safeCustomCalName};

  let photoImg = null;
  let polaroidCropped = null;
  let calendarImg = makeFallbackCal();
  let isCustomCal = false;
  let customCalName = '';
  let dragging = false, dragOffX = 0, dragOffY = 0;

  // Crop modal state
  let cropZoom = 1, cropOffX = 0, cropOffY = 0, cropDrag = false, cropStartX = 0, cropStartY = 0, cropOrigX = 0, cropOrigY = 0;

  const $ = (id) => document.getElementById(id);
  const canvas = $('previewCanvas');
  const cropCanvas = $('cropCanvas');
  $('headerLogo').src = HARDCODED_LOGO_URI;

  function cfg() { return configs[currentMode]; }

  function sheetDims(m, ori) {
    const pol = m === 'polaroid';
    const pw = pol ? W_POL : W_10X15;
    const ph = pol ? H_POL : H_10X15;
    const land = ori === 'landscape';
    return {
      pw, ph,
      w: land ? ph : pw,
      h: land ? pw : ph,
      cm: land ? (pol ? '12 × 9 cm' : '15 × 10 cm') : (pol ? '9 × 12 cm' : '10 × 15 cm'),
      pCm: pol ? '9×12' : '10×15',
      lCm: pol ? '12×9' : '15×10',
      vw: pol ? 255.12 : 283.46,
      vh: pol ? 340.16 : 425.2
    };
  }

  function modeSpec(m) {
    if (m === '5x5') return { cols: 2, rows: 2, baseX: 0, baseY: 91, pw: 1500, ph: 1500, label: '5×5 (Folha 10×15)', short: '5×5' };
    if (m === '5x7') return { cols: 2, rows: 2, baseX: 0, baseY: 91, pw: 1500, ph: 2100, label: '5×7 (Folha 10×15)', short: '5×7' };
    if (m === 'polaroid') return { cols: 1, rows: 1, baseX: 180, baseY: 180, pw: 2340, ph: 2340, label: 'Polaroid (Folha 9×12)', short: 'Polaroid' };
    return { cols: 3, rows: 2, baseX: 87, baseY: 91, pw: 900, ph: 1200, label: '3×4 + Calendário', short: '3×4' };
  }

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
    const c = cfg();
    if (currentMode === 'polaroid') {
      const sz = Math.max(300, Math.min(W_POL, Math.round(c.polaroidPhotoSizeCm * PPCM)));
      const px = Math.round((W_POL - sz) / 2);
      const py = Math.round((H_POL - sz) / 2);
      return { photos: [{ x: px, y: py, w: sz, h: sz }], cal: { x:0,y:0,w:0,h:0 }, mini: { x:0,y:0,w:0,h:0 }, border: 0 };
    }
    const s = modeSpec(currentMode);
    const sx = s.baseX + Math.round(c.gridOffsetXMm * PPMM);
    const sy = s.baseY + Math.round(c.gridOffsetYMm * PPMM);
    const gx = Math.round(c.gridGapHMm * PPMM);
    const gy = Math.round(c.gridGapVMm * PPMM);
    const photos = [];
    for (let r = 0; r < s.rows; r++) {
      for (let col = 0; col < s.cols; col++) {
        photos.push({ x: sx + col * (s.pw + gx), y: sy + r * (s.ph + gy), w: s.pw, h: s.ph });
      }
    }
    const mw = Math.max(30, Math.round(c.miniWCm * PPCM));
    return {
      photos,
      cal: { x: Math.round(c.calXCm * PPCM), y: Math.round(c.calYCm * PPCM), w: Math.round(c.calWCm * PPCM), h: Math.round(c.calHCm * PPCM) },
      mini: { x: Math.round(c.miniXCm * PPCM), y: Math.round(c.miniYCm * PPCM), w: mw, h: Math.round(mw * 4 / 3) },
      border: Math.max(0, Math.round(c.miniBorderMm * PPMM))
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

  function drawContainWhite(ctx, img, dx, dy, dw, dh) {
    const sw0 = img.naturalWidth || img.width, sh0 = img.naturalHeight || img.height;
    if (!sw0 || !sh0) return;
    ctx.save();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(dx, dy, dw, dh);
    const sc = Math.min(dw / sw0, dh / sh0);
    const w = sw0 * sc, h = sh0 * sc;
    ctx.drawImage(img, dx + (dw - w) / 2, dy + (dh - h) / 2, w, h);
    ctx.restore();
  }

  function wrapCaption(ctx, text, maxW) {
    const paras = text.replace(/\\r\\n/g, '\\n').split('\\n');
    const lines = [];
    for (let p = 0; p < paras.length; p++) {
      const para = paras[p];
      if (!para.trim()) { lines.push(''); continue; }
      const tokens = para.split(/(\\s+)/);
      let cur = '';
      for (let i = 0; i < tokens.length; i++) {
        const tk = tokens[i];
        if (ctx.measureText(cur + tk).width <= maxW) {
          cur += tk;
        } else if (cur.trim().length > 0) {
          lines.push(cur.trimEnd());
          cur = tk.trimStart();
        } else {
          const chars = Array.from(tk);
          let ch = '';
          for (let k = 0; k < chars.length; k++) {
            if (ctx.measureText(ch + chars[k]).width <= maxW) ch += chars[k];
            else { if (ch) lines.push(ch); ch = chars[k]; }
          }
          cur = ch;
        }
      }
      if (cur.length > 0) lines.push(cur.trimEnd());
    }
    return lines;
  }

  function drawPolaroidText(ctx, c, r, isExport) {
    const bandTop = r.y + r.h;
    const bandH = Math.max(240, H_POL - bandTop);
    const cx = r.x + r.w / 2;
    const cy = bandTop + bandH / 2 + Math.round(c.polaroidCaptionOffsetYMm * PPMM);
    const txt = c.polaroidCaption || '';
    if (!txt.trim()) {
      if (!isExport) {
        ctx.save();
        ctx.fillStyle = 'rgba(100,116,139,0.45)';
        ctx.font = '500 54px sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('Legenda Polaroid (opcional · aceita emojis)', cx, cy);
        ctx.restore();
      }
      return;
    }
    const fpx = Math.round(Math.max(45, c.polaroidFontSizeMm * PPMM));
    const wt = c.polaroidFont === 'Caveat' ? 500 : 400;
    ctx.save();
    ctx.font = wt + ' ' + fpx + 'px "' + c.polaroidFont + '", "Noto Color Emoji", "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
    ctx.fillStyle = c.polaroidTextColor || '#18181B';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const maxW = Math.max(900, Math.min(W_POL - 240, r.w + 160));
    const lines = wrapCaption(ctx, txt, maxW);
    const lh = fpx * 1.24;
    const startY = cy - (lines.length * lh) / 2 + lh / 2;
    for (let i = 0; i < lines.length; i++) {
      if (lines[i]) ctx.fillText(lines[i], cx, startY + i * lh);
    }
    ctx.restore();
  }

  function renderSheet(target, isExport) {
    const c = cfg();
    const s = modeSpec(currentMode);
    const d = sheetDims(currentMode, c.orientation);
    const land = c.orientation === 'landscape';
    if (target.width !== d.w) target.width = d.w;
    if (target.height !== d.h) target.height = d.h;
    const ctx = target.getContext('2d');
    ctx.save();
    ctx.fillStyle = c.sheetBgColor || '#FFFFFF';
    ctx.fillRect(0, 0, d.w, d.h);
    if (land) { ctx.translate(0, d.h); ctx.rotate(-Math.PI / 2); }
    const g = geom();
    g.photos.forEach((r, i) => {
      const imgToDraw = currentMode === 'polaroid' ? (polaroidCropped || photoImg) : photoImg;
      if (imgToDraw) {
        if (currentMode === 'polaroid' && !polaroidCropped) drawContainWhite(ctx, imgToDraw, r.x, r.y, r.w, r.h);
        else drawCover(ctx, imgToDraw, r.x, r.y, r.w, r.h);
      } else if (!isExport) {
        ctx.fillStyle = '#F3F4F6'; ctx.fillRect(r.x, r.y, r.w, r.h);
        ctx.strokeStyle = '#CBD5E1'; ctx.lineWidth = 4; ctx.setLineDash([16, 12]);
        ctx.strokeRect(r.x + 2, r.y + 2, r.w - 4, r.h - 4); ctx.setLineDash([]);
        ctx.fillStyle = '#64748B'; ctx.font = 'bold 52px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(currentMode === 'polaroid' ? 'Foto Polaroid 1:1' : 'Foto ' + s.short + ' #' + (i + 1), r.x + r.w / 2, r.y + r.h / 2);
      }
    });
    if (currentMode === 'polaroid' && g.photos[0]) {
      drawPolaroidText(ctx, c, g.photos[0], isExport);
    }
    if (c.cutLinesMode === 'both' || (!isExport && c.cutLinesMode === 'preview')) {
      ctx.strokeStyle = isExport ? 'rgba(120,120,120,0.45)' : 'rgba(15,23,42,0.45)';
      ctx.lineWidth = isExport ? 2 : 3;
      g.photos.forEach(r => ctx.strokeRect(r.x, r.y, r.w, r.h));
    }
    if (currentMode === '3x4_cal') {
      if (calendarImg) ctx.drawImage(calendarImg, g.cal.x, g.cal.y, g.cal.w, g.cal.h);
      if (c.showMiniPhoto) {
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
    }
    ctx.restore();
  }

  function updateSvgGuideContent() {
    const g = $('svgGuideGroup');
    if (currentMode === '5x5') {
      g.innerHTML =
        '<rect x="0" y="8.57" width="141.73" height="141.73" fill="rgba(6,182,212,0.14)" stroke="#06B6D4" stroke-width="0.7"/>' +
        '<rect x="0" y="150.31" width="141.73" height="141.73" fill="rgba(6,182,212,0.14)" stroke="#06B6D4" stroke-width="0.7"/>' +
        '<rect x="141.73" y="8.57" width="141.73" height="141.73" fill="rgba(6,182,212,0.14)" stroke="#06B6D4" stroke-width="0.7"/>' +
        '<rect x="141.73" y="150.31" width="141.73" height="141.73" fill="rgba(6,182,212,0.14)" stroke="#06B6D4" stroke-width="0.7"/>';
    } else if (currentMode === '5x7') {
      g.innerHTML =
        '<rect x="0" y="8.57" width="141.73" height="198.43" fill="rgba(6,182,212,0.14)" stroke="#06B6D4" stroke-width="0.7"/>' +
        '<rect x="141.73" y="8.57" width="141.73" height="198.43" fill="rgba(6,182,212,0.14)" stroke="#06B6D4" stroke-width="0.7"/>' +
        '<rect x="0" y="207" width="141.73" height="198.43" fill="rgba(6,182,212,0.14)" stroke="#06B6D4" stroke-width="0.7"/>' +
        '<rect x="141.73" y="207" width="141.73" height="198.43" fill="rgba(6,182,212,0.14)" stroke="#06B6D4" stroke-width="0.7"/>';
    } else if (currentMode === 'polaroid') {
      g.innerHTML =
        '<rect x="0.35" y="0.35" width="254.42" height="339.46" fill="none" stroke="#94A3B8" stroke-width="0.7"/>' +
        '<line x1="0" y1="42.52" x2="255.12" y2="42.52" stroke="#F59E0B" stroke-width="0.7" stroke-dasharray="4 2.5"/>' +
        '<rect x="17.01" y="59.53" width="221.1" height="221.1" fill="rgba(6,182,212,0.14)" stroke="#06B6D4" stroke-width="0.8"/>' +
        '<rect x="17.01" y="286" width="221.1" height="48" fill="rgba(245,158,11,0.10)" stroke="#F59E0B" stroke-width="0.7" stroke-dasharray="3 2"/>';
    } else {
      g.innerHTML =
        '<rect x="8.25" y="8.57" width="85.04" height="113.39" fill="rgba(6,182,212,0.14)" stroke="#06B6D4" stroke-width="0.7"/>' +
        '<rect x="94.23" y="8.57" width="85.04" height="113.39" fill="rgba(6,182,212,0.14)" stroke="#06B6D4" stroke-width="0.7"/>' +
        '<rect x="180.21" y="8.57" width="85.04" height="113.39" fill="rgba(6,182,212,0.14)" stroke="#06B6D4" stroke-width="0.7"/>' +
        '<rect x="8.25" y="122.74" width="85.04" height="113.39" fill="rgba(6,182,212,0.14)" stroke="#06B6D4" stroke-width="0.7"/>' +
        '<rect x="94.23" y="122.74" width="85.04" height="113.39" fill="rgba(6,182,212,0.14)" stroke="#06B6D4" stroke-width="0.7"/>' +
        '<rect x="180.21" y="122.74" width="85.04" height="113.39" fill="rgba(6,182,212,0.14)" stroke="#06B6D4" stroke-width="0.7"/>' +
        '<rect x="53" y="192.3" width="179.03" height="268.54" transform="translate(-184.05 469.09) rotate(-90)" fill="rgba(245,158,11,0.10)" stroke="#F59E0B" stroke-width="0.7"/>' +
        '<rect x="205.14" y="267.66" width="63.83" height="85.11" fill="rgba(244,63,94,0.18)" stroke="#F43F5E" stroke-width="0.8"/>';
    }
  }

  function syncUi() {
    const c = cfg();
    const s = modeSpec(currentMode);
    const d = sheetDims(currentMode, c.orientation);
    const isCal = currentMode === '3x4_cal';
    const isPol = currentMode === 'polaroid';
    const land = c.orientation === 'landscape';
    const frame = $('sheetFrame');

    $('modeBtnLabel').textContent = s.label;
    document.querySelectorAll('.mode-item').forEach(b => b.classList.toggle('active', b.dataset.mode === currentMode));

    $('calRowBox').style.display = isCal ? 'flex' : 'none';
    $('secCal').style.display = isCal ? 'block' : 'none';
    $('secMini').style.display = isCal ? 'block' : 'none';
    $('secPolaroidCaption').style.display = isPol ? 'block' : 'none';
    $('stdGridControls').style.display = isPol ? 'none' : 'flex';
    $('polGridControls').style.display = isPol ? 'flex' : 'none';
    $('toolbarHint').style.display = isCal ? 'inline' : 'none';
    $('btnOpenCropSide').style.display = (isPol && photoImg) ? 'block' : 'none';
    $('btnQuickCrop').style.display = (isPol && photoImg) ? 'inline-block' : 'none';

    $('gridSummary').textContent = isCal
      ? '2. Grade das 6 Fotos 3×4'
      : isPol
        ? '3. Enquadramento 9×12 (EZ Controller)'
        : '2. Grade das 4 Fotos ' + s.short;
    $('guideLabel').textContent = isCal
      ? 'Opacidade guia modelo 3x4.svg'
      : isPol
        ? 'Opacidade guia SVG Polaroid 9×12'
        : 'Opacidade guia SVG ' + s.short;
    $('offYLabel').textContent = isCal ? 'Deslocamento Y' : 'Margem do topo / deslocamento Y';
    $('btnOriPortrait').textContent = 'Retrato ' + d.pCm;
    $('btnOriLandscape').textContent = 'Paisagem ' + d.lCm;

    if (!photoImg) {
      $('photoLabel').textContent = isPol
        ? 'Arraste ou clique para recortar 1:1'
        : 'Arraste ou clique para enviar Foto ' + s.short;
      $('photoHint').textContent = isCal
        ? 'Preenche as 6 fotos + mini-foto (JPG/PNG/WebP)'
        : isPol
          ? 'Abre o recorte quadrado com zoom out e bordas brancas'
          : 'Preenche as 4 posições ' + s.short + ' (JPG/PNG/WebP)';
    }

    updateSvgGuideContent();

    if (land) {
      frame.style.width = isPol ? 'min(100%, 780px)' : 'min(100%, 820px)';
      frame.style.height = 'auto';
      frame.style.aspectRatio = isPol ? '4 / 3' : '3 / 2';
      $('svgGuide').setAttribute('viewBox', '0 0 ' + d.vh + ' ' + d.vw);
      $('svgGuideGroup').setAttribute('transform', 'translate(0, ' + d.vw + ') rotate(-90)');
    } else {
      frame.style.height = 'min(calc(100vh - 180px), 740px)';
      frame.style.width = 'auto';
      frame.style.aspectRatio = isPol ? '3 / 4' : '2 / 3';
      $('svgGuide').setAttribute('viewBox', '0 0 ' + d.vw + ' ' + d.vh);
      $('svgGuideGroup').removeAttribute('transform');
    }
    $('headerMeta').innerHTML = s.short + ' · ' + d.cm + ' · <strong>300 ppcm</strong> · ' + d.w + ' × ' + d.h + ' px';
    $('footerSpecs').textContent = d.w + ' × ' + d.h + ' px (' + d.cm + ' @ 300 ppcm)';
    $('svgGuide').style.opacity = String(c.guideOpacity / 100);

    const map = [
      ['Guide','guideOpacity',0],['GapH','gridGapHMm',2],['GapV','gridGapVMm',2],
      ['OffX','gridOffsetXMm',2],['OffY','gridOffsetYMm',2],['CalW','calWCm',2],['CalH','calHCm',2],
      ['CalX','calXCm',2],['CalY','calYCm',2],['MiniW','miniWCm',2],['MiniX','miniXCm',2],
      ['MiniY','miniYCm',2],['MiniBorder','miniBorderMm',1],
      ['PolSize','polaroidPhotoSizeCm',2],
      ['PolFontMm','polaroidFontSizeMm',1],['PolCapY','polaroidCaptionOffsetYMm',1]
    ];
    map.forEach(([id, key, dec]) => {
      $('in' + id).value = Number(c[key]).toFixed(dec);
      $('rg' + id).value = c[key];
    });
    if (isPol) {
      const sz = Math.max(300, Math.min(W_POL, Math.round(c.polaroidPhotoSizeCm * PPCM)));
      const px = Math.round((W_POL - sz) / 2);
      const py = Math.round((H_POL - sz) / 2);
      const bot = Math.max(0, H_POL - (py + sz));
      $('polGeoInfo').innerHTML =
        'Centralização X: ' + px + ' px (' + (px / PPCM).toFixed(2) + ' cm)<br>' +
        'Centralização Y: ' + py + ' px (' + (py / PPCM).toFixed(2) + ' cm)<br>' +
        'Faixa legenda: ' + (bot / PPCM).toFixed(2) + ' cm (' + bot + ' px)';
    }
    if ($('txtPolCaption').value !== (c.polaroidCaption || '')) {
      $('txtPolCaption').value = c.polaroidCaption || '';
    }
    $('inPolTextColor').value = c.polaroidTextColor || '#18181B';
    document.querySelectorAll('#polFontGrid .font-btn').forEach(b => b.classList.toggle('active', b.dataset.font === c.polaroidFont));
    const fontSel = $('polFontSelect');
    const customOpt = fontSel.querySelector('option[data-custom="1"]');
    if (customOpt) customOpt.remove();
    const hasOpt = Array.from(fontSel.options).some(o => o.value === c.polaroidFont);
    if (!hasOpt && c.polaroidFont) {
      const opt = document.createElement('option');
      opt.value = c.polaroidFont;
      opt.textContent = c.polaroidFont + ' (Google Fonts)';
      opt.dataset.custom = '1';
      fontSel.appendChild(opt);
    }
    fontSel.value = c.polaroidFont;
    document.querySelectorAll('.swatch').forEach(b => b.classList.toggle('active', b.dataset.col === (c.polaroidTextColor || '').toUpperCase()));

    $('chkCalAspect').checked = c.calKeepAspect;
    $('chkMini').checked = c.showMiniPhoto;
    $('inBgColor').value = c.sheetBgColor;
    $('calTitle').textContent = isCustomCal ? (customCalName || 'Calendário personalizado') : '2027.png (Padrão Embutido)';
    $('calStatus').textContent = isCustomCal ? 'Cache localStorage ativo' : 'Padrão 2027.png ativo';
    $('btnCalClear').style.display = isCustomCal ? 'inline-block' : 'none';
    document.querySelectorAll('#cutSeg button').forEach(b => b.classList.toggle('active', b.dataset.cut === c.cutLinesMode));
    document.querySelectorAll('#oriSeg button').forEach(b => b.classList.toggle('active', b.dataset.ori === c.orientation));
    renderSheet(canvas, false);
  }

  function bindPair(id, key, onCustom) {
    const handler = (val) => {
      const n = parseFloat(val);
      if (isNaN(n)) return;
      const c = cfg();
      if (onCustom) onCustom(c, n); else c[key] = n;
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
  bindPair('CalW', 'calWCm', (c, n) => { c.calWCm = n; if (c.calKeepAspect) c.calHCm = n / c.calNaturalAspect; });
  bindPair('CalH', 'calHCm', (c, n) => { c.calHCm = n; if (c.calKeepAspect) c.calWCm = n * c.calNaturalAspect; });
  bindPair('CalX', 'calXCm');
  bindPair('CalY', 'calYCm');
  bindPair('MiniW', 'miniWCm');
  bindPair('MiniX', 'miniXCm');
  bindPair('MiniY', 'miniYCm');
  bindPair('MiniBorder', 'miniBorderMm');
  bindPair('PolSize', 'polaroidPhotoSizeCm');
  bindPair('PolFontMm', 'polaroidFontSizeMm');
  bindPair('PolCapY', 'polaroidCaptionOffsetYMm');

  const PRELOADED_GFONTS = new Set([
    'caveat','patrick hand','indie flower','shadows into light','dancing script','pacifico',
    'kalam','gloria hallelujah','homemade apple','architects daughter','satisfy','gochi hand',
    'reenie beanie','covered by your grace','permanent marker','bad script'
  ]);
  async function loadGoogleFontDynamic(rawName) {
    const name = String(rawName || '').trim().replace(/\\s+/g, ' ');
    if (!name) return { ok: false, name: '' };
    const key = name.toLowerCase();
    if (!PRELOADED_GFONTS.has(key)) {
      const existing = document.head.querySelector('link[data-dyn-gfont="' + key.replace(/"/g, '') + '"]');
      if (!existing) {
        const href = 'https://fonts.googleapis.com/css2?family=' + name.split(' ').map(encodeURIComponent).join('+') + '&display=swap';
        const linkOk = await new Promise(resolve => {
          const l = document.createElement('link');
          l.rel = 'stylesheet';
          l.href = href;
          l.dataset.dynGfont = key.replace(/"/g, '');
          const tm = setTimeout(() => resolve(true), 8000);
          l.onload = () => { clearTimeout(tm); resolve(true); };
          l.onerror = () => { clearTimeout(tm); l.remove(); resolve(false); };
          document.head.appendChild(l);
        });
        if (!linkOk) return { ok: false, name };
      }
    }
    if (document.fonts && document.fonts.load) {
      try {
        const wt = name === 'Caveat' ? 500 : 400;
        const faces = await document.fonts.load(wt + ' 48px "' + name + '"', 'AaBbCc123');
        await document.fonts.ready;
        const ok = faces.length > 0 || document.fonts.check(wt + ' 48px "' + name + '"', 'AaBbCc123') || PRELOADED_GFONTS.has(key);
        if (!ok) return { ok: false, name };
      } catch (e) {
        return { ok: false, name };
      }
    }
    return { ok: true, name };
  }

  $('txtPolCaption').oninput = e => { cfg().polaroidCaption = e.target.value; renderSheet(canvas, false); };
  document.querySelectorAll('#polFontGrid .font-btn').forEach(b => b.onclick = () => {
    cfg().polaroidFont = b.dataset.font;
    syncUi();
    loadGoogleFontDynamic(b.dataset.font).then(() => renderSheet(canvas, false));
  });
  $('polFontSelect').onchange = e => {
    const f = e.target.value;
    cfg().polaroidFont = f;
    syncUi();
    loadGoogleFontDynamic(f).then(() => renderSheet(canvas, false));
  };
  async function handleCustomFontSubmit() {
    const raw = $('inPolCustomFont').value.trim();
    if (!raw) return;
    const btn = $('btnLoadPolFont');
    const st = $('polFontStatus');
    btn.disabled = true;
    btn.textContent = 'Carregando...';
    st.className = 'font-status';
    st.textContent = '';
    const res = await loadGoogleFontDynamic(raw);
    btn.disabled = false;
    btn.textContent = 'Carregar fonte';
    if (res.ok) {
      cfg().polaroidFont = res.name;
      $('inPolCustomFont').value = res.name;
      st.className = 'font-status ok';
      st.textContent = 'Fonte "' + res.name + '" carregada e aplicada.';
      syncUi();
    } else {
      st.className = 'font-status err';
      st.textContent = 'Não foi possível carregar "' + (res.name || raw) + '". Verifique o nome exato no Google Fonts.';
    }
  }
  $('btnLoadPolFont').onclick = handleCustomFontSubmit;
  $('inPolCustomFont').onkeydown = e => {
    if (e.key === 'Enter') { e.preventDefault(); handleCustomFontSubmit(); }
  };
  document.querySelectorAll('.swatch').forEach(b => b.onclick = () => { cfg().polaroidTextColor = b.dataset.col; syncUi(); });
  $('inPolTextColor').oninput = e => { cfg().polaroidTextColor = e.target.value.toUpperCase(); syncUi(); };

  $('chkCalAspect').onchange = e => { cfg().calKeepAspect = e.target.checked; syncUi(); };
  $('chkMini').onchange = e => { cfg().showMiniPhoto = e.target.checked; syncUi(); };
  $('inBgColor').oninput = e => { cfg().sheetBgColor = e.target.value.toUpperCase(); syncUi(); };
  document.querySelectorAll('#cutSeg button').forEach(b => b.onclick = () => { cfg().cutLinesMode = b.dataset.cut; syncUi(); });
  document.querySelectorAll('#oriSeg button').forEach(b => b.onclick = () => { cfg().orientation = b.dataset.ori; syncUi(); });
  $('btnQuickGuide').onclick = () => { const c = cfg(); c.guideOpacity = c.guideOpacity > 0 ? 0 : 45; syncUi(); };

  $('modeBtn').onclick = (e) => { e.stopPropagation(); $('modeWrap').classList.toggle('open'); };
  document.querySelectorAll('.mode-item').forEach(b => b.onclick = () => {
    currentMode = b.dataset.mode;
    $('modeWrap').classList.remove('open');
    syncUi();
    toast('Modo alterado para ' + modeSpec(currentMode).label + '.');
  });
  window.addEventListener('pointerdown', (e) => {
    if (!$('modeWrap').contains(e.target)) $('modeWrap').classList.remove('open');
  });

  // Crop Modal Functions
  function drawCropTarget(ctx, sz) {
    ctx.save();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, sz, sz);
    if (photoImg) {
      const sw = photoImg.naturalWidth || photoImg.width;
      const sh = photoImg.naturalHeight || photoImg.height;
      if (sw && sh) {
        const base = sz / Math.max(sw, sh);
        const dw = sw * base * cropZoom, dh = sh * base * cropZoom;
        ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(photoImg, (sz - dw) / 2 + cropOffX * sz, (sz - dh) / 2 + cropOffY * sz, dw, dh);
      }
    }
    ctx.restore();
  }
  function renderCropPreview() {
    drawCropTarget(cropCanvas.getContext('2d'), cropCanvas.width);
    $('lblCropZoom').textContent = Math.round(cropZoom * 100) + '%';
    $('rgCropZoom').value = cropZoom;
  }
  function openCropModal() {
    if (!photoImg) return;
    cropZoom = 1; cropOffX = 0; cropOffY = 0;
    $('cropModal').classList.add('open');
    renderCropPreview();
  }
  function closeCropModal() { $('cropModal').classList.remove('open'); }

  $('btnOpenCropSide').onclick = openCropModal;
  $('btnQuickCrop').onclick = openCropModal;
  $('btnCropClose').onclick = closeCropModal;
  $('btnCropCancel').onclick = closeCropModal;
  $('rgCropZoom').oninput = e => { cropZoom = parseFloat(e.target.value); renderCropPreview(); };
  $('btnCropFit').onclick = () => { cropZoom = 1; cropOffX = 0; cropOffY = 0; renderCropPreview(); };
  $('btnCropFill').onclick = () => {
    if (!photoImg) return;
    const sw = photoImg.naturalWidth || photoImg.width, sh = photoImg.naturalHeight || photoImg.height;
    cropZoom = (sw && sh) ? Number((Math.max(sw, sh) / Math.min(sw, sh)).toFixed(2)) : 1;
    cropOffX = 0; cropOffY = 0; renderCropPreview();
  };
  cropCanvas.onpointerdown = e => {
    cropDrag = true; cropStartX = e.clientX; cropStartY = e.clientY; cropOrigX = cropOffX; cropOrigY = cropOffY;
    cropCanvas.setPointerCapture(e.pointerId);
  };
  cropCanvas.onpointermove = e => {
    if (!cropDrag) return;
    const r = cropCanvas.getBoundingClientRect();
    cropOffX = Math.max(-1.2, Math.min(1.2, cropOrigX + (e.clientX - cropStartX) / r.width));
    cropOffY = Math.max(-1.2, Math.min(1.2, cropOrigY + (e.clientY - cropStartY) / r.height));
    renderCropPreview();
  };
  cropCanvas.onpointerup = () => { cropDrag = false; };
  cropCanvas.onwheel = e => {
    e.preventDefault();
    cropZoom = Number(Math.max(0.35, Math.min(3.5, cropZoom + (e.deltaY < 0 ? 0.08 : -0.08))).toFixed(2));
    renderCropPreview();
  };
  $('btnCropApply').onclick = () => {
    const out = document.createElement('canvas');
    out.width = 2400; out.height = 2400;
    drawCropTarget(out.getContext('2d'), 2400);
    polaroidCropped = out;
    closeCropModal();
    syncUi();
    toast('Recorte 1:1 aplicado à Polaroid 9×12.');
  };

  function handlePhotoFile(f) {
    const r = new FileReader();
    r.onload = () => loadImgFromDataUrl(r.result, img => {
      photoImg = img; polaroidCropped = null;
      $('photoLabel').textContent = f.name;
      syncUi();
      if (currentMode === 'polaroid') openCropModal();
    });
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
        const c = configs['3x4_cal'];
        c.calNaturalAspect = img.naturalWidth / img.naturalHeight;
        if (c.calKeepAspect) c.calHCm = c.calWCm / c.calNaturalAspect;
        syncUi(); toast('Calendário salvo no navegador.');
      });
    };
    r.readAsDataURL(f);
  }

  $('photoDrop').onclick = () => $('filePhoto').click();
  $('filePhoto').onchange = e => { if (e.target.files[0]) handlePhotoFile(e.target.files[0]); e.target.value = ''; };
  $('btnCalUpload').onclick = () => $('fileCal').click();
  $('fileCal').onchange = e => { if (e.target.files[0]) handleCalFile(e.target.files[0]); e.target.value = ''; };
  $('btnCalClear').onclick = () => {
    try { localStorage.removeItem(KEYS.CAL); localStorage.removeItem(KEYS.CAL_NAME); } catch (e) {}
    isCustomCal = false; customCalName = '';
    const c = configs['3x4_cal'];
    if (DEFAULT_CAL_URI) {
      loadImgFromDataUrl(DEFAULT_CAL_URI, img => {
        calendarImg = img;
        c.calNaturalAspect = img.naturalWidth / img.naturalHeight;
        c.calWCm = BASE_3X4.calWCm;
        c.calHCm = c.calKeepAspect ? (c.calWCm / c.calNaturalAspect) : BASE_3X4.calHCm;
        syncUi(); toast('Cache limpo. 2027.png padrão restaurado.');
      });
    } else {
      calendarImg = makeFallbackCal(); syncUi();
    }
  };
  $('btnClearPhoto').onclick = () => { photoImg = null; polaroidCropped = null; syncUi(); };
  $('btnSamplePhoto').onclick = () => {
    const s = modeSpec(currentMode);
    const c = document.createElement('canvas'); c.width = s.pw; c.height = s.ph;
    const x = c.getContext('2d'); x.fillStyle = '#E2E8F0'; x.fillRect(0, 0, s.pw, s.ph);
    x.fillStyle = '#334155'; x.beginPath(); x.ellipse(s.pw / 2, s.ph * 0.98, s.pw * 0.36, s.ph * 0.22, 0, Math.PI, Math.PI * 2); x.fill();
    x.fillStyle = '#F1C2A5'; x.beginPath(); x.ellipse(s.pw / 2, s.ph * 0.44, s.pw * 0.17, s.ph * 0.16, 0, 0, Math.PI * 2); x.fill();
    photoImg = c; polaroidCropped = currentMode === 'polaroid' ? c : null;
    $('photoLabel').textContent = 'Foto Teste ' + s.short + ' (' + s.pw + '×' + s.ph + ')';
    syncUi();
  };
  $('btnSavePreset').onclick = () => {
    try { localStorage.setItem(KEYS.preset(currentMode), JSON.stringify(cfg())); toast('Padrão salvo para ' + modeSpec(currentMode).short + '!'); } catch (e) {}
  };
  $('btnResetSvg').onclick = () => {
    const keepCap = configs[currentMode].polaroidCaption;
    configs[currentMode] = defaultsFor(currentMode);
    if (currentMode === 'polaroid') configs[currentMode].polaroidCaption = keepCap;
    syncUi(); toast('Coordenadas do SVG restauradas.');
  };

  [$('photoDrop'), $('stageDrop')].forEach(el => {
    el.ondragover = e => { e.preventDefault(); el.classList.add('over'); };
    el.ondragleave = () => el.classList.remove('over');
    el.ondrop = e => { e.preventDefault(); el.classList.remove('over'); if (e.dataTransfer.files[0]) handlePhotoFile(e.dataTransfer.files[0]); };
  });

  function toSheetPt(cx, cy) {
    const r = canvas.getBoundingClientRect();
    const d = sheetDims(currentMode, cfg().orientation);
    const nx = (cx - r.left) / r.width, ny = (cy - r.top) / r.height;
    return cfg().orientation === 'portrait' ? { x: nx * d.pw, y: ny * d.ph } : { x: d.pw - ny * d.pw, y: nx * d.ph };
  }
  canvas.onpointerdown = e => {
    const c = cfg();
    if (currentMode !== '3x4_cal' || !c.showMiniPhoto) return;
    const pt = toSheetPt(e.clientX, e.clientY), m = geom().mini;
    if (pt.x >= m.x && pt.x <= m.x + m.w && pt.y >= m.y && pt.y <= m.y + m.h) {
      dragging = true; dragOffX = pt.x - m.x; dragOffY = pt.y - m.y; canvas.setPointerCapture(e.pointerId);
    }
  };
  canvas.onpointermove = e => {
    if (!dragging) return;
    const pt = toSheetPt(e.clientX, e.clientY);
    const c = cfg();
    c.miniXCm = Number(((pt.x - dragOffX) / PPCM).toFixed(2));
    c.miniYCm = Number(((pt.y - dragOffY) / PPCM).toFixed(2));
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
    const prefix = currentMode === '5x5' ? '5x5_10x15' : currentMode === '5x7' ? '5x7_10x15' : currentMode === 'polaroid' ? 'polaroid_9x12' : '3x4_calendario';
    const name = prefix + '_' + d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + '_' + p(d.getHours()) + '-' + p(d.getMinutes()) + '.jpg';
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    $('footerExport').textContent = 'Exportado: ' + name + ' (' + (blob.size / 1048576).toFixed(2).replace('.', ',') + ' MB)';
    toast('JPEG 300 ppcm exportado!');
  }
  $('btnExport').onclick = doExport;
  window.addEventListener('keydown', e => {
    if ($('cropModal').classList.contains('open')) {
      if (e.key === 'Escape') closeCropModal();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && (e.key === 'Enter' || e.key.toLowerCase() === 's')) {
      e.preventDefault(); doExport();
    }
  });

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => renderSheet(canvas, false));
  }
  if (configs.polaroid && configs.polaroid.polaroidFont && !PRELOADED_GFONTS.has(String(configs.polaroid.polaroidFont).toLowerCase())) {
    loadGoogleFontDynamic(configs.polaroid.polaroidFont).then(() => renderSheet(canvas, false));
  }

  const savedCal = localStorage.getItem(KEYS.CAL) || INITIAL_CUSTOM_CAL_URI;
  const savedCalName = localStorage.getItem(KEYS.CAL_NAME) || INITIAL_CUSTOM_CAL_NAME;
  if (savedCal) {
    loadImgFromDataUrl(savedCal, img => {
      calendarImg = img; isCustomCal = true; customCalName = savedCalName || 'Calendário salvo';
      configs['3x4_cal'].calNaturalAspect = img.naturalWidth / img.naturalHeight; syncUi();
    });
  } else if (DEFAULT_CAL_URI) {
    loadImgFromDataUrl(DEFAULT_CAL_URI, img => {
      calendarImg = img; isCustomCal = false;
      configs['3x4_cal'].calNaturalAspect = img.naturalWidth / img.naturalHeight; syncUi();
    });
  }
  syncUi();
})();
</script>
</body>
</html>`;
}
