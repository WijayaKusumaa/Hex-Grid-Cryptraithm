import React, { useRef, useEffect, useCallback } from 'react';
import { useGameStore } from '../store/gameStore';
import { renderFrame, HEX_SIZE, startAnimation, setHoverLetter, resetEntrance } from '../renderer/hexRenderer';
import { pixelToAxial, axialToPixel, axialKey, type HexLayout } from '../engine/hexGrid';
import type { Digit } from '../engine/types';

// ============================================================
// HexCanvas
// React wrapper around the imperative canvas renderer.
// ============================================================

// Compute a layout where hex cells auto-scale to fill ~60% of the canvas.
function computeLayout(
  puzzle: { cells: { coord: { q: number; r: number } }[] },
  canvasW: number,
  canvasH: number,
): HexLayout {
  if (puzzle.cells.length === 0) {
    return { size: HEX_SIZE, origin: { x: canvasW / 2, y: canvasH / 2 } };
  }

  // First compute bounding box with size=1 to get unit-space extents
  const tempLayout: HexLayout = { size: 1, origin: { x: 0, y: 0 } };
  let minX = Infinity, maxX = -Infinity;
  let minY = Infinity, maxY = -Infinity;

  for (const cell of puzzle.cells) {
    const p = axialToPixel(cell.coord, tempLayout);
    minX = Math.min(minX, p.x - 1.2);
    maxX = Math.max(maxX, p.x + 1.2);
    minY = Math.min(minY, p.y - 1.2);
    maxY = Math.max(maxY, p.y + 1.2);
  }

  const unitW = maxX - minX;
  const unitH = maxY - minY;

  // Scale so grid fills 62% of the smaller canvas dimension
  const fillFactor = 0.62;
  const scaleX = (canvasW * fillFactor) / unitW;
  const scaleY = (canvasH * fillFactor) / unitH;
  const size = Math.min(scaleX, scaleY, 120); // cap at 120px for single-cell puzzles

  // Recompute actual bounding box with chosen size
  const actualLayout: HexLayout = { size, origin: { x: 0, y: 0 } };
  let aMinX = Infinity, aMaxX = -Infinity;
  let aMinY = Infinity, aMaxY = -Infinity;

  for (const cell of puzzle.cells) {
    const p = axialToPixel(cell.coord, actualLayout);
    aMinX = Math.min(aMinX, p.x - size);
    aMaxX = Math.max(aMaxX, p.x + size);
    aMinY = Math.min(aMinY, p.y - size);
    aMaxY = Math.max(aMaxY, p.y + size);
  }

  const gridW = aMaxX - aMinX;
  const gridH = aMaxY - aMinY;

  return {
    size,
    origin: {
      x: canvasW / 2 - (aMinX + gridW / 2),
      y: canvasH / 2 - (aMinY + gridH / 2),
    },
  };
}


export default function HexCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  // Store canvas logical size (post-DPR)
  const sizeRef = useRef<{ w: number; h: number }>({ w: 0, h: 0 });

  const {
    puzzle, assignments, candidates,
    selectedLetter, highlightedEquationIds,
    contradictions, solvedEquationIds,
    selectLetter, toggleCandidate, confirmAssignment, clearAssignment,
    pendingAnimations,
  } = useGameStore();

  // ── Layout ───────────────────────────────────────────────────

  const getLayout = useCallback((): HexLayout | null => {
    if (!puzzle) return null;
    const { w, h } = sizeRef.current;
    if (w === 0 || h === 0) return null;
    return computeLayout(puzzle, w, h);
  }, [puzzle]);

  // Pop-in animation whenever a new puzzle loads
  useEffect(() => { resetEntrance(); }, [puzzle]);

  const handleMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const layout = getLayout();
    if (!canvas || !puzzle || !layout) return;
    const rect = canvas.getBoundingClientRect();
    const axial = pixelToAxial(e.clientX - rect.left, e.clientY - rect.top, layout);
    const cell = puzzle.cells.find(c => axialKey(c.coord) === axialKey(axial));
    setHoverLetter(cell ? cell.letter : null);
    canvas.style.cursor = cell ? 'pointer' : 'default';
  };

  // ── Animation loop ───────────────────────────────────────────

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !puzzle) return;

    // Fire pending animations
    for (const event of pendingAnimations) {
      startAnimation(event);
    }

    const draw = (now: number) => {
      const layout = getLayout();
      if (!layout) { rafRef.current = requestAnimationFrame(draw); return; }
      renderFrame({
        canvas,
        cells: puzzle.cells,
        assignments,
        candidates,
        selectedLetter,
        highlightedEquationIds,
        contradictions,
        solvedEquationIds,
        layout,
        now,
      });
      rafRef.current = requestAnimationFrame(draw);
    };

    rafRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafRef.current);
  }, [puzzle, assignments, candidates, selectedLetter, highlightedEquationIds,
      contradictions, solvedEquationIds, getLayout, pendingAnimations]);

  // ── Canvas sizing (DPR aware) ────────────────────────────────

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const handleResize = () => {
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      // Store logical size
      sizeRef.current = { w, h };
      // Reset scale so we draw in logical pixels
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    };

    handleResize(); // initial
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(canvas);
    return () => resizeObserver.disconnect();
  }, []);

  // ── Hit detection ────────────────────────────────────────────

  const handlePointer = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas || !puzzle) return;
    const rect = canvas.getBoundingClientRect();
    const layout = getLayout();
    if (!layout) return;
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const axial = pixelToAxial(x, y, layout);

    const cell = puzzle.cells.find(c => axialKey(c.coord) === axialKey(axial));
    if (cell) {
      selectLetter(cell.letter === selectedLetter ? null : cell.letter);
    } else {
      selectLetter(null);
    }
  }, [puzzle, selectedLetter, selectLetter, getLayout]);

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    handlePointer(e.clientX, e.clientY);
  };

  const handleTouch = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (e.touches.length === 1) {
      e.preventDefault();
      handlePointer(e.touches[0].clientX, e.touches[0].clientY);
    }
  };

  // ── Keyboard ────────────────────────────────────────────────

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (!selectedLetter) return;
      // 0-9: toggle candidate
      if (e.key >= '0' && e.key <= '9') {
        const digit = parseInt(e.key, 10) as Digit;
        toggleCandidate(selectedLetter, digit);
        return;
      }
      // Enter: confirm if domain=1
      if (e.key === 'Enter') {
        const domain = candidates.get(selectedLetter);
        if (domain && domain.size === 1) {
          confirmAssignment(selectedLetter, [...domain][0]);
        }
        return;
      }
      // Delete/Backspace: clear assignment
      if (e.key === 'Delete' || e.key === 'Backspace') {
        clearAssignment(selectedLetter);
        return;
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [selectedLetter, candidates, toggleCandidate, confirmAssignment, clearAssignment]);

  if (!puzzle) {
    return (
      <div className="hex-canvas-placeholder">
        <span className="mono dim">No puzzle loaded</span>
      </div>
    );
  }

  return (
    <canvas
      ref={canvasRef}
      className="hex-canvas"
      onClick={handleClick}
      onPointerMove={handleMove}
      onPointerLeave={() => setHoverLetter(null)}
      onTouchStart={handleTouch}
      aria-label="Hex grid puzzle board"
      role="application"
      tabIndex={0}
    />
  );
}


