// ============================================================
// Constraint Propagation Engine
//
// Mirrors human expert reasoning steps:
// 1. Apply leading-digit constraints
// 2. All-different elimination
// 3. Column-carry analysis
// 4. Forced-value detection
// 5. Every elimination comes with a human-readable reason
//
// This engine powers BOTH the solver AND the hint system.
// The same logic the engine uses to prune domains is what
// the hint system explains to the player in plain language.
// ============================================================

import type {
  Puzzle, Letter, Digit, Assignment, CandidateMap,
  PropagationResult, Elimination, EliminationReason,
} from './types';
import { deepCloneCandidates } from './cspSolver';

// ============================================================
// Main propagation entry point
// ============================================================

export function propagate(
  assignment: Assignment,
  candidates: CandidateMap,
  puzzle: Puzzle,
): PropagationResult {
  const cands = deepCloneCandidates(candidates);
  const eliminations: Elimination[] = [];

  let changed = true;
  while (changed) {
    changed = false;

    // Step 1: Leading digit constraints
    for (const letter of puzzle.leadingLetters) {
      const domain = cands.get(letter);
      if (!domain) continue;
      if (domain.has(0)) {
        domain.delete(0);
        const reason: EliminationReason = { type: 'leading_zero', letter };
        eliminations.push({ letter, digit: 0, reason });
        changed = true;
        if (domain.size === 0) return { ok: false, candidates: cands, eliminations };
      }
    }

    // Step 2: All-different — if a letter is confirmed (size=1 or assigned),
    // remove that digit from all peers
    for (const [letter, domain] of cands) {
      const confirmedDigit: Digit | undefined =
        assignment.has(letter)
          ? assignment.get(letter)
          : domain.size === 1
          ? [...domain][0]
          : undefined;

      if (confirmedDigit === undefined) continue;

      for (const [other, otherDomain] of cands) {
        if (other === letter) continue;
        if (assignment.has(other)) continue;
        if (otherDomain.has(confirmedDigit)) {
          otherDomain.delete(confirmedDigit);
          const reason: EliminationReason = {
            type: 'all_different',
            conflictLetter: letter,
            digit: confirmedDigit,
          };
          eliminations.push({ letter: other, digit: confirmedDigit, reason });
          changed = true;
          if (otherDomain.size === 0) return { ok: false, candidates: cands, eliminations };
        }
      }
    }

    // Step 3: Column carry analysis per equation
    for (const eq of puzzle.equations) {
      const result = propagateEquationCarries(eq, assignment, cands);
      if (!result.ok) return { ok: false, candidates: cands, eliminations };
      for (const elim of result.eliminations) {
        const domain = cands.get(elim.letter);
        if (domain && domain.has(elim.digit)) {
          domain.delete(elim.digit);
          eliminations.push(elim);
          changed = true;
          if (domain.size === 0) return { ok: false, candidates: cands, eliminations };
        }
      }
    }

    // Step 4: Forced values — if domain shrinks to 1, register as confirmed
    for (const [letter, domain] of cands) {
      if (domain.size === 1 && !assignment.has(letter)) {
        const onlyDigit = [...domain][0];
        const reason: EliminationReason = {
          type: 'forced_value',
          letter,
          onlyDigit,
        };
        // Announce but don't add to assignment here — caller handles that
        // Just ensure downstream all-different will catch it
        eliminations.push({ letter, digit: onlyDigit, reason });
      }
    }
  }

  return { ok: true, candidates: cands, eliminations };
}

// ============================================================
// Column-carry propagation for a single equation
// Works column by column from the rightmost (ones) position.
// Each column's sum determines what digits are possible and
// what carry flows to the next column.
// ============================================================

function propagateEquationCarries(
  eq: { id: string; terms: string[][]; result: string[] },
  assignment: Assignment,
  cands: CandidateMap,
): { ok: boolean; eliminations: Elimination[] } {
  const eliminations: Elimination[] = [];
  const maxLen = Math.max(...eq.terms.map(t => t.length), eq.result.length);

  let carryMin = 0;
  let carryMax = 0;

  for (let col = 0; col < maxLen; col++) {
    // Gather domains for this column position
    const termLetters: Letter[] = [];
    for (const term of eq.terms) {
      const idx = term.length - 1 - col;
      if (idx >= 0) termLetters.push(term[idx]);
    }
    const resultIdx = eq.result.length - 1 - col;
    const resultLetter = resultIdx >= 0 ? eq.result[resultIdx] : null;

    // Compute min/max achievable sum for this column
    let colMin = carryMin;
    let colMax = carryMax;
    for (const l of termLetters) {
      const d = assignment.get(l);
      if (d !== undefined) {
        colMin += d;
        colMax += d;
      } else {
        const domain = cands.get(l);
        if (!domain || domain.size === 0) return { ok: false, eliminations };
        colMin += Math.min(...domain);
        colMax += Math.max(...domain);
      }
    }

    // Constrain result digit
    if (resultLetter) {
      const rDigit = assignment.get(resultLetter);
      if (rDigit !== undefined) {
        // Result is known — prune term digits that can't produce this result digit
        const achievable = new Set<number>();
        for (let s = colMin; s <= colMax; s++) {
          if (s % 10 === rDigit) achievable.add(s);
        }
        if (achievable.size === 0) return { ok: false, eliminations };
        // Narrow carry for next column
        const carries = [...achievable].map(s => Math.floor(s / 10));
        carryMin = Math.min(...carries);
        carryMax = Math.max(...carries);
      } else {
        // Result is unknown — prune impossible digits from result domain
        const domain = cands.get(resultLetter);
        if (!domain) continue;
        const possibleResultDigits = new Set<Digit>();
        for (let s = colMin; s <= colMax; s++) {
          possibleResultDigits.add((s % 10) as Digit);
        }
        const toRemove: Digit[] = [];
        for (const d of domain) {
          if (!possibleResultDigits.has(d)) toRemove.push(d);
        }
        for (const d of toRemove) {
          eliminations.push({
            letter: resultLetter,
            digit: d,
            reason: {
              type: 'equation_carry',
              equationId: eq.id,
              detail: `Column ${col + 1} sum range [${colMin},${colMax}] cannot produce digit ${d} in the result position`,
            },
          });
        }
        // Update carry range
        carryMin = Math.floor(colMin / 10);
        carryMax = Math.floor(colMax / 10);
      }
    } else {
      // Past result length — carry must be 0
      if (carryMin > 0) {
        // Total overflow — equation is impossible with current domains
        return { ok: false, eliminations };
      }
      carryMin = 0;
      carryMax = 0;
    }
  }

  return { ok: true, eliminations };
}

// ============================================================
// Single-step propagation for hint generation
// Returns the FIRST new elimination with its reason.
// Used by the hint engine to explain one deduction at a time.
// ============================================================

export function findNextDeduction(
  assignment: Assignment,
  candidates: CandidateMap,
  puzzle: Puzzle,
): Elimination | null {
  const result = propagate(assignment, candidates, puzzle);
  for (const elim of result.eliminations) {
    // Return only eliminations that are new (not yet reflected in candidates)
    const domain = candidates.get(elim.letter);
    if (domain && domain.has(elim.digit)) {
      return elim;
    }
  }
  return null;
}
