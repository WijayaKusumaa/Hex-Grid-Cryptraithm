// ============================================================
// Hexagonal coordinate system — axial coordinates (q, r)
// No offset math. Six canonical directions. Clean geometry.
// ============================================================

import type { AxialCoord } from './types';

// Six axial directions — NE, E, SE, SW, W, NW
export const HEX_DIRECTIONS: AxialCoord[] = [
  { q:  1, r: -1 }, // NE
  { q:  1, r:  0 }, // E
  { q:  0, r:  1 }, // SE
  { q: -1, r:  1 }, // SW
  { q: -1, r:  0 }, // W
  { q:  0, r: -1 }, // NW
];

export const DIRECTION_NAMES = ['NE', 'E', 'SE', 'SW', 'W', 'NW'] as const;

// ============================================================
// Coordinate math
// ============================================================

export function axialAdd(a: AxialCoord, b: AxialCoord): AxialCoord {
  return { q: a.q + b.q, r: a.r + b.r };
}

export function axialEqual(a: AxialCoord, b: AxialCoord): boolean {
  return a.q === b.q && a.r === b.r;
}

export function axialKey(c: AxialCoord): string {
  return `${c.q},${c.r}`;
}

export function axialDistance(a: AxialCoord, b: AxialCoord): number {
  return (Math.abs(a.q - b.q) + Math.abs(a.q + a.r - b.q - b.r) + Math.abs(a.r - b.r)) / 2;
}

export function neighbors(c: AxialCoord): AxialCoord[] {
  return HEX_DIRECTIONS.map(d => axialAdd(c, d));
}

// ============================================================
// Axial → pixel (pointy-top hexagons)
// ============================================================

export interface HexLayout {
  size: number;    // hex radius (center to vertex)
  origin: { x: number; y: number }; // pixel offset for q=0,r=0
}

export function axialToPixel(coord: AxialCoord, layout: HexLayout): { x: number; y: number } {
  const { q, r } = coord;
  const { size, origin } = layout;
  const x = size * (Math.sqrt(3) * q + (Math.sqrt(3) / 2) * r);
  const y = size * (3 / 2) * r;
  return { x: x + origin.x, y: y + origin.y };
}

// ============================================================
// Pixel → axial (hit testing)
// ============================================================

export function pixelToAxial(
  px: number,
  py: number,
  layout: HexLayout,
): AxialCoord {
  const { size, origin } = layout;
  const x = (px - origin.x) / size;
  const y = (py - origin.y) / size;
  const q = (Math.sqrt(3) / 3) * x - (1 / 3) * y;
  const r = (2 / 3) * y;
  return hexRound({ q, r });
}

function hexRound(frac: { q: number; r: number }): AxialCoord {
  const s = -frac.q - frac.r;
  let rq = Math.round(frac.q);
  let rr = Math.round(frac.r);
  let rs = Math.round(s);
  const dq = Math.abs(rq - frac.q);
  const dr = Math.abs(rr - frac.r);
  const ds = Math.abs(rs - s);
  if (dq > dr && dq > ds) rq = -rr - rs;
  else if (dr > ds) rr = -rq - rs;
  return { q: rq, r: rr };
}

// ============================================================
// Hex corner vertices (for drawing)
// ============================================================

export function hexCorners(
  center: { x: number; y: number },
  size: number,
): { x: number; y: number }[] {
  const corners = [];
  for (let i = 0; i < 6; i++) {
    const angleDeg = 60 * i - 30; // pointy-top: start at 30°
    const angleRad = (Math.PI / 180) * angleDeg;
    corners.push({
      x: center.x + size * Math.cos(angleRad),
      y: center.y + size * Math.sin(angleRad),
    });
  }
  return corners;
}

// ============================================================
// Build a ring of hex coords at a given radius
// ============================================================

export function hexRing(center: AxialCoord, radius: number): AxialCoord[] {
  if (radius === 0) return [center];
  const results: AxialCoord[] = [];
  let cur = axialAdd(center, { q: -radius, r: radius }); // SW corner
  for (let dir = 0; dir < 6; dir++) {
    for (let step = 0; step < radius; step++) {
      results.push(cur);
      cur = axialAdd(cur, HEX_DIRECTIONS[dir]);
    }
  }
  return results;
}

// ============================================================
// Build a filled hex region (all coords within radius)
// ============================================================

export function hexRegion(center: AxialCoord, radius: number): AxialCoord[] {
  const results: AxialCoord[] = [];
  for (let q = -radius; q <= radius; q++) {
    const r1 = Math.max(-radius, -q - radius);
    const r2 = Math.min(radius, -q + radius);
    for (let r = r1; r <= r2; r++) {
      results.push({ q: center.q + q, r: center.r + r });
    }
  }
  return results;
}
