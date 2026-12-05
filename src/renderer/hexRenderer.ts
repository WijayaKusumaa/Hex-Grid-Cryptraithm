// ============================================================
// Hex Canvas Renderer â€” Canvas 2D
// Chunky glossy tiles, glowing equation beams, soft sparkles.
// ============================================================

import type { HexCell, Digit, Letter, AxialCoord, AnimationEvent } from '../engine/types';
import { axialToPixel, hexCorners } from '../engine/hexGrid';
import type { HexLayout } from '../engine/hexGrid';

export const HEX_SIZE = 44;

const FONT = '"Sora", "Segoe UI", system-ui, sans-serif';

// Palette (kept in sync with global.css)
const P = {
  ink:      '#2a2552',
  inkSoft:  'rgba(42, 37, 82, 0.5)',
  violet:   '#8b6bff',
  blue:     '#4f8bff',
  mint:     '#3ee6b4',
  mintDeep: '#12b58c',
  coral:    '#ff6b81',
  coralDeep:'#d83a56',
  amber:    '#ffc857',
};

interface TileStyle { top: string; bottom: string; base: string; ink: string; sub: string; }

const STYLE_IDLE: TileStyle      = { top: '#fbfaff', bottom: '#dcd8f2', base: '#8f89c0', ink: P.ink,  sub: P.inkSoft };
const STYLE_RELATED: TileStyle   = { top: '#e9eeff', bottom: '#bccaff', base: '#6f7fd0', ink: P.ink,  sub: P.inkSoft };
const STYLE_SELECTED: TileStyle  = { top: '#9a7dff', bottom: '#5b7dff', base: '#3a3fb5', ink: '#fff', sub: 'rgba(255,255,255,0.7)' };
const STYLE_LOCKED: TileStyle    = { top: '#5af0c2', bottom: '#15b98f', base: '#0b7a62', ink: '#fff', sub: 'rgba(255,255,255,0.75)' };
const STYLE_ERROR: TileStyle     = { top: '#ff8a9b', bottom: '#e0405c', base: '#8f2038', ink: '#fff', sub: 'rgba(255,255,255,0.8)' };

// ============================================================
// Module state (animations, hover, particles)
// ============================================================

interface ActiveAnimation { event: AnimationEvent; started: number; progress: number; spawned: boolean; }
interface Particle { x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; color: string; }

const activeAnimations = new Map<string, ActiveAnimation>();
const seenEvents = new WeakSet<AnimationEvent>();
const lift = new Map<string, number>();
const particles: Particle[] = [];
let hoverLetter: Letter | null = null;
let entranceStart = 0;
let lastNow = 0;

function coordKey(c: AxialCoord): string { return `${c.q},${c.r}`; }

export function startAnimation(event: AnimationEvent): void {
  if (seenEvents.has(event)) return; // never replay an old event
  seenEvents.add(event);
  const key = typeof event.target === 'string' ? event.target : coordKey(event.target as AxialCoord);
  activeAnimations.set(key, { event, started: performance.now(), progress: 0, spawned: false });
}

export function setHoverLetter(letter: Letter | null): void { hoverLetter = letter; }
export function resetEntrance(): void { entranceStart = performance.now(); particles.length = 0; }

// ============================================================
// Helpers
// ============================================================

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const easeOutBack = (t: number) => { const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };

function roundedHex(ctx: CanvasRenderingContext2D, pts: { x: number; y: number }[], radius: number): void {
  const n = pts.length;
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const p = pts[i], prev = pts[(i + n - 1) % n], next = pts[(i + 1) % n];
    const d1 = Math.hypot(prev.x - p.x, prev.y - p.y);
    const d2 = Math.hypot(next.x - p.x, next.y - p.y);
    const sx = p.x + ((prev.x - p.x) / d1) * radius, sy = p.y + ((prev.y - p.y) / d1) * radius;
    const ex = p.x + ((next.x - p.x) / d2) * radius, ey = p.y + ((next.y - p.y) / d2) * radius;
    if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
    ctx.quadraticCurveTo(p.x, p.y, ex, ey);
  }
  ctx.closePath();
}

// ============================================================
// Main render
// ============================================================

export interface RenderParams {
  canvas: HTMLCanvasElement;
  cells: HexCell[];
  assignments: Map<Letter, Digit>;
  candidates: Map<Letter, Set<Digit>>;
  selectedLetter: Letter | null;
  highlightedEquationIds: string[];
  contradictions: Set<Letter>;
  solvedEquationIds: Set<string>;
  layout: HexLayout;
  now: number;
}

export function renderFrame(params: RenderParams): void {
  const { canvas, cells, now } = params;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const dpr = window.devicePixelRatio || 1;
  const w = canvas.width / dpr;
  const h = canvas.height / dpr;
  const dt = Math.min(0.05, lastNow ? (now - lastNow) / 1000 : 0.016);
  lastNow = now;

  ctx.clearRect(0, 0, w, h); // background comes from CSS

  for (const [key, anim] of activeAnimations) {
    anim.progress = clamp01((now - anim.started) / anim.event.duration);
    if (anim.progress >= 1) activeAnimations.delete(key);
  }

  renderBeams(ctx, params);

  // Hovered tile is drawn last so its lift never gets covered
  const ordered = [...cells].sort((a, b) =>
    (a.letter === hoverLetter ? 1 : 0) - (b.letter === hoverLetter ? 1 : 0));

  for (const cell of ordered) {
    const idx = cells.indexOf(cell);
    renderTile(ctx, cell, idx, params, dt);
  }

  updateParticles(ctx, dt);
}

// ============================================================
// Equation beams
// ============================================================

function renderBeams(ctx: CanvasRenderingContext2D, params: RenderParams): void {
  const { cells, solvedEquationIds, highlightedEquationIds, layout, now } = params;
  const center = new Map<string, { x: number; y: number }>();
  for (const c of cells) center.set(c.letter, axialToPixel(c.coord, layout));

  const eqLetters = new Map<string, string[]>();
  for (const c of cells) {
    for (const id of c.equationIds) {
      const arr = eqLetters.get(id) ?? [];
      if (!arr.includes(c.letter)) arr.push(c.letter);
      eqLetters.set(id, arr);
    }
  }

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (const [id, letters] of eqLetters) {
    const solved = solvedEquationIds.has(id);
    const hi = highlightedEquationIds.includes(id);
    const pts = letters.map(l => center.get(l)).filter(Boolean) as { x: number; y: number }[];
    if (pts.length < 2) continue;

    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);

    if (solved) {
      const g = ctx.createLinearGradient(pts[0].x, pts[0].y, pts[pts.length - 1].x, pts[pts.length - 1].y);
      g.addColorStop(0, P.mint); g.addColorStop(1, P.blue);
      ctx.shadowColor = 'rgba(62, 230, 180, 0.7)';
      ctx.shadowBlur = 14;
      ctx.strokeStyle = g;
      ctx.lineWidth = 3.5;
      ctx.setLineDash([]);
      ctx.stroke();
    } else if (hi) {
      ctx.shadowColor = 'rgba(139, 107, 255, 0.8)';
      ctx.shadowBlur = 10;
      ctx.strokeStyle = 'rgba(176, 160, 255, 0.95)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([2, 9]);
      ctx.lineDashOffset = -now / 35;
      ctx.stroke();
    } else {
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(170, 160, 255, 0.16)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([3, 9]);
      ctx.stroke();
    }

    // travelling light on solved beams
    if (solved) {
      ctx.setLineDash([]);
      ctx.shadowBlur = 16;
      ctx.shadowColor = '#fff';
      for (let i = 0; i < pts.length - 1; i++) {
        const t = ((now / 1600) + i * 0.33) % 1;
        const x = pts[i].x + (pts[i + 1].x - pts[i].x) * t;
        const y = pts[i].y + (pts[i + 1].y - pts[i].y) * t;
        ctx.beginPath();
        ctx.arc(x, y, 3.2, 0, Math.PI * 2);
        ctx.fillStyle = '#fff';
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

// ============================================================
// Tile
// ============================================================

function renderTile(
  ctx: CanvasRenderingContext2D,
  cell: HexCell,
  index: number,
  params: RenderParams,
  dt: number,
): void {
  const { layout, assignments, candidates, selectedLetter, highlightedEquationIds, contradictions, now } = params;
  const S = layout.size;
  const c = axialToPixel(cell.coord, layout);
  const { letter } = cell;

  const isSelected = selectedLetter === letter;
  const isRelated = cell.equationIds.some(id => highlightedEquationIds.includes(id));
  const isError = contradictions.has(letter);
  const isLocked = assignments.has(letter);
  const digit = assignments.get(letter);

  // hover lift (smoothed)
  const target = hoverLetter === letter || isSelected ? 1 : 0;
  const cur = lift.get(letter) ?? 0;
  const nextLift = cur + (target - cur) * Math.min(1, dt * 14);
  lift.set(letter, nextLift);

  // entrance pop-in
  const e = clamp01((now - entranceStart - index * 60) / 450);
  if (e <= 0) return;
  const scale = easeOutBack(e) * (1 + nextLift * 0.04);

  const anim = activeAnimations.get(coordKey(cell.coord));

  // spawn sparkles once per lock animation
  if (anim && anim.event.type === 'confirm_lock' && !anim.spawned) {
    anim.spawned = true;
    for (let i = 0; i < 16; i++) {
      const a = (Math.PI * 2 * i) / 16 + Math.random() * 0.4;
      const sp = 70 + Math.random() * 110;
      particles.push({
        x: c.x, y: c.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 20,
        life: 0, max: 0.55 + Math.random() * 0.4, size: 2 + Math.random() * 3,
        color: ['#fff', P.mint, '#9ab8ff', P.amber][i % 4],
      });
    }
  }

  let shake = 0;
  if (anim?.event.type === 'contradiction') {
    const t = anim.progress;
    shake = Math.sin(t * Math.PI * 7) * 6 * (1 - t);
  }
  let pulse = 0;
  if (anim?.event.type === 'confirm_lock') pulse = Math.sin(anim.progress * Math.PI);

  const style = isError ? STYLE_ERROR : isSelected ? STYLE_SELECTED : isLocked ? STYLE_LOCKED : isRelated ? STYLE_RELATED : STYLE_IDLE;

  const R = S * 0.9;
  const pts = hexCorners({ x: 0, y: 0 }, R);
  const depth = S * 0.09;
  const rise = nextLift * S * 0.07;
  const corner = S * 0.16;

  ctx.save();
  ctx.translate(c.x + shake, c.y);
  ctx.scale(scale + pulse * 0.06, scale + pulse * 0.06);

  // ground shadow
  ctx.save();
  ctx.translate(0, depth + 6);
  roundedHex(ctx, pts, corner);
  ctx.fillStyle = 'rgba(5, 3, 25, 0.45)';
  ctx.filter = 'blur(6px)';
  ctx.fill();
  ctx.filter = 'none';
  ctx.restore();

  // chunky base (the 3D edge)
  ctx.save();
  ctx.translate(0, depth - rise * 0.3);
  roundedHex(ctx, pts, corner);
  ctx.fillStyle = style.base;
  ctx.fill();
  ctx.restore();

  // glow for selected / locked pulse / error
  ctx.save();
  ctx.translate(0, -rise);
  if (isSelected || pulse > 0 || isError) {
    ctx.shadowColor = isError ? 'rgba(255,107,129,0.9)' : isSelected ? 'rgba(122,110,255,0.95)' : 'rgba(62,230,180,0.9)';
    ctx.shadowBlur = isSelected ? 26 + Math.sin(now / 280) * 6 : 24 + pulse * 20;
  }

  // top face
  roundedHex(ctx, pts, corner);
  const g = ctx.createLinearGradient(0, -R, 0, R);
  g.addColorStop(0, style.top);
  g.addColorStop(1, style.bottom);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.shadowBlur = 0;

  // gloss
  ctx.save();
  roundedHex(ctx, pts, corner);
  ctx.clip();
  const gl = ctx.createLinearGradient(0, -R, 0, 0);
  gl.addColorStop(0, 'rgba(255,255,255,0.55)');
  gl.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gl;
  ctx.fillRect(-R, -R, R * 2, R);
  ctx.restore();

  // rim
  roundedHex(ctx, pts, corner);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // selection ring
  if (isSelected) {
    const ring = 1 + ((now / 1100) % 1) * 0.22;
    ctx.save();
    ctx.scale(ring, ring);
    roundedHex(ctx, pts, corner);
    ctx.strokeStyle = `rgba(165,150,255,${0.7 * (1 - ((now / 1100) % 1))})`;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  // â”€â”€ content â”€â”€
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const bigSize = Math.max(18, S * 0.62);
  const smallSize = Math.max(10, S * 0.24);

  if (isLocked && digit !== undefined) {
    ctx.font = `800 ${bigSize}px ${FONT}`;
    ctx.fillStyle = style.ink;
    ctx.shadowColor = 'rgba(0,0,0,0.25)';
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 2;
    ctx.fillText(String(digit), 0, -S * 0.08);
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.font = `700 ${smallSize}px ${FONT}`;
    ctx.fillStyle = style.sub;
    ctx.fillText(letter, 0, S * 0.5);
  } else {
    const domain = candidates.get(letter);
    const showMarks = !!domain && domain.size > 0 && domain.size < 10;
    ctx.font = `800 ${bigSize}px ${FONT}`;
    ctx.fillStyle = style.ink;
    ctx.fillText(letter, 0, showMarks ? -S * 0.22 : 0);
    if (showMarks) drawMarks(ctx, domain!, S, isSelected);
  }

  // leading-digit badge: "â‰ 0"
  if (cell.isLeading) {
    const bx = S * 0.52, by = -S * 0.62, br = Math.max(8, S * 0.17);
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fillStyle = P.amber;
    ctx.shadowColor = 'rgba(255,200,87,0.6)';
    ctx.shadowBlur = 8;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#4a3200';
    ctx.font = `800 ${Math.max(8, br * 0.95)}px ${FONT}`;
    ctx.fillText('â‰ 0', bx, by + 0.5);
  }

  ctx.restore();
  ctx.restore();
}

function drawMarks(ctx: CanvasRenderingContext2D, domain: Set<Digit>, S: number, onDark: boolean): void {
  const fs = Math.max(8, Math.min(S * 0.17, 12));
  const colW = Math.max(11, S * 0.25);
  const rowH = Math.max(10, S * 0.2);
  const startX = -colW;
  const startY = S * 0.12;
  ctx.font = `700 ${fs}px ${FONT}`;
  ctx.fillStyle = onDark ? 'rgba(255,255,255,0.85)' : 'rgba(42,37,82,0.6)';
  const order: Digit[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0];
  order.forEach((d, i) => {
    if (!domain.has(d)) return;
    ctx.fillText(String(d), startX + (i % 3) * colW, startY + Math.floor(i / 3) * rowH);
  });
}

// ============================================================
// Sparkles
// ============================================================

function updateParticles(ctx: CanvasRenderingContext2D, dt: number): void {
  ctx.save();
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life += dt;
    if (p.life >= p.max) { particles.splice(i, 1); continue; }
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.vx *= 0.96; p.vy = p.vy * 0.96 + 90 * dt;
    const a = 1 - p.life / p.max;
    ctx.globalAlpha = a;
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 10;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * a + 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}


