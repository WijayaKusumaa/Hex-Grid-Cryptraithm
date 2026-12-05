// ============================================================
// Puzzle Library — Terstruktur dalam 4 Tier (Sistem Level)
// ============================================================

import type { Puzzle, HexCell, Equation, AxialCoord } from './types';

function word(str: string): string[] { return str.split(''); }

function makeEquation(id: string, terms: string, result: string): Equation {
  const termWords = terms.split('+').map(t => word(t.trim()));
  return { id, terms: termWords, result: word(result.trim()) };
}

function buildCells(equations: Equation[], layout: Record<string, AxialCoord>, leadingLetters: string[]): HexCell[] {
  const cellMap = new Map<string, HexCell>();
  for (const eq of equations) {
    const allLetters = [...eq.terms.flat(), ...eq.result];
    for (const letter of allLetters) {
      const coord = layout[letter];
      if (!coord) continue;
      if (!cellMap.has(letter)) {
        cellMap.set(letter, { coord, letter, equationIds: [], isLeading: leadingLetters.includes(letter) });
      }
      const cell = cellMap.get(letter)!;
      if (!cell.equationIds.includes(eq.id)) cell.equationIds.push(eq.id);
    }
  }
  return [...cellMap.values()];
}

function letters(equations: Equation[]): string[] {
  const seen = new Set<string>();
  for (const eq of equations) {
    for (const term of eq.terms) for (const l of term) seen.add(l);
    for (const l of eq.result) seen.add(l);
  }
  return [...seen].sort();
}

// ============================================================
// TIER 1 — Pengenalan (Sangat Mudah)
// ============================================================

const t1_1: Puzzle = (() => {
  const eqs = [makeEquation('eq1', 'A + A', 'B')];
  const solution = { A: 1, B: 2 };
  const layout = { A: { q: -1, r: 0 }, B: { q: 1, r: 0 } };
  const leading = ['A', 'B'];
  return { id: 'T1-1', title: 'A + A = B', description: 'Pengenalan.', difficulty: 1, equations: eqs, cells: buildCells(eqs, layout, leading), leadingLetters: leading, letters: letters(eqs), _solution: solution as any };
})();

const t1_2: Puzzle = (() => {
  const eqs = [makeEquation('eq1', 'A + B', 'C')];
  const solution = { A: 1, B: 2, C: 3 };
  const layout = { A: { q: -2, r: 0 }, B: { q: 0, r: 0 }, C: { q: 2, r: 0 } };
  const leading = ['A', 'B', 'C'];
  return { id: 'T1-2', title: 'A + B = C', description: 'Dua huruf berbeda.', difficulty: 1, equations: eqs, cells: buildCells(eqs, layout, leading), leadingLetters: leading, letters: letters(eqs), _solution: solution as any };
})();

const t1_3: Puzzle = (() => {
  const eqs = [makeEquation('eq1', 'B + B', 'D')];
  const solution = { B: 2, D: 4 };
  const layout = { B: { q: -1, r: 0 }, D: { q: 1, r: 0 } };
  const leading = ['B', 'D'];
  return { id: 'T1-3', title: 'B + B = D', description: 'Angka genap.', difficulty: 1, equations: eqs, cells: buildCells(eqs, layout, leading), leadingLetters: leading, letters: letters(eqs), _solution: solution as any };
})();

const t1_4: Puzzle = (() => {
  const eqs = [makeEquation('eq1', 'A + A', 'C')];
  const solution = { A: 3, C: 6 };
  const layout = { A: { q: -1, r: 0 }, C: { q: 1, r: 0 } };
  const leading = ['A', 'C'];
  return { id: 'T1-4', title: 'A + A = C', description: 'Tebakan logika.', difficulty: 1, equations: eqs, cells: buildCells(eqs, layout, leading), leadingLetters: leading, letters: letters(eqs), _solution: solution as any };
})();


// ============================================================
// TIER 2 — Menengah (Soal Lama Tier 1 & 2)
// ============================================================

const t2_1: Puzzle = (() => {
  const eqs = [makeEquation('eq1', 'IT + IS', 'TOO')];
  const solution = { I: 2, T: 1, S: 3, O: 4 };
  const layout = { I: { q: -2, r: 0 }, T: { q: -1, r: 0 }, S: { q: 0, r: 0 }, O: { q: 1, r: 0 } };
  const leading = ['I', 'T', 'S'];
  return { id: 'T2-1', title: 'IT + IS = TOO', description: 'Awal dari carry (simpanan).', difficulty: 2, equations: eqs, cells: buildCells(eqs, layout, leading), leadingLetters: leading, letters: letters(eqs), _solution: solution as any };
})();

const t2_2: Puzzle = (() => {
  const eqs = [makeEquation('eq1', 'NO + NO', 'YES')];
  const solution = { N: 6, O: 4, Y: 1, E: 2, S: 8 };
  const layout = { N: { q: -2, r: 0 }, O: { q: -1, r: 0 }, Y: { q: 0, r: 0 }, E: { q: 1, r: 0 }, S: { q: 2, r: 0 } };
  const leading = ['N', 'Y'];
  return { id: 'T2-2', title: 'NO + NO = YES', description: 'Carry ke ratusan.', difficulty: 2, equations: eqs, cells: buildCells(eqs, layout, leading), leadingLetters: leading, letters: letters(eqs), _solution: solution as any };
})();

const t2_3: Puzzle = (() => {
  const eqs = [makeEquation('eq1', 'ODD + ODD', 'EVEN')];
  const solution = { O: 6, D: 5, E: 1, V: 3, N: 0 };
  const layout = { O: { q: -2, r: 0 }, D: { q: -1, r: 0 }, E: { q: 0, r: 0 }, V: { q: 1, r: 0 }, N: { q: 2, r: 0 } };
  const leading = ['O', 'E'];
  return { id: 'T2-3', title: 'ODD + ODD = EVEN', description: 'Paritas kolom.', difficulty: 2, equations: eqs, cells: buildCells(eqs, layout, leading), leadingLetters: leading, letters: letters(eqs), _solution: solution as any };
})();

const t2_4: Puzzle = (() => {
  const eqs = [makeEquation('eq1', 'TWO + TWO + TWO', 'SIX')];
  const solution = { T: 3, W: 1, O: 8, S: 9, I: 5, X: 4 };
  const layout = { T: { q: -2, r: 0 }, W: { q: -1, r: 0 }, O: { q: 0, r: 0 }, S: { q: 1, r: 0 }, I: { q: 2, r: 0 }, X: { q: 3, r: 0 } };
  const leading = ['T', 'S'];
  return { id: 'T2-4', title: 'TWO + TWO + TWO = SIX', description: 'Tiga tingkat penjumlahan.', difficulty: 2, equations: eqs, cells: buildCells(eqs, layout, leading), leadingLetters: leading, letters: letters(eqs), _solution: solution as any };
})();

// ============================================================
// TIER 3 — Sulit (Persamaan Panjang / Terhubung)
// ============================================================

const t3_1: Puzzle = (() => {
  const eqs = [makeEquation('eq1', 'AB + CD', 'EF'), makeEquation('eq2', 'EF + AB', 'GH')];
  const solution = { A: 1, B: 6, C: 2, D: 7, E: 4, F: 3, G: 5, H: 9 };
  const layout = { A: { q: -3, r: 0 }, B: { q: -2, r: 0 }, C: { q: -1, r: 0 }, D: { q: 0, r: 0 }, E: { q: 1, r: 0 }, F: { q: 2, r: 0 }, G: { q: -1, r: 1 }, H: { q: 0, r: 1 } };
  const leading = ['A', 'C', 'E', 'G'];
  return { id: 'T3-1', title: 'AB + CD = EF', description: 'Dua persamaan saling terhubung.', difficulty: 3, equations: eqs, cells: buildCells(eqs, layout, leading), leadingLetters: leading, letters: letters(eqs), _solution: solution as any };
})();

const t3_2: Puzzle = (() => {
  const eqs = [makeEquation('eq1', 'HALF + HALF', 'WHOLE')];
  const solution = { H: 9, A: 6, L: 0, F: 4, W: 1, O: 2, E: 8 };
  const layout = { H: { q: -3, r: 0 }, A: { q: -2, r: 0 }, L: { q: -1, r: 0 }, F: { q: 0, r: 0 }, W: { q: 1, r: 0 }, O: { q: 2, r: 0 }, E: { q: 3, r: 0 } };
  const leading = ['H', 'W'];
  return { id: 'T3-2', title: 'HALF + HALF = WHOLE', description: 'Kendala berganda.', difficulty: 3, equations: eqs, cells: buildCells(eqs, layout, leading), leadingLetters: leading, letters: letters(eqs), _solution: solution as any };
})();

// ============================================================
// TIER 4 — Sangat Sulit (Master)
// ============================================================

const t4_1: Puzzle = (() => {
  const eqs = [makeEquation('eq1', 'FORTY + TEN + TEN', 'SIXTY')];
  const solution = { F: 2, O: 9, R: 7, T: 8, Y: 6, E: 5, N: 0, S: 3, I: 1, X: 4 };
  const layout = { F: { q: -4, r: 0 }, O: { q: -3, r: 0 }, R: { q: -2, r: 0 }, T: { q: -1, r: 0 }, Y: { q: 0, r: 0 }, E: { q: 1, r: 0 }, N: { q: 2, r: 0 }, S: { q: -2, r: 1 }, I: { q: -1, r: 1 }, X: { q: 0, r: 1 } };
  const leading = ['F', 'T', 'S'];
  return { id: 'T4-1', title: 'FORTY + TEN + TEN = SIXTY', description: 'Sepuluh angka unik dipakai semua.', difficulty: 4, equations: eqs, cells: buildCells(eqs, layout, leading), leadingLetters: leading, letters: letters(eqs), _solution: solution as any };
})();

const t4_2: Puzzle = (() => {
  const eqs = [makeEquation('eq1', 'DONALD + GERALD', 'ROBERT')];
  const solution = { D: 5, O: 2, N: 6, A: 4, L: 8, G: 1, E: 9, R: 7, B: 3, T: 0 };
  const layout = { D: { q: -4, r: 0 }, O: { q: -3, r: 0 }, N: { q: -2, r: 0 }, A: { q: -1, r: 0 }, L: { q: 0, r: 0 }, G: { q: 1, r: 0 }, E: { q: 2, r: 0 }, R: { q: -2, r: 1 }, B: { q: -1, r: 1 }, T: { q: 0, r: 1 } };
  const leading = ['D', 'G', 'R'];
  return { id: 'T4-2', title: 'DONALD + GERALD = ROBERT', description: 'Cryptarithm paling legendaris.', difficulty: 4, equations: eqs, cells: buildCells(eqs, layout, leading), leadingLetters: leading, letters: letters(eqs), _solution: solution as any };
})();

const t5_1: Puzzle = (() => {
  const eqs = [makeEquation('eq1', 'WIJA + SERA', 'AUREL')];
  const solution = { W: 4, I: 7, J: 3, A: 1, S: 5, E: 9, R: 6, U: 0, L: 2 };
  const layout = {
    W: { q: -2, r: 0 }, I: { q: -1, r: 0 }, J: { q: 0, r: 0 }, A: { q: 1, r: 0 },
    S: { q: -2, r: 1 }, E: { q: -1, r: 1 }, R: { q: 0, r: 1 },
    U: { q: 1, r: -1 }, L: { q: 2, r: -1 },
  };
  const leading = ['W', 'S', 'A'];
  return { id: 'T5-1', title: 'WIJA + SERA = AUREL', description: 'Wija(ya) + Sera(phina) = Aurel(ia).', difficulty: 5, equations: eqs, cells: buildCells(eqs, layout, leading), leadingLetters: leading, letters: letters(eqs), _solution: solution as any };
})();

const t5_2: Puzzle = (() => {
  const eqs = [makeEquation('eq1', 'JAYA + SERA', 'AUREL')];
  const solution = { J: 3, A: 1, Y: 8, S: 7, E: 4, R: 6, U: 0, L: 2 };
  const layout = {
    J: { q: -2, r: 0 }, A: { q: -1, r: 0 }, Y: { q: 0, r: 0 }, S: { q: 1, r: 0 },
    E: { q: -2, r: 1 }, R: { q: -1, r: 1 }, U: { q: 0, r: 1 }, L: { q: 1, r: -1 },
  };
  const leading = ['J', 'S', 'A'];
  return { id: 'T5-2', title: 'JAYA + SERA = AUREL', description: '(Wi)jaya + Sera(phina) = Aurel(ia).', difficulty: 5, equations: eqs, cells: buildCells(eqs, layout, leading), leadingLetters: leading, letters: letters(eqs), _solution: solution as any };
})();

const t5_3: Puzzle = (() => {
  const eqs = [makeEquation('eq1', 'SUMA + SERA', 'AUREL')];
  const solution = { S: 5, U: 0, M: 9, A: 1, E: 3, R: 4, L: 2 };
  const layout = {
    S: { q: -2, r: 0 }, U: { q: -1, r: 0 }, M: { q: 0, r: 0 }, A: { q: 1, r: 0 },
    E: { q: -1, r: 1 }, R: { q: 0, r: 1 }, L: { q: 1, r: -1 },
  };
  const leading = ['S', 'A'];
  return { id: 'T5-3', title: 'SUMA + SERA = AUREL', description: '(Ku)suma + Sera(phina) = Aurel(ia).', difficulty: 5, equations: eqs, cells: buildCells(eqs, layout, leading), leadingLetters: leading, letters: letters(eqs), _solution: solution as any };
})();

const t5_4: Puzzle = (() => {
  const eqs = [makeEquation('eq1', 'SERA + LIA', 'KUSU')];
  const solution = { S: 2, E: 1, R: 4, A: 5, L: 8, I: 7, K: 3, U: 0 };
  const layout = {
    S: { q: -2, r: 0 }, E: { q: -1, r: 0 }, R: { q: 0, r: 0 }, A: { q: 1, r: 0 },
    L: { q: -2, r: 1 }, I: { q: -1, r: 1 }, K: { q: 0, r: 1 }, U: { q: 1, r: -1 },
  };
  const leading = ['S', 'L', 'K'];
  return { id: 'T5-4', title: 'SERA + LIA = KUSU', description: 'Sera(phina) + (Aure)lia = Kusu(ma).', difficulty: 5, equations: eqs, cells: buildCells(eqs, layout, leading), leadingLetters: leading, letters: letters(eqs), _solution: solution as any };
})();

const t5_5: Puzzle = (() => {
  const eqs = [makeEquation('eq1', 'WIJA + LIA', 'SERA')];
  const solution = { W: 1, I: 5, J: 3, A: 0, L: 9, S: 2, E: 4, R: 8 };
  const layout = {
    W: { q: -2, r: 0 }, I: { q: -1, r: 0 }, J: { q: 0, r: 0 }, A: { q: 1, r: 0 },
    L: { q: -2, r: 1 }, S: { q: -1, r: 1 }, E: { q: 0, r: 1 }, R: { q: 1, r: -1 },
  };
  const leading = ['W', 'L', 'S'];
  return { id: 'T5-5', title: 'WIJA + LIA = SERA', description: 'Wija(ya) + (Aure)lia = Sera(phina).', difficulty: 5, equations: eqs, cells: buildCells(eqs, layout, leading), leadingLetters: leading, letters: letters(eqs), _solution: solution as any };
})();

const t5_6: Puzzle = (() => {
  const eqs = [makeEquation('eq1', 'PATRA + SERA', 'AUREL')];
  const solution = { P: 2, A: 3, T: 4, R: 5, S: 8, E: 0, U: 1, L: 6 };
  const layout = {
    P: { q: -2, r: 0 }, A: { q: -1, r: 0 }, T: { q: 0, r: 0 }, R: { q: 1, r: 0 },
    S: { q: -2, r: 1 }, E: { q: -1, r: 1 }, U: { q: 0, r: 1 }, L: { q: 1, r: -1 },
  };
  const leading = ['P', 'S', 'A'];
  return { id: 'T5-6', title: 'PATRA + SERA = AUREL', description: 'Patra + Sera(phina) = Aurel(ia).', difficulty: 5, equations: eqs, cells: buildCells(eqs, layout, leading), leadingLetters: leading, letters: letters(eqs), _solution: solution as any };
})();

const t5_7: Puzzle = (() => {
  const eqs = [makeEquation('eq1', 'WIJA + SUMA', 'PATRA')];
  const solution = { W: 2, I: 4, J: 6, A: 0, S: 7, U: 8, M: 9, P: 1, T: 3, R: 5 };
  const layout = {
    W: { q: -2, r: 0 }, I: { q: -1, r: 0 }, J: { q: 0, r: 0 }, A: { q: 1, r: 0 }, S: { q: 2, r: 0 },
    U: { q: -2, r: 1 }, M: { q: -1, r: 1 }, P: { q: 0, r: 1 }, T: { q: 1, r: -1 }, R: { q: 2, r: -1 },
  };
  const leading = ['W', 'S', 'P'];
  return { id: 'T5-7', title: 'WIJA + SUMA = PATRA', description: 'Wija(ya) + (Ku)suma = Patra.', difficulty: 5, equations: eqs, cells: buildCells(eqs, layout, leading), leadingLetters: leading, letters: letters(eqs), _solution: solution as any };
})();

// ============================================================
// Exported library
// ============================================================

export const PUZZLE_LIBRARY: Puzzle[] = [
  t1_1, t1_2, t1_3, t1_4,
  t2_1, t2_2, t2_3, t2_4,
  t3_1, t3_2,
  t4_1, t4_2,
  t5_1, t5_2, t5_3, t5_4, t5_5, t5_6, t5_7,
];

export function getPuzzleById(id: string): Puzzle | undefined {
  return PUZZLE_LIBRARY.find(p => p.id === id);
}

export function getPuzzlesByDifficulty(difficulty: 1 | 2 | 3 | 4 | 5): Puzzle[] {
  return PUZZLE_LIBRARY.filter(p => p.difficulty === difficulty);
}

