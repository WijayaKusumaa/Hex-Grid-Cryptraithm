// ============================================================
// Hint Engine
//
// Never reveals the answer.
// Explains WHY a digit is impossible or required.
// Teaches the player to reason like the solver does.
//
// Each hint is one logical deduction step, phrased in the
// language of constraint satisfaction.
// ============================================================

import type {
  Puzzle, Letter, Digit, Assignment, CandidateMap,
  HintMessage, EliminationReason,
} from './types';
import { findNextDeduction } from './constraintPropagation';

let hintCounter = 0;

export function generateHint(
  assignment: Assignment,
  candidates: CandidateMap,
  puzzle: Puzzle,
): HintMessage | null {
  const deduction = findNextDeduction(assignment, candidates, puzzle);
  if (!deduction) {
    // No elimination available — try to find forced values
    return generateForcedValueHint(assignment, candidates, puzzle);
  }

  const text = explainElimination(deduction.letter, deduction.digit, deduction.reason, puzzle);
  return {
    id: `hint-${++hintCounter}`,
    timestamp: Date.now(),
    severity: 'constraint',
    text,
    relatedLetters: getRelatedLetters(deduction.reason, deduction.letter),
    relatedEquationIds: getRelatedEquations(deduction.reason),
  };
}

// ============================================================
// Force-value hints: when a letter's domain is reduced to 1
// ============================================================

function generateForcedValueHint(
  assignment: Assignment,
  candidates: CandidateMap,
  puzzle: Puzzle,
): HintMessage | null {
  for (const letter of puzzle.letters) {
    if (assignment.has(letter)) continue;
    const domain = candidates.get(letter);
    if (domain && domain.size === 1) {
      const digit = [...domain][0];
      return {
        id: `hint-${++hintCounter}`,
        timestamp: Date.now(),
        severity: 'deduction',
        text: `After eliminating all contradictions, ${letter} can only be ${digit}. ` +
              `Every other digit either conflicts with an already-assigned letter or ` +
              `violates an equation column constraint. This is a forced value — not a guess.`,
        relatedLetters: [letter],
        relatedEquationIds: candidates.get(letter) ? [] : [],
      };
    }
  }

  // No forced values — give a structural hint
  return generateStructuralHint(assignment, candidates, puzzle);
}

// ============================================================
// Structural hints: guide the player toward productive analysis
// ============================================================

function generateStructuralHint(
  _assignment: Assignment,
  candidates: CandidateMap,
  puzzle: Puzzle,
): HintMessage | null {
  // Find the letter with the smallest domain (MRV)
  let minDomain = Infinity;
  let mrvLetter: Letter | null = null;
  for (const [letter, domain] of candidates) {
    if (domain.size < minDomain && domain.size > 1) {
      minDomain = domain.size;
      mrvLetter = letter;
    }
  }

  if (mrvLetter) {
    const domain = candidates.get(mrvLetter)!;
    const domainList = [...domain].join(', ');
    const eqNames = puzzle.cells
      .find(c => c.letter === mrvLetter)
      ?.equationIds.map(id =>
        puzzle.equations.find(e => e.id === id)?.id ?? id
      ).join(', ') ?? '';

    return {
      id: `hint-${++hintCounter}`,
      timestamp: Date.now(),
      severity: 'info',
      text: `Focus on letter ${mrvLetter}. ` +
            `It currently has only ${domain.size} candidates: {${domainList}}. ` +
            `Analyze how each candidate value propagates through ` +
            `${eqNames ? `equation${eqNames.includes(',') ? 's' : ''} ${eqNames}` : 'its equations'} ` +
            `— one of these values will create an irreconcilable contradiction.`,
      relatedLetters: [mrvLetter],
      relatedEquationIds: puzzle.cells.find(c => c.letter === mrvLetter)?.equationIds ?? [],
    };
  }

  return {
    id: `hint-${++hintCounter}`,
    timestamp: Date.now(),
    severity: 'info',
    text: 'Examine the ones column of each equation. ' +
          'The sum of the rightmost digits modulo 10 must equal the rightmost result digit. ' +
          'This often creates the tightest constraints and is the best starting point.',
    relatedLetters: [],
    relatedEquationIds: puzzle.equations.map(e => e.id),
  };
}

// ============================================================
// Convert a typed EliminationReason to human language
// ============================================================

function explainElimination(
  letter: Letter,
  digit: Digit,
  reason: EliminationReason,
  puzzle: Puzzle,
): string {
  switch (reason.type) {
    case 'leading_zero':
      return `${letter} cannot be 0. ` +
             `It appears as the leftmost letter in a word, which would give that word a leading zero. ` +
             `By definition, no number is written with a leading zero, so ${letter} ∈ {1–9}.`;

    case 'all_different':
      return `${letter} cannot be ${digit}. ` +
             `${reason.conflictLetter} has already been confirmed as ${reason.digit}. ` +
             `Every letter in a cryptarithm represents a unique digit — ` +
             `no two letters may share the same value.`;

    case 'equation_carry': {
      const eqTitle = puzzle.equations.find(e => e.id === reason.equationId)
        ? formatEquation(puzzle.equations.find(e => e.id === reason.equationId)!)
        : reason.equationId;
      return `${letter} cannot be ${digit}. ` +
             `In equation [${eqTitle}], ` +
             `${reason.detail}. ` +
             `The column arithmetic — including carry from the previous column — ` +
             `makes this digit impossible in that position.`;
    }

    case 'forced_value':
      return `${letter} is now forced to ${reason.onlyDigit}. ` +
             `Every other digit has been eliminated by constraint propagation. ` +
             `This is a logical consequence, not a guess.`;

    case 'arc_consistency': {
      const eqTitle = puzzle.equations.find(e => e.id === reason.equationId)
        ? formatEquation(puzzle.equations.find(e => e.id === reason.equationId)!)
        : reason.equationId;
      return `${letter} cannot be ${digit}. ` +
             `Arc consistency analysis of equation [${eqTitle}] shows: ` +
             `${reason.detail}.`;
    }
  }
}

function formatEquation(eq: { terms: string[][]; result: string[] }): string {
  const termStrs = eq.terms.map(t => t.join(''));
  return `${termStrs.join(' + ')} = ${eq.result.join('')}`;
}

function getRelatedLetters(reason: EliminationReason, primary: Letter): Letter[] {
  switch (reason.type) {
    case 'all_different': return [primary, reason.conflictLetter];
    default: return [primary];
  }
}

function getRelatedEquations(reason: EliminationReason): string[] {
  switch (reason.type) {
    case 'equation_carry': return [reason.equationId];
    case 'arc_consistency': return [reason.equationId];
    default: return [];
  }
}
