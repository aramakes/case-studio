import '@fontsource/bagel-fat-one/latin-400.css';
import '@fontsource/baloo-2/latin-400.css';
import '@fontsource/baloo-2/latin-600.css';
import '@fontsource/baloo-2/latin-700.css';
import '@fontsource/baloo-2/latin-800.css';
import '@fontsource/dm-mono/latin-400.css';
import '@fontsource/dm-mono/latin-500.css';
import './style.css';
import { getPlayer, recordPlay } from '../kit/profile.ts';
import { dryerR, hexToHsl, stSize } from './color.ts';
import {
  BASES,
  H,
  HOLE,
  KEY,
  P,
  RC,
  S,
  ST_MAX,
  STICKERS,
  SWATCHES,
  TOOLS,
  W,
  type BaseKey,
  type ToolId,
} from './constants.ts';

interface StickerItem {
  e: string;
  x: number;
  y: number;
  s: number;
  r: number;
}

interface Drip {
  x: number;
  y: number;
  v: number;
  w: number;
  c: string;
  life: number;
  done?: boolean;
}

interface AirParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
}

interface Bristle {
  dx: number;
  dy: number;
  w: number;
  a: number;
}

interface UndoSnapshot {
  d: ImageData;
  w: ImageData;
  st: string;
  base: BaseKey;
}

interface DesignRecord {
  id: string;
  name: string;
  updated: number;
  base: BaseKey;
  stickers: StickerItem[];
  dry: Blob;
  wet: Blob;
  thumb: string;
}

interface ActiveSound {
  src: AudioBufferSourceNode;
  g: GainNode;
  osc: OscillatorNode | null;
}

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = <T extends HTMLElement = HTMLElement>(id: string): T =>
  document.getElementById(id) as T;

const cv = $<HTMLCanvasElement>('stage');
const ctx = cv.getContext('2d')!;
cv.width = (W + 2 * P) * S;
cv.height = (H + 2 * P) * S;

function layer(): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = W * S;
  c.height = H * S;
  const x = c.getContext('2d')!;
  x.setTransform(S, 0, 0, S, 0, 0);
  return [c, x];
}

const [dry, dctx] = layer();
const [wet, wctx] = layer();
const [fx, fxctx] = layer();

function casePath(c: CanvasRenderingContext2D): void {
  c.beginPath();
  c.roundRect(0, 0, W, H, RC);
}

function paintClip(c: CanvasRenderingContext2D): void {
  c.beginPath();
  c.roundRect(0, 0, W, H, RC);
  c.roundRect(HOLE.x, HOLE.y, HOLE.w, HOLE.h, HOLE.r);
  c.clip('evenodd');
}

paintClip(dctx);
paintClip(wctx);

// Low-res sampler for wetness
const SW = 36;
const SH = 74;
const samp = document.createElement('canvas');
samp.width = SW;
samp.height = SH;
const sctx = samp.getContext('2d', { willReadFrequently: true })!;
sctx.save();
sctx.scale(SW / W, SH / H);
paintClip(sctx);
sctx.fillStyle = '#000';
sctx.fillRect(0, 0, W, H);
sctx.restore();
const mask = sctx.getImageData(0, 0, SW, SH).data;
let caseCells = 0;
const inCase = new Uint8Array(SW * SH);
for (let i = 0; i < SW * SH; i++) {
  if (mask[i * 4 + 3] > 128) {
    inCase[i] = 1;
    caseCells++;
  }
}

/* ---------- state ---------- */
let tool: ToolId = 'spray';
let color = '#ff1f4b';
let rainbow = false;
let hue = 0;
let size = 30;
let baseKey: BaseKey = 'lilac';
let stickers: StickerItem[] = [];
let selected: StickerItem | null = null;
let currentSticker = '⭐';
let drag: { dx: number; dy: number } | null = null;
let drips: Drip[] = [];
let air: AirParticle[] = [];
let wetPct = 0;
let show = false;
let soundOn = true;
let played = false;

const ptr = { x: -999, y: -999, in: false, down: false, px: 0, py: 0 };
let lastSpray: { x: number; y: number } | null = null;
let bristles: Bristle[] = [];
let load = 1;
let lastSample = 0;

function curColor(): string {
  if (rainbow) {
    hue = (hue + 2) % 360;
    return `hsl(${hue} 95% 58%)`;
  }
  return color;
}

/* ---------- UI build ---------- */
const rail = $('rail');
for (const t of TOOLS) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'tool';
  b.dataset.tool = t.id;
  b.title = `${t.name} (${t.key.toUpperCase()})`;
  b.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${t.icon}</svg>${t.name}`;
  b.onclick = () => setTool(t.id, true);
  rail.appendChild(b);
}

const swWrap = $('swatches');
for (const c of SWATCHES) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'sw';
  if (c === 'RAINBOW') {
    b.classList.add('rainbow');
    b.setAttribute('aria-label', 'Rainbow');
    b.title = 'Rainbow';
  } else {
    b.style.background = c;
    b.setAttribute('aria-label', c);
  }
  b.dataset.c = c;
  b.onclick = () => pickColor(c);
  swWrap.appendChild(b);
}

$<HTMLInputElement>('customColor').addEventListener('input', (e) => {
  pickColor((e.target as HTMLInputElement).value, true);
});

const stWrap = $('stickers');
for (const e of STICKERS) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'st';
  b.textContent = e;
  b.dataset.e = e;
  b.onclick = () => {
    currentSticker = e;
    setTool('sticker');
    toast('Tap the case to stick it on');
    syncUI();
  };
  stWrap.appendChild(b);
}

const baseWrap = $('bases');
for (const [k, [label, c]] of Object.entries(BASES) as [BaseKey, readonly [string, string]][]) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'base';
  b.dataset.k = k;
  b.innerHTML = `<i style="background:${k === 'clear' ? 'linear-gradient(135deg,#f4f7f9,#c4ccd3)' : c}"></i>${label}`;
  b.onclick = () => {
    if (baseKey === k) return;
    pushUndo();
    baseKey = k;
    syncUI();
    scheduleSave();
  };
  baseWrap.appendChild(b);
}

let lastPaintTool: ToolId = 'spray';

function pickColor(c: string, custom = false): void {
  if (c === 'RAINBOW') {
    rainbow = true;
  } else {
    rainbow = false;
    color = c;
  }
  if (!custom && c !== 'RAINBOW') {
    $<HTMLInputElement>('customColor').value = c;
  }
  if (tool === 'eraser' || tool === 'dryer' || tool === 'sticker') {
    setTool(lastPaintTool);
  }
  syncUI();
}

function setTool(id: ToolId, announce = false): void {
  tool = id;
  if (id === 'spray' || id === 'brush' || id === 'pen' || id === 'glitter') {
    lastPaintTool = id;
  }
  if (id !== 'sticker') selected = null;
  if (announce) {
    const found = TOOLS.find((t) => t.id === id);
    if (found) toast(found.hint);
  }
  syncUI();
}

function syncUI(): void {
  rail.querySelectorAll<HTMLButtonElement>('.tool').forEach((b) => {
    b.setAttribute('aria-pressed', String(b.dataset.tool === tool));
  });
  swWrap.querySelectorAll<HTMLButtonElement>('.sw').forEach((b) => {
    b.setAttribute('aria-pressed', String(rainbow ? b.dataset.c === 'RAINBOW' : b.dataset.c === color));
  });
  stWrap.querySelectorAll<HTMLButtonElement>('.st').forEach((b) => {
    b.setAttribute('aria-pressed', String(tool === 'sticker' && b.dataset.e === currentSticker));
  });
  baseWrap.querySelectorAll<HTMLButtonElement>('.base').forEach((b) => {
    b.setAttribute('aria-pressed', String(b.dataset.k === baseKey));
  });
  const activeTool = TOOLS.find((t) => t.id === tool);
  if (activeTool) $('sizeLabel').textContent = activeTool.size;
  $('selSection').hidden = !selected;
  $<HTMLButtonElement>('undoBtn').disabled = !undoStack.length;
  const d = Math.max(4, Math.min(48, size * (tool === 'pen' ? 0.25 : tool === 'spray' ? 0.9 : 0.6)));
  const dot = $('sizeDot');
  dot.style.width = `${d}px`;
  dot.style.height = `${d}px`;
  dot.style.background = rainbow
    ? 'conic-gradient(#ff1f4b,#ffc400,#4cd964,#2fa8ff,#9b4dff,#ff4fd8,#ff1f4b)'
    : color;
  dot.style.boxShadow = 'inset 0 0 0 1px rgba(0,0,0,.2)';
}

$<HTMLInputElement>('size').addEventListener('input', (e) => {
  size = Number((e.target as HTMLInputElement).value);
  if (tool === 'sticker' && selected) {
    selected.s = stSize(size);
    scheduleSave();
  }
  syncUI();
});

let toastT: ReturnType<typeof setTimeout> | undefined;
function toast(msg: string): void {
  const t = $('toast');
  t.textContent = msg;
  t.classList.add('on');
  clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove('on'), 2600);
}

/* ---------- undo ---------- */
const undoStack: UndoSnapshot[] = [];

function pushUndo(): void {
  undoStack.push({
    d: dctx.getImageData(0, 0, dry.width, dry.height),
    w: wctx.getImageData(0, 0, wet.width, wet.height),
    st: JSON.stringify(stickers),
    base: baseKey,
  });
  if (undoStack.length > 12) undoStack.shift();
  $<HTMLButtonElement>('undoBtn').disabled = false;
}

function undo(): void {
  const s = undoStack.pop();
  if (!s) return;
  dctx.putImageData(s.d, 0, 0);
  wctx.putImageData(s.w, 0, 0);
  stickers = JSON.parse(s.st) as StickerItem[];
  baseKey = s.base;
  selected = null;
  drips = [];
  syncUI();
  scheduleSave();
  sample();
}

$('undoBtn').onclick = undo;
$('newBtn').onclick = () => {
  pushUndo();
  dctx.clearRect(0, 0, W, H);
  wctx.clearRect(0, 0, W, H);
  stickers = [];
  selected = null;
  drips = [];
  $('exampleNote').hidden = true;
  currentId = null;
  currentName = '';
  updateDesignLbl();
  syncUI();
  scheduleSave();
  sample();
  toast('Fresh case! Undo brings the old one back.');
};

/* ---------- painting ---------- */
function sprayDots(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  col: string,
  n: number
): void {
  c.fillStyle = col;
  c.globalAlpha = 0.6;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.2832;
    const over = Math.random() < 0.04;
    const d = r * (over ? 1 + Math.random() * 0.5 : Math.pow(Math.random(), 0.75));
    const s = over ? 1.6 + Math.random() * 1.4 : 0.5 + Math.random() * 1.3;
    c.fillRect(x + Math.cos(a) * d - s / 2, y + Math.sin(a) * d - s / 2, s, s);
  }
  c.globalAlpha = 1;
}

function makeBristles(): void {
  const n = Math.max(8, Math.min(36, Math.round(size / 1.4)));
  bristles = [];
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.2832;
    const d = (Math.sqrt(Math.random()) * size) / 2;
    bristles.push({
      dx: Math.cos(a) * d,
      dy: Math.sin(a) * d,
      w: (size / n) * 1.9 + Math.random() * 1.2,
      a: 0.35 + Math.random() * 0.5,
    });
  }
  load = 1;
}

function brushSeg(x0: number, y0: number, x1: number, y1: number): void {
  const d = Math.hypot(x1 - x0, y1 - y0);
  if (d < 0.3) return;
  load = Math.max(0.22, load - d / 1500);
  const col = curColor();
  wctx.lineCap = 'round';
  wctx.strokeStyle = col;
  for (const b of bristles) {
    wctx.globalAlpha = b.a * load * (Math.random() < 0.08 * (1 - load) ? 0 : 1);
    wctx.lineWidth = b.w;
    wctx.beginPath();
    wctx.moveTo(x0 + b.dx, y0 + b.dy);
    wctx.lineTo(x1 + b.dx, y1 + b.dy);
    wctx.stroke();
  }
  wctx.globalAlpha = 1;
}

function penSeg(x0: number, y0: number, x1: number, y1: number): void {
  dctx.lineCap = dctx.lineJoin = 'round';
  dctx.strokeStyle = curColor();
  dctx.lineWidth = Math.max(1.5, size / 5);
  dctx.beginPath();
  dctx.moveTo(x0, y0);
  dctx.lineTo(x1 + 0.01, y1);
  dctx.stroke();
}

function glitterSeg(x0: number, y0: number, x1: number, y1: number): void {
  const d = Math.hypot(x1 - x0, y1 - y0);
  const n = Math.max(1, Math.round(d / 2));
  let h: number;
  let s: number;
  let l: number;
  if (rainbow) {
    hue = (hue + 3) % 360;
    [h, s, l] = [hue, 95, 58];
  } else {
    [h, s, l] = hexToHsl(color);
  }
  for (let i = 0; i < n; i++) {
    const t = i / n;
    const cx = x0 + (x1 - x0) * t;
    const cy = y0 + (y1 - y0) * t;
    for (let k = 0; k < 4; k++) {
      const a = Math.random() * 6.2832;
      const rr = (Math.sqrt(Math.random()) * size) / 2;
      const x = cx + Math.cos(a) * rr;
      const y = cy + Math.sin(a) * rr;
      const L = Math.max(10, Math.min(94, l + (Math.random() - 0.5) * 55));
      wctx.fillStyle = `hsl(${h} ${Math.max(s, 35)}% ${L}%)`;
      const z = 0.8 + Math.random() * 1.9;
      wctx.fillRect(x - z / 2, y - z / 2, z, z);
      if (Math.random() < 0.025) sparkle(wctx, x, y, 3 + Math.random() * 4);
    }
  }
}

function sparkle(c: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  c.strokeStyle = '#fff';
  c.lineWidth = 0.9;
  c.globalAlpha = 0.95;
  c.beginPath();
  c.moveTo(x - r, y);
  c.lineTo(x + r, y);
  c.moveTo(x, y - r);
  c.lineTo(x, y + r);
  c.stroke();
  c.globalAlpha = 1;
}

function eraseSeg(x0: number, y0: number, x1: number, y1: number): void {
  for (const c of [dctx, wctx]) {
    c.save();
    c.globalCompositeOperation = 'destination-out';
    c.lineCap = 'round';
    c.lineWidth = size;
    c.beginPath();
    c.moveTo(x0, y0);
    c.lineTo(x1 + 0.01, y1);
    c.stroke();
    c.restore();
  }
}

const patch = document.createElement('canvas');
patch.width = patch.height = 200;
const pctx = patch.getContext('2d')!;

function smudgeSeg(x0: number, y0: number, x1: number, y1: number): void {
  const r = Math.max(4, size / 2);
  const d = Math.hypot(x1 - x0, y1 - y0);
  const steps = Math.max(1, Math.ceil(d / (r * 0.25)));
  const ps = r * 2 * S;
  let fx0 = x0;
  let fy0 = y0;
  for (let i = 1; i <= steps; i++) {
    const tx = x0 + ((x1 - x0) * i) / steps;
    const ty = y0 + ((y1 - y0) * i) / steps;
    for (const [lc, lx] of [
      [dry, dctx],
      [wet, wctx],
    ] as const) {
      pctx.globalCompositeOperation = 'copy';
      pctx.drawImage(lc, (fx0 - r) * S, (fy0 - r) * S, ps, ps, 0, 0, ps, ps);
      pctx.globalCompositeOperation = 'destination-in';
      const g = pctx.createRadialGradient(ps / 2, ps / 2, 0, ps / 2, ps / 2, ps / 2);
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(0.6, 'rgba(0,0,0,.6)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      pctx.fillStyle = g;
      pctx.fillRect(0, 0, ps, ps);
      lx.globalAlpha = 0.55;
      lx.drawImage(patch, 0, 0, ps, ps, tx - r, ty - r, r * 2, r * 2);
      lx.globalAlpha = 1;
    }
    fx0 = tx;
    fy0 = ty;
  }
}

function dryAt(x: number, y: number): void {
  const R = dryerR(size);
  dctx.save();
  dctx.beginPath();
  dctx.arc(x, y, R, 0, 6.2832);
  dctx.clip();
  dctx.globalAlpha = 0.2;
  dctx.drawImage(wet, 0, 0, W, H);
  dctx.restore();

  wctx.save();
  wctx.beginPath();
  wctx.arc(x, y, R, 0, 6.2832);
  wctx.clip();
  wctx.globalCompositeOperation = 'destination-out';
  wctx.globalAlpha = 0.2;
  wctx.fillRect(x - R, y - R, R * 2, R * 2);
  wctx.restore();

  drips = drips.filter((d) => Math.hypot(d.x - x, d.y - y) > R);
  const n = dryerPose(x, y);
  for (let i = 0; i < 3; i++) {
    const tx = x + (Math.random() - 0.5) * R * 1.4;
    const ty = y + (Math.random() - 0.5) * R * 1.4;
    const dx = tx - n.nx;
    const dy = ty - n.ny;
    const L = Math.hypot(dx, dy);
    air.push({ x: n.nx, y: n.ny, vx: (dx / L) * 7, vy: (dy / L) * 7, life: L / 7 });
  }
}

/* ---------- drips + wetness ---------- */
function sample(): void {
  sctx.clearRect(0, 0, SW, SH);
  sctx.drawImage(wet, 0, 0, SW, SH);
  const d = sctx.getImageData(0, 0, SW, SH).data;
  let wetCells = 0;
  for (let i = 0; i < SW * SH; i++) {
    if (!inCase[i]) continue;
    if (d[i * 4 + 3] > 14) wetCells++;
  }
  wetPct = wetCells / caseCells;
  const chip = $('wetChip');
  if (wetPct > 0.004) {
    chip.classList.add('wet');
    $('wetText').textContent = `Wet paint ${Math.max(1, Math.round(wetPct * 100))}% · use the dryer`;
  } else {
    chip.classList.remove('wet');
    $('wetText').textContent = 'All dry';
  }
}

let hadDrips = false;
function updateDrips(): void {
  for (const d of drips) {
    const ny = d.y + d.v;
    wctx.fillStyle = d.c;
    wctx.fillRect(d.x - d.w / 2, d.y, d.w, ny - d.y);
    wctx.beginPath();
    wctx.arc(d.x, ny, d.w / 2, 0, 6.2832);
    wctx.fill();
    d.y = ny;
    d.x += (Math.random() - 0.5) * 0.12;
    d.life -= d.v;
    d.v *= 0.994;
    d.w *= 0.9987;
    if (d.life <= 0 || d.v < 0.08 || d.y > H) {
      wctx.beginPath();
      wctx.arc(d.x, d.y + 1, d.w * 0.8, 0, 6.2832);
      wctx.fill();
      d.done = true;
    }
  }
  drips = drips.filter((d) => !d.done);
  if (hadDrips && !drips.length) scheduleSave();
  hadDrips = drips.length > 0;
}

function updateAir(): void {
  for (const a of air) {
    a.x += a.vx;
    a.y += a.vy;
    a.life--;
  }
  air = air.filter((a) => a.life > 0);
}

/* ---------- stickers ---------- */
const stCache = new Map<string, HTMLCanvasElement>();

function stickerImg(e: string): HTMLCanvasElement {
  const cached = stCache.get(e);
  if (cached) return cached;
  const N = 512;
  const mk = (): HTMLCanvasElement => {
    const c = document.createElement('canvas');
    c.width = c.height = N;
    return c;
  };
  const em = mk();
  const ex = em.getContext('2d')!;
  ex.font = '300px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
  ex.textAlign = 'center';
  ex.textBaseline = 'middle';
  ex.fillText(e, N / 2, N / 2 + 16);
  const fin = mk();
  const fx2 = fin.getContext('2d')!;
  fx2.shadowColor = 'rgba(0,0,0,.28)';
  fx2.shadowBlur = 20;
  fx2.shadowOffsetY = 10;
  fx2.drawImage(em, 0, 0);
  stCache.set(e, fin);
  return fin;
}

function hitSticker(x: number, y: number): StickerItem | null {
  for (let i = stickers.length - 1; i >= 0; i--) {
    const s = stickers[i];
    if (Math.hypot(s.x - x, s.y - y) < s.s * 0.42) return s;
  }
  return null;
}

function drawSticker(c: CanvasRenderingContext2D, s: StickerItem, alpha = 1): void {
  c.save();
  c.globalAlpha = alpha;
  c.translate(s.x, s.y);
  c.rotate(s.r);
  c.drawImage(stickerImg(s.e), -s.s / 2, -s.s / 2, s.s, s.s);
  c.restore();
}

function editSel(fn: (s: StickerItem) => void): void {
  if (!selected) return;
  pushUndo();
  fn(selected);
  scheduleSave();
  syncUI();
}

$('stSmaller').onclick = () => editSel((s) => { s.s = Math.max(30, s.s / 1.2); });
$('stBigger').onclick = () => editSel((s) => { s.s = Math.min(ST_MAX, s.s * 1.2); });
$('stLeft').onclick = () => editSel((s) => { s.r -= 0.26; });
$('stRight').onclick = () => editSel((s) => { s.r += 0.26; });
$('stDelete').onclick = () => editSel((s) => {
  stickers = stickers.filter((t) => t !== s);
  selected = null;
});

/* ---------- pointer ---------- */
function pos(e: PointerEvent): void {
  const b = cv.getBoundingClientRect();
  ptr.x = ((e.clientX - b.left) / b.width) * (W + 2 * P) - P;
  ptr.y = ((e.clientY - b.top) / b.height) * (H + 2 * P) - P;
  ptr.in = true;
}

cv.addEventListener('pointerdown', (e) => {
  if (show) return;
  if (!played) {
    played = true;
    void recordPlay('case_studio').catch(() => undefined);
  }
  initAudio();
  cv.setPointerCapture(e.pointerId);
  pos(e);
  ptr.down = true;
  ptr.px = ptr.x;
  ptr.py = ptr.y;
  const { x, y } = ptr;
  switch (tool) {
    case 'spray':
      pushUndo();
      lastSpray = null;
      startSound('spray');
      break;
    case 'brush':
      pushUndo();
      makeBristles();
      brushSeg(x, y, x + 0.5, y + 0.5);
      break;
    case 'pen':
      pushUndo();
      penSeg(x, y, x, y);
      break;
    case 'glitter':
      pushUndo();
      glitterSeg(x, y, x, y);
      break;
    case 'eraser':
      pushUndo();
      eraseSeg(x, y, x, y);
      break;
    case 'blend':
      pushUndo();
      break;
    case 'dryer':
      pushUndo();
      startSound('dryer');
      break;
    case 'sticker': {
      const hit = hitSticker(x, y);
      if (hit) {
        pushUndo();
        selected = hit;
        drag = { dx: hit.x - x, dy: hit.y - y };
        stickers = stickers.filter((s) => s !== hit);
        stickers.push(hit);
      } else if (x > 0 && x < W && y > 0 && y < H) {
        pushUndo();
        const s: StickerItem = {
          e: currentSticker,
          x,
          y,
          s: stSize(size),
          r: (Math.random() - 0.5) * 0.5,
        };
        stickers.push(s);
        selected = s;
        drag = { dx: 0, dy: 0 };
        pop();
      } else {
        selected = null;
      }
      syncUI();
      break;
    }
  }
});

cv.addEventListener('pointermove', (e) => {
  pos(e);
  if (show) {
    tilt(e);
    return;
  }
  if (!ptr.down) return;
  const { x, y, px, py } = ptr;
  if (tool === 'brush') brushSeg(px, py, x, y);
  else if (tool === 'pen') penSeg(px, py, x, y);
  else if (tool === 'glitter') glitterSeg(px, py, x, y);
  else if (tool === 'eraser') eraseSeg(px, py, x, y);
  else if (tool === 'blend') smudgeSeg(px, py, x, y);
  else if (tool === 'sticker' && drag && selected) {
    selected.x = x + drag.dx;
    selected.y = y + drag.dy;
  }
  ptr.px = x;
  ptr.py = y;
});

function endStroke(): void {
  if (!ptr.down) return;
  ptr.down = false;
  drag = null;
  stopSound();
  scheduleSave();
  sample();
}

cv.addEventListener('pointerup', endStroke);
cv.addEventListener('pointercancel', endStroke);
cv.addEventListener('pointerleave', () => {
  if (!ptr.down) ptr.in = false;
});
cv.addEventListener(
  'wheel',
  (e) => {
    if (tool !== 'sticker' || !selected || show) return;
    e.preventDefault();
    selected.s = Math.max(30, Math.min(ST_MAX, selected.s * (e.deltaY < 0 ? 1.08 : 1 / 1.08)));
    scheduleSave();
  },
  { passive: false }
);

addEventListener('keydown', (e) => {
  if (!$('sheet').hidden) {
    if (e.key === 'Escape') closeSheet();
    return;
  }
  if ((e.target as HTMLElement | null)?.tagName === 'INPUT') return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
    e.preventDefault();
    undo();
    return;
  }
  if ((e.key === 'Delete' || e.key === 'Backspace') && selected) {
    e.preventDefault();
    $('stDelete').click();
    return;
  }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const t = TOOLS.find((item) => item.key === e.key.toLowerCase());
  if (t && !show) setTool(t.id, true);
});

$('wetChip').onclick = () => {
  if (!show) setTool('dryer', true);
};

/* ---------- show off ---------- */
const mat = $('mat');
function tilt(e: PointerEvent): void {
  if (reduceMotion) return;
  const b = mat.getBoundingClientRect();
  const rx = ((e.clientY - b.top) / b.height - 0.5) * -14;
  const ry = ((e.clientX - b.left) / b.width - 0.5) * 26;
  cv.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`;
}
mat.addEventListener('pointermove', (e) => {
  if (show) tilt(e);
});
$('showBtn').onclick = () => {
  show = !show;
  selected = null;
  ptr.in = false;
  $('app').classList.toggle('show', show);
  $('showLbl').textContent = show ? 'Back to designing' : 'Show off';
  if (!show) cv.style.transform = '';
  else if (!reduceMotion) cv.style.transform = 'rotateY(-14deg) rotateX(4deg)';
  syncUI();
};

/* ---------- sound ---------- */
let ac: AudioContext | null = null;
let noise: AudioBuffer | null = null;
let cur: ActiveSound | null = null;

function initAudio(): void {
  if (ac) {
    if (ac.state === 'suspended') void ac.resume();
    return;
  }
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ac = new AudioCtx();
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  } catch {
    ac = null;
  }
}

function startSound(kind: 'spray' | 'dryer'): void {
  if (!soundOn || !ac || !noise) return;
  stopSound();
  const src = ac.createBufferSource();
  src.buffer = noise;
  src.loop = true;
  const f = ac.createBiquadFilter();
  const g = ac.createGain();
  g.gain.value = 0;
  let osc: OscillatorNode | null = null;
  let target: number;
  if (kind === 'spray') {
    f.type = 'highpass';
    f.frequency.value = 3800;
    target = 0.1;
  } else {
    f.type = 'lowpass';
    f.frequency.value = 1300;
    target = 0.22;
    osc = ac.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = 190;
    const og = ac.createGain();
    og.gain.value = 0.02;
    osc.connect(og).connect(g);
    osc.start();
  }
  src.connect(f).connect(g).connect(ac.destination);
  g.gain.setTargetAtTime(target, ac.currentTime, 0.04);
  src.start();
  cur = { src, g, osc };
}

function stopSound(): void {
  if (!cur || !ac) return;
  const c = cur;
  cur = null;
  c.g.gain.setTargetAtTime(0, ac.currentTime, 0.05);
  setTimeout(() => {
    try {
      c.src.stop();
      if (c.osc) c.osc.stop();
    } catch {
      // ignore already-stopped nodes
    }
  }, 300);
}

function pop(): void {
  if (!soundOn || !ac) return;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.frequency.setValueAtTime(520, ac.currentTime);
  o.frequency.exponentialRampToValueAtTime(980, ac.currentTime + 0.08);
  g.gain.setValueAtTime(0.12, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.15);
  o.connect(g).connect(ac.destination);
  o.start();
  o.stop(ac.currentTime + 0.16);
}

$('soundBtn').onclick = () => {
  soundOn = !soundOn;
  $('soundBtn').setAttribute('aria-pressed', String(soundOn));
  $('soundWaves').style.display = soundOn ? '' : 'none';
  if (!soundOn) stopSound();
  toast(soundOn ? 'Sound on' : 'Sound off');
};

/* ---------- render ---------- */
function dryerPose(x: number, y: number): { bx: number; by: number; ang: number; nx: number; ny: number } {
  const side = x > W * 0.55 ? -1 : 1;
  const bx = x + side * 92;
  const by = y - 78;
  const ang = Math.atan2(y - by, x - bx);
  return { bx, by, ang, nx: bx + Math.cos(ang) * 50, ny: by + Math.sin(ang) * 50 };
}

function drawDryer(x: number, y: number, blowing: boolean, t: number): void {
  const { bx, by, ang } = dryerPose(x, y);
  const R = dryerR(size);
  ctx.save();
  ctx.setLineDash([5, 6]);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(255,255,255,.7)';
  ctx.beginPath();
  ctx.arc(x, y, R, 0, 6.2832);
  ctx.stroke();
  ctx.setLineDash([]);
  for (const a of air) {
    ctx.strokeStyle = `rgba(220,240,255,${Math.min(0.8, a.life / 10)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(a.x - a.vx * 2.2, a.y - a.vy * 2.2);
    ctx.stroke();
  }
  const j = blowing ? (Math.random() - 0.5) * 1.4 : 0;
  ctx.translate(bx + j, by + j);
  ctx.rotate(ang);
  if (Math.cos(ang) < 0) ctx.scale(1, -1);
  ctx.shadowColor = 'rgba(0,0,0,.35)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 6;
  // handle
  ctx.fillStyle = '#e02f6c';
  ctx.beginPath();
  ctx.roundRect(-22, 8, 22, 66, 9);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = '#fff';
  ctx.globalAlpha = 0.9;
  ctx.beginPath();
  ctx.roundRect(-16, 30, 10, 14, 3);
  ctx.fill();
  ctx.globalAlpha = 1;
  // nozzle + barrel
  ctx.fillStyle = '#5d5a66';
  ctx.beginPath();
  ctx.roundRect(28, -13, 24, 26, 4);
  ctx.fill();
  const g = ctx.createLinearGradient(0, -30, 0, 30);
  g.addColorStop(0, '#ff8ab4');
  g.addColorStop(1, '#f2457f');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(-14, -20, 46, 40, 12);
  ctx.fill();
  // back housing
  ctx.beginPath();
  ctx.arc(-14, 0, 32, 0, 6.2832);
  ctx.fill();
  ctx.fillStyle = '#3b3842';
  ctx.beginPath();
  ctx.arc(-14, 0, 19, 0, 6.2832);
  ctx.fill();
  ctx.save();
  ctx.translate(-14, 0);
  if (blowing) ctx.rotate(t / 40);
  ctx.strokeStyle = '#8f8a99';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(15, 4);
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,.45)';
  ctx.beginPath();
  ctx.ellipse(6, -12, 18, 4, 0, 0, 6.2832);
  ctx.fill();
  ctx.restore();
}

function drawCamera(): void {
  const { x, y, w, h, r } = HOLE;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.clip();
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, '#41444c');
  g.addColorStop(1, '#1b1c20');
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  for (const [lx, ly] of [
    [44, 46],
    [44, 112],
    [106, 79],
  ] as const) {
    const cx = x + lx;
    const cy = y + ly;
    ctx.fillStyle = '#0c0c0f';
    ctx.beginPath();
    ctx.arc(cx, cy, 27, 0, 6.2832);
    ctx.fill();
    ctx.strokeStyle = '#6a6e76';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    const lg = ctx.createRadialGradient(cx - 5, cy - 5, 2, cx, cy, 17);
    lg.addColorStop(0, '#3f4f86');
    lg.addColorStop(0.6, '#141a33');
    lg.addColorStop(1, '#050608');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(cx, cy, 17, 0, 6.2832);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    ctx.beginPath();
    ctx.arc(cx - 6, cy - 6, 3.5, 0, 6.2832);
    ctx.fill();
  }
  ctx.fillStyle = '#f3e7c4';
  ctx.beginPath();
  ctx.arc(x + 110, y + 30, 8, 0, 6.2832);
  ctx.fill();
  ctx.fillStyle = '#0c0c0f';
  ctx.beginPath();
  ctx.arc(x + 110, y + 128, 6, 0, 6.2832);
  ctx.fill();
  ctx.restore();
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(0,0,0,.3)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.stroke();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(255,255,255,.4)';
  ctx.beginPath();
  ctx.roundRect(x - 2.5, y - 2.5, w + 5, h + 5, r + 2.5);
  ctx.stroke();
}

function render(t: number): void {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, cv.width, cv.height);
  ctx.setTransform(S, 0, 0, S, P * S, P * S);
  // side buttons covers
  ctx.fillStyle = BASES[baseKey][1];
  ctx.beginPath();
  ctx.roundRect(W - 4, 170, 9, 90, 4);
  ctx.roundRect(-5, 150, 9, 50, 4);
  ctx.roundRect(-5, 215, 9, 50, 4);
  ctx.fill();
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.38)';
  ctx.shadowBlur = 34;
  ctx.shadowOffsetY = 16;
  casePath(ctx);
  ctx.fillStyle = BASES[baseKey][1];
  ctx.fill();
  ctx.restore();
  ctx.save();
  paintClip(ctx);
  if (baseKey === 'clear') {
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#eef2f5');
    g.addColorStop(0.5, '#cfd6dc');
    g.addColorStop(1, '#e6ebef');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }
  ctx.drawImage(dry, 0, 0, W, H);
  if (wetPct > 0.0005 || drips.length) {
    fxctx.save();
    fxctx.setTransform(1, 0, 0, 1, 0, 0);
    fxctx.globalCompositeOperation = 'copy';
    fxctx.drawImage(wet, 0, 0);
    fxctx.globalCompositeOperation = 'source-atop';
    fxctx.setTransform(S, 0, 0, S, 0, 0);
    fxctx.fillStyle = 'rgba(255,255,255,.1)';
    fxctx.fillRect(0, 0, W, H);
    const span = W + H;
    const dd = reduceMotion ? span * 0.35 : (((t / 2600) % 1) * (span + 300) - 150);
    const k = 0.7071;
    const gl = fxctx.createLinearGradient((dd - 70) * k, (dd - 70) * k, (dd + 70) * k, (dd + 70) * k);
    gl.addColorStop(0, 'rgba(255,255,255,0)');
    gl.addColorStop(0.5, 'rgba(255,255,255,.42)');
    gl.addColorStop(1, 'rgba(255,255,255,0)');
    fxctx.fillStyle = gl;
    fxctx.fillRect(0, 0, W, H);
    fxctx.restore();
    ctx.drawImage(fx, 0, 0, W, H);
  }
  for (const s of stickers) drawSticker(ctx, s);
  ctx.restore();
  drawCamera();
  // rim
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(0,0,0,.2)';
  casePath(ctx);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255,255,255,.4)';
  ctx.beginPath();
  ctx.roundRect(4, 4, W - 8, H - 8, RC - 4);
  ctx.stroke();
  if (show) {
    const g = ctx.createLinearGradient(0, 0, W, H * 0.7);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.45, 'rgba(255,255,255,.18)');
    g.addColorStop(0.55, 'rgba(255,255,255,0)');
    ctx.save();
    casePath(ctx);
    ctx.clip();
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
    return;
  }
  if (selected) {
    ctx.save();
    ctx.setLineDash([6, 5]);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#ff3d7f';
    ctx.beginPath();
    ctx.arc(selected.x, selected.y, selected.s * 0.55, 0, 6.2832);
    ctx.stroke();
    ctx.restore();
  }
  if (!ptr.in) return;
  const { x, y } = ptr;
  if (tool === 'dryer') {
    drawDryer(x, y, ptr.down, t);
    return;
  }
  if (tool === 'sticker') {
    if (!ptr.down && !hitSticker(x, y)) {
      drawSticker(ctx, { e: currentSticker, x, y, s: stSize(size), r: 0 }, 0.55);
    }
    return;
  }
  const r = tool === 'spray' ? size * 1.1 : tool === 'pen' ? Math.max(1.5, size / 5) / 2 + 2 : size / 2;
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(0,0,0,.45)';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 6.2832);
  ctx.stroke();
  ctx.lineWidth = 1.3;
  ctx.strokeStyle = '#fff';
  ctx.stroke();
}

function loop(t: number): void {
  if (ptr.down && !show) {
    if (tool === 'spray') {
      const from = lastSpray || { x: ptr.x, y: ptr.y };
      const r = size * 1.1;
      const d = Math.hypot(ptr.x - from.x, ptr.y - from.y);
      const steps = Math.max(1, Math.ceil(d / (r * 0.4)));
      const c = curColor();
      const n = Math.round((30 + r * 1.7) / Math.sqrt(steps));
      for (let i = 1; i <= steps; i++) {
        sprayDots(
          wctx,
          from.x + ((ptr.x - from.x) * i) / steps,
          from.y + ((ptr.y - from.y) * i) / steps,
          r,
          c,
          n
        );
      }
      lastSpray = { x: ptr.x, y: ptr.y };
    } else if (tool === 'dryer') {
      dryAt(ptr.x, ptr.y);
    }
  }
  updateDrips();
  updateAir();
  if (t - lastSample > 350) {
    sample();
    lastSample = t;
  }
  render(t);
  requestAnimationFrame(loop);
}

/* ---------- sizing ---------- */
const ro = new ResizeObserver(() => {
  const b = mat.getBoundingClientRect();
  const aw = b.width - 28;
  const ah = b.height - 40;
  const A = (W + 2 * P) / (H + 2 * P);
  let w = aw;
  let h = aw / A;
  if (h > ah) {
    h = ah;
    w = ah * A;
  }
  cv.style.width = `${Math.max(100, w)}px`;
  cv.style.height = `${Math.max(100 / A, h)}px`;
});
ro.observe(mat);

/* ---------- my designs (IndexedDB, this browser only) ---------- */
let currentId: string | null = null;
let currentName = '';
let designs: DesignRecord[] = [];
let dbP: Promise<IDBDatabase> | null = null;

function db(): Promise<IDBDatabase> {
  if (!dbP) {
    dbP = new Promise((res, rej) => {
      try {
        const r = indexedDB.open('caseStudio', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('designs', { keyPath: 'id' });
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error);
      } catch (e) {
        rej(e);
      }
    });
  }
  return dbP;
}

async function store<T = unknown>(
  mode: IDBTransactionMode,
  fn: (s: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  const d = await db();
  return new Promise((res, rej) => {
    const tx = d.transaction('designs', mode);
    const req = fn(tx.objectStore('designs'));
    tx.oncomplete = () => res(req && req.result);
    tx.onerror = tx.onabort = () => rej(tx.error);
  });
}

const toBlob = (c: HTMLCanvasElement): Promise<Blob | null> =>
  new Promise((r) => c.toBlob(r, 'image/png'));

function thumbnail(): string {
  const keepIn = ptr.in;
  const keepSel = selected;
  ptr.in = false;
  selected = null;
  render(performance.now());
  ptr.in = keepIn;
  selected = keepSel;
  const t = document.createElement('canvas');
  t.width = 160;
  t.height = Math.round((160 * H) / W);
  t.getContext('2d')!.drawImage(cv, P * S, P * S, W * S, H * S, 0, 0, t.width, t.height);
  return t.toDataURL('image/png');
}

function updateDesignLbl(): void {
  $('modelLbl').textContent = currentName ? `Editing “${currentName}”` : '6.1″ phone case';
  $('saveSubmit').textContent = currentId ? 'Save changes' : 'Save this design';
  $('saveAsNew').hidden = !currentId;
}

async function saveDesign(asNew: boolean): Promise<void> {
  const designInput = $<HTMLInputElement>('designName');
  const name = (designInput.value.trim() || currentName || `Design ${designs.length + 1}`).slice(0, 40);
  const newId = crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const wasExisting = Boolean(currentId);
  const id = (!asNew && currentId) || newId;
  try {
    const [dryBlob, wetBlob] = await Promise.all([toBlob(dry), toBlob(wet)]);
    if (!dryBlob || !wetBlob) throw new Error('Failed to encode canvas');
    const rec: DesignRecord = {
      id,
      name,
      updated: Date.now(),
      base: baseKey,
      stickers: JSON.parse(JSON.stringify(stickers)) as StickerItem[],
      dry: dryBlob,
      wet: wetBlob,
      thumb: thumbnail(),
    };
    await store('readwrite', (s) => s.put(rec));
  } catch {
    toast("Couldn't save. This browser window is blocking storage.");
    return;
  }
  currentId = id;
  currentName = name;
  designInput.value = name;
  updateDesignLbl();
  scheduleSave();
  toast(`Saved “${name}”`);
  if (asNew || !wasExisting) {
    try {
      const player = await getPlayer();
      await recordPlay('case_studio', { coins: player.coins + 5 });
    } catch {
      // ignore shared coin storage errors
    }
  }
  await refreshList();
}

async function openDesign(id: string): Promise<void> {
  const rec = designs.find((d) => d.id === id);
  if (!rec) return;
  try {
    const [bd, bw] = await Promise.all([createImageBitmap(rec.dry), createImageBitmap(rec.wet)]);
    pushUndo();
    dctx.clearRect(0, 0, W, H);
    wctx.clearRect(0, 0, W, H);
    dctx.drawImage(bd, 0, 0, W, H);
    wctx.drawImage(bw, 0, 0, W, H);
  } catch {
    toast("Couldn't open that design.");
    return;
  }
  baseKey = rec.base in BASES ? rec.base : 'lilac';
  stickers = JSON.parse(JSON.stringify(rec.stickers || [])) as StickerItem[];
  selected = null;
  drips = [];
  currentId = rec.id;
  currentName = rec.name;
  $('exampleNote').hidden = true;
  updateDesignLbl();
  syncUI();
  scheduleSave();
  sample();
  closeSheet();
  toast(`Opened “${rec.name}”. Undo takes you back.`);
}

async function refreshList(): Promise<void> {
  try {
    designs = ((await store<DesignRecord[]>('readonly', (s) => s.getAll())) || []).slice();
  } catch {
    designs = [];
  }
  designs.sort((a, b) => b.updated - a.updated);
  const wrap = $('cards');
  wrap.innerHTML = '';
  if (!designs.length) {
    const p = document.createElement('p');
    p.className = 'empty';
    p.textContent = 'No saved designs yet. Give this one a name and press Save.';
    wrap.appendChild(p);
    return;
  }
  for (const d of designs) {
    const card = document.createElement('div');
    card.className = `card${d.id === currentId ? ' current' : ''}`;
    const th = document.createElement('button');
    th.type = 'button';
    th.className = 'thumb';
    th.setAttribute('aria-label', `Open ${d.name}`);
    const img = document.createElement('img');
    img.src = d.thumb;
    img.alt = '';
    th.appendChild(img);
    th.onclick = () => void openDesign(d.id);
    const b = document.createElement('b');
    b.textContent = d.name;
    const sm = document.createElement('small');
    sm.textContent =
      d.id === currentId
        ? 'Open now'
        : `Saved ${new Date(d.updated).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}`;
    const row = document.createElement('div');
    row.className = 'row';
    const op = document.createElement('button');
    op.type = 'button';
    op.className = 'btn';
    op.textContent = 'Open';
    op.onclick = () => void openDesign(d.id);
    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'btn';
    del.textContent = 'Delete';
    let armed: ReturnType<typeof setTimeout> | null = null;
    del.onclick = async () => {
      if (!armed) {
        del.textContent = 'Sure?';
        del.classList.add('sure');
        armed = setTimeout(() => {
          armed = null;
          del.textContent = 'Delete';
          del.classList.remove('sure');
        }, 3000);
        return;
      }
      clearTimeout(armed);
      try {
        await store('readwrite', (s) => s.delete(d.id));
      } catch {
        // ignore storage errors
      }
      if (d.id === currentId) {
        currentId = null;
        currentName = '';
        updateDesignLbl();
        scheduleSave();
      }
      toast(`Deleted “${d.name}”`);
      await refreshList();
    };
    row.append(op, del);
    card.append(th, b, sm, row);
    wrap.appendChild(card);
  }
}

function openSheet(): void {
  if (show) $('showBtn').click();
  $<HTMLInputElement>('designName').value = currentName;
  updateDesignLbl();
  $('sheet').hidden = false;
  void refreshList();
  setTimeout(() => $('designName').focus(), 30);
}

function closeSheet(): void {
  $('sheet').hidden = true;
}

$('designsBtn').onclick = openSheet;
$('saveBtn').onclick = () => {
  if (currentId) void saveDesign(false);
  else openSheet();
};
$('sheetClose').onclick = closeSheet;
$('sheet').addEventListener('pointerdown', (e) => {
  if ((e.target as HTMLElement).id === 'sheet') closeSheet();
});
$('saveForm').addEventListener('submit', (e) => {
  e.preventDefault();
  void saveDesign(false);
});
$('saveAsNew').onclick = () => void saveDesign(true);

/* ---------- save / load ---------- */
let saveT: ReturnType<typeof setTimeout> | undefined;
function scheduleSave(): void {
  clearTimeout(saveT);
  saveT = setTimeout(save, 900);
}

function save(): void {
  try {
    localStorage.setItem(
      KEY,
      JSON.stringify({
        v: 1,
        base: baseKey,
        stickers,
        cid: currentId,
        cname: currentName,
        dry: dry.toDataURL('image/webp', 0.92),
        wet: wet.toDataURL('image/webp', 0.92),
      })
    );
  } catch {
    // ignore storage quota errors
  }
}

function loadImg(src: string | undefined, c: CanvasRenderingContext2D): void {
  if (!src) return;
  const im = new Image();
  im.onload = () => {
    c.drawImage(im, 0, 0, W, H);
    sample();
  };
  im.src = src;
}

function starter(): void {
  baseKey = 'lilac';
  const band = (cols: string[], y0: number, amp: number, ph: number, r: number): void => {
    for (let i = 0; i <= 90; i++) {
      const tt = i / 90;
      const x = -30 + tt * (W + 60);
      const y = y0 + Math.sin(tt * 5 + ph) * amp;
      for (let k = 0; k < 4; k++) {
        sprayDots(dctx, x, y, r, cols[Math.floor(tt * cols.length) % cols.length], 120);
      }
    }
  };
  band(['#ff4fd8', '#ff8fc7'], 300, 40, 0, 46);
  band(['#ffc400', '#ff8a00'], 420, 34, 1.4, 38);
  band(['#2fa8ff', '#00c9c8'], 520, 30, 2.6, 30);
  dctx.strokeStyle = '#16141a';
  dctx.lineWidth = 3;
  dctx.lineCap = dctx.lineJoin = 'round';
  for (const [sx, sy] of [
    [60, 230],
    [300, 600],
    [250, 360],
  ] as const) {
    dctx.beginPath();
    for (let i = 0; i <= 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 ? 7 : 16;
      dctx.lineTo(sx + Math.cos(a) * rr, sy + Math.sin(a) * rr);
    }
    dctx.stroke();
  }
  for (let i = 0; i < 40; i++) {
    sprayDots(wctx, 150 + Math.sin(i / 6) * 30, 640, 34, '#9b4dff', 140);
  }
  stickers = [
    { e: '🌈', x: 268, y: 100, s: 120, r: 0.18 },
    { e: '🦄', x: 110, y: 470, s: 100, r: -0.2 },
    { e: '💖', x: 290, y: 690, s: 80, r: 0.3 },
    { e: '⭐', x: 70, y: 690, s: 64, r: -0.15 },
  ];
  $('exampleNote').hidden = false;
}

(function init(): void {
  interface SavedState {
    v?: number;
    base?: BaseKey;
    stickers?: StickerItem[];
    cid?: string | null;
    cname?: string;
    dry?: string;
    wet?: string;
  }
  let data: SavedState | null = null;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) data = JSON.parse(raw) as SavedState;
  } catch {
    data = null;
  }
  if (data && data.v === 1) {
    baseKey = data.base && data.base in BASES ? data.base : 'lilac';
    stickers = Array.isArray(data.stickers) ? data.stickers : [];
    currentId = data.cid || null;
    currentName = data.cname || '';
    updateDesignLbl();
    loadImg(data.dry, dctx);
    loadImg(data.wet, wctx);
  } else {
    starter();
  }
  $<HTMLInputElement>('size').value = String(size);
  syncUI();
  sample();
  requestAnimationFrame(loop);
})();
