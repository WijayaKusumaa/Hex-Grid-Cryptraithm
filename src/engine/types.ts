// ============================================================
// Core domain types for Hex-Grid Cryptarithm
// ============================================================

export type Letter = string; // single uppercase character A-Z
export type Digit = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

// Axial hex coordinate (cube coordinates projected to 2D)
export interface AxialCoord {
  q: number;
  r: number;
}

// A word in a cryptarithm (e.g. "SEND" = ['S','E','N','D'])
export type Word = Letter[];

// One equation: sum of terms equals result
export interface Equation {
  id: string;
  terms: Word[];   // addends (left-hand side)
  result: Word;    // sum (right-hand side)
}

// A single hexagonal cell on the board
export interface HexCell {
  coord: AxialCoord;
  letter: Letter;
  equationIds: string[]; // which equations this cell participates in
  isLeading: boolean;    // leading digit — cannot be 0
}

// The complete puzzle description (no solution embedded)
export interface Puzzle {
  id: string;
  title: string;
  description: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
  equations: Equation[];
  cells: HexCell[];
  leadingLetters: Letter[];
  letters: Letter[]; // all unique letters
  // hidden — only used by verifier after completion
  _solution: Record<Letter, Digit>;
}

// ============================================================
// Solver / CSP types
// ============================================================

export type Assignment = Map<Letter, Digit>;
export type CandidateMap = Map<Letter, Set<Digit>>;

export interface SolverResult {
  solved: boolean;
  assignment: Assignment;
  uniqueSolution: boolean;
}

export interface PropagationResult {
  ok: boolean; // false = contradiction found
  candidates: CandidateMap;
  eliminations: Elimination[];
}

export interface Elimination {
  letter: Letter;
  digit: Digit;
  reason: EliminationReason;
}

export type EliminationReason =
  | { type: 'leading_zero'; letter: Letter }
  | { type: 'all_different'; conflictLetter: Letter; digit: Digit }
  | { type: 'equation_carry'; equationId: string; detail: string }
  | { type: 'forced_value'; letter: Letter; onlyDigit: Digit }
  | { type: 'arc_consistency'; equationId: string; detail: string };

// ============================================================
// Hint system
// ============================================================

export interface HintMessage {
  id: string;
  timestamp: number;
  severity: 'info' | 'constraint' | 'deduction';
  text: string;
  relatedLetters: Letter[];
  relatedEquationIds: string[];
}

// ============================================================
// Game state types
// ============================================================

export interface HistoryEntry {
  assignments: Assignment;
  candidates: CandidateMap;
}

export interface ScoreState {
  startTime: number;
  contradictions: number;
  hintsUsed: number;
  undosUsed: number;
  completed: boolean;
  completionTime: number | null;
}

// ============================================================
// Rendering types
// ============================================================

export type CellRenderState =
  | 'idle'
  | 'selected'
  | 'highlighted'
  | 'confirmed'
  | 'error'
  | 'solved';

export interface RenderCell {
  cell: HexCell;
  state: CellRenderState;
  confirmedDigit: Digit | null;
  candidates: Set<Digit>;
  pixelCenter: { x: number; y: number };
}

// ============================================================
// Animation
// ============================================================

export type AnimationType =
  | 'contradiction'
  | 'candidate_fade'
  | 'equation_solved'
  | 'confirm_lock';

export interface AnimationEvent {
  type: AnimationType;
  target: AxialCoord | string; // coord or equationId
  digit?: Digit;
  startTime: number;
  duration: number;
}
