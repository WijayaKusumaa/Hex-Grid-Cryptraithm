// ============================================================
// Zustand Game State Store
// Single source of truth for all game state.
// Uses immer for immutable updates.
// ============================================================

import { create } from 'zustand';
import { produce } from 'immer';
import type {
  Puzzle, Letter, Digit,
  HintMessage, ScoreState, AnimationEvent, AxialCoord,
} from '../engine/types';
import { propagate } from '../engine/constraintPropagation';
import { generateHint } from '../engine/hintEngine';
import { PUZZLE_LIBRARY } from '../engine/puzzleLibrary';

// ============================================================
// Store shape
// ============================================================

interface HistoryEntry {
  assignments: [Letter, Digit][];
  candidates: [Letter, number[]][];
}

export interface GameStore {
  // Puzzle
  puzzle: Puzzle | null;
  currentPuzzleIndex: number;

  // Player state
  assignments: Map<Letter, Digit>;
  candidates: Map<Letter, Set<Digit>>;
  selectedLetter: Letter | null;

  // History
  history: HistoryEntry[];
  historyIndex: number;

  // UI
  highlightedEquationIds: string[];
  contradictions: Set<Letter>;
  solvedEquationIds: Set<string>;

  // Hints
  hintLog: HintMessage[];
  lastHintId: string | null;

  // Scoring
  score: ScoreState;

  // Animations
  pendingAnimations: AnimationEvent[];

  // Computed
  isComplete: boolean;
  showCompletionModal: boolean;
  showMenuModal: boolean;
  showInstructionsModal: boolean;

  // Actions
  loadPuzzle: (index: number) => void;
  selectLetter: (letter: Letter | null) => void;
  toggleCandidate: (letter: Letter, digit: Digit) => void;
  confirmAssignment: (letter: Letter, digit: Digit) => void;
  clearAssignment: (letter: Letter) => void;
  requestHint: () => void;
  undo: () => void;
  redo: () => void;
  highlightEquation: (equationId: string | null) => void;
  dismissCompletion: () => void;
  openMenu: () => void;
  closeMenu: () => void;
  openInstructions: () => void;
  closeInstructions: () => void;
  nextPuzzle: () => void;
}

// ============================================================
// Helpers
// ============================================================

function buildInitialCandidates(puzzle: Puzzle): Map<Letter, Set<Digit>> {
  const m = new Map<Letter, Set<Digit>>();
  for (const letter of puzzle.letters) {
    const domain = new Set<Digit>([0,1,2,3,4,5,6,7,8,9] as Digit[]);
    if (puzzle.leadingLetters.includes(letter)) domain.delete(0);
    m.set(letter, domain);
  }
  return m;
}

function mapToEntry(
  assignments: Map<Letter, Digit>,
  candidates: Map<Letter, Set<Digit>>,
): HistoryEntry {
  return {
    assignments: [...assignments.entries()],
    candidates: [...candidates.entries()].map(([k, v]) => [k, [...v]]),
  };
}

function entryToMaps(entry: HistoryEntry): {
  assignments: Map<Letter, Digit>;
  candidates: Map<Letter, Set<Digit>>;
} {
  return {
    assignments: new Map(entry.assignments),
    candidates: new Map(entry.candidates.map(([k, v]) => [k, new Set(v as Digit[])])),
  };
}

function checkAllEquationsSolved(
  puzzle: Puzzle,
  assignments: Map<Letter, Digit>,
): Set<string> {
  const solved = new Set<string>();
  for (const eq of puzzle.equations) {
    const allLetters = [...eq.terms.flat(), ...eq.result];
    if (allLetters.every(l => assignments.has(l))) {
      // Verify equation
      let sum = 0;
      for (const term of eq.terms) {
        let val = 0;
        for (const l of term) val = val * 10 + (assignments.get(l) ?? 0);
        sum += val;
      }
      let res = 0;
      for (const l of eq.result) res = res * 10 + (assignments.get(l) ?? 0);
      if (sum === res) solved.add(eq.id);
    }
  }
  return solved;
}

function checkContradictions(
  puzzle: Puzzle,
  assignments: Map<Letter, Digit>,
  candidates: Map<Letter, Set<Digit>>,
): Set<Letter> {
  const contradictions = new Set<Letter>();
  // All-different violations
  const digitToLetters = new Map<Digit, Letter[]>();
  for (const [letter, digit] of assignments) {
    if (!digitToLetters.has(digit)) digitToLetters.set(digit, []);
    digitToLetters.get(digit)!.push(letter);
  }
  for (const [, ls] of digitToLetters) {
    if (ls.length > 1) ls.forEach(l => contradictions.add(l));
  }
  // Empty domain
  for (const [letter, domain] of candidates) {
    if (!assignments.has(letter) && domain.size === 0) contradictions.add(letter);
  }
  // Propagation failure
  const result = propagate(assignments, candidates, puzzle);
  if (!result.ok) {
    // Find letters that cause the contradiction
    for (const elim of result.eliminations) contradictions.add(elim.letter);
  }
  return contradictions;
}

function checkIsComplete(
  puzzle: Puzzle,
  assignments: Map<Letter, Digit>,
): boolean {
  if (assignments.size !== puzzle.letters.length) return false;
  // Check all-different
  const used = new Set<Digit>();
  for (const [, d] of assignments) {
    if (used.has(d)) return false;
    used.add(d);
  }
  // Check equations
  for (const eq of puzzle.equations) {
    let sum = 0;
    for (const term of eq.terms) {
      let val = 0;
      for (const l of term) val = val * 10 + (assignments.get(l) ?? -1);
      sum += val;
    }
    let res = 0;
    for (const l of eq.result) res = res * 10 + (assignments.get(l) ?? -1);
    if (sum !== res) return false;
  }
  return true;
}

// ============================================================
// Store
// ============================================================

export const useGameStore = create<GameStore>((set, get) => ({
  puzzle: null,
  currentPuzzleIndex: 0,
  assignments: new Map(),
  candidates: new Map(),
  selectedLetter: null,
  history: [],
  historyIndex: -1,
  highlightedEquationIds: [],
  contradictions: new Set(),
  solvedEquationIds: new Set(),
  hintLog: [],
  lastHintId: null,
  score: {
    startTime: 0,
    contradictions: 0,
    hintsUsed: 0,
    undosUsed: 0,
    completed: false,
    completionTime: null,
  },
  pendingAnimations: [],
  isComplete: false,
  showCompletionModal: false,
  showMenuModal: false,
  showInstructionsModal: false,

  // -------------------------------------------------------
  loadPuzzle: (index: number) => {
    const puzzle = PUZZLE_LIBRARY[index];
    if (!puzzle) return;
    const candidates = buildInitialCandidates(puzzle);
    // Run initial propagation
    const propResult = propagate(new Map(), candidates, puzzle);
    const initCandidates = propResult.ok ? propResult.candidates : candidates;
    const initialEntry = mapToEntry(new Map(), initCandidates);
    set({
      puzzle,
      currentPuzzleIndex: index,
      assignments: new Map(),
      candidates: initCandidates,
      selectedLetter: null,
      history: [initialEntry],
      historyIndex: 0,
      highlightedEquationIds: [],
      contradictions: new Set(),
      solvedEquationIds: new Set(),
      hintLog: [],
      lastHintId: null,
      isComplete: false,
      showCompletionModal: false,
      score: {
        startTime: Date.now(),
        contradictions: 0,
        hintsUsed: 0,
        undosUsed: 0,
        completed: false,
        completionTime: null,
      },
      pendingAnimations: [],
    });
  },

  // -------------------------------------------------------
  selectLetter: (letter) => set({ selectedLetter: letter }),

  // -------------------------------------------------------
  toggleCandidate: (letter, digit) => {
    const { puzzle, assignments, candidates, history, historyIndex } = get();
    if (!puzzle || assignments.has(letter)) return;

    const newCandidates = new Map(candidates);
    const domain = new Set(newCandidates.get(letter) ?? []);
    if (domain.has(digit)) domain.delete(digit);
    else domain.add(digit);
    newCandidates.set(letter, domain);

    // Propagate
    const propResult = propagate(assignments, newCandidates, puzzle);
    const finalCandidates = propResult.ok ? propResult.candidates : newCandidates;
    const contradictions = checkContradictions(puzzle, assignments, finalCandidates);

    // Truncate future history
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(mapToEntry(assignments, finalCandidates));

    set({
      candidates: finalCandidates,
      contradictions,
      history: newHistory,
      historyIndex: newHistory.length - 1,
      score: produce(get().score, s => {
        if (contradictions.size > 0) s.contradictions++;
      }),
    });
  },

  // -------------------------------------------------------
  confirmAssignment: (letter, digit) => {
    const { puzzle, assignments, candidates, history, historyIndex } = get();
    if (!puzzle) return;

    const newAssignments = new Map(assignments);
    newAssignments.set(letter, digit);

    // Run propagation with new assignment
    const newCandidates = new Map(candidates);
    const domain = new Set<Digit>([digit]);
    newCandidates.set(letter, domain);

    const propResult = propagate(newAssignments, newCandidates, puzzle);
    const finalCandidates = propResult.ok ? propResult.candidates : newCandidates;
    const contradictions = checkContradictions(puzzle, newAssignments, finalCandidates);
    const solvedEquationIds = checkAllEquationsSolved(puzzle, newAssignments);
    const isComplete = checkIsComplete(puzzle, newAssignments);

    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(mapToEntry(newAssignments, finalCandidates));

    const anim: AnimationEvent = {
      type: contradictions.has(letter) ? 'contradiction' : 'confirm_lock',
      target: { q: 0, r: 0 } as AxialCoord,
      digit,
      startTime: Date.now(),
      duration: 180,
    };

    set(produce((state: GameStore) => {
      state.assignments = newAssignments;
      state.candidates = finalCandidates;
      state.contradictions = contradictions;
      state.solvedEquationIds = solvedEquationIds;
      state.isComplete = isComplete;
      state.showCompletionModal = isComplete;
      state.history = newHistory;
      state.historyIndex = newHistory.length - 1;
      state.pendingAnimations = [...state.pendingAnimations, anim];
      if (contradictions.size > 0) state.score.contradictions++;
      if (isComplete) {
        state.score.completed = true;
        state.score.completionTime = Date.now() - state.score.startTime;
      }
    }));
  },

  // -------------------------------------------------------
  clearAssignment: (letter) => {
    const { puzzle, assignments, candidates, history, historyIndex } = get();
    if (!puzzle || !assignments.has(letter)) return;

    const newAssignments = new Map(assignments);
    newAssignments.delete(letter);

    // Restore domain
    const newCandidates = new Map(candidates);
    const restoredDomain = new Set<Digit>([0,1,2,3,4,5,6,7,8,9] as Digit[]);
    if (puzzle.leadingLetters.includes(letter)) restoredDomain.delete(0);
    newCandidates.set(letter, restoredDomain);

    const propResult = propagate(newAssignments, newCandidates, puzzle);
    const finalCandidates = propResult.ok ? propResult.candidates : newCandidates;
    const contradictions = checkContradictions(puzzle, newAssignments, finalCandidates);
    const solvedEquationIds = checkAllEquationsSolved(puzzle, newAssignments);

    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(mapToEntry(newAssignments, finalCandidates));

    set({
      assignments: newAssignments,
      candidates: finalCandidates,
      contradictions,
      solvedEquationIds,
      isComplete: false,
      history: newHistory,
      historyIndex: newHistory.length - 1,
    });
  },

  // -------------------------------------------------------
  requestHint: () => {
    const { puzzle, assignments, candidates } = get();
    if (!puzzle) return;

    const hint = generateHint(assignments, candidates, puzzle);
    if (!hint) return;

    set(produce((state: GameStore) => {
      state.hintLog = [...state.hintLog, hint];
      state.lastHintId = hint.id;
      state.score.hintsUsed++;
      // Highlight related letters
      state.selectedLetter = hint.relatedLetters[0] ?? state.selectedLetter;
      state.highlightedEquationIds = hint.relatedEquationIds;
    }));
  },

  // -------------------------------------------------------
  undo: () => {
    const { history, historyIndex } = get();
    if (historyIndex <= 0) return;
    const entry = history[historyIndex - 1];
    const { assignments, candidates } = entryToMaps(entry);
    set(produce((state: GameStore) => {
      state.assignments = assignments;
      state.candidates = candidates;
      state.historyIndex--;
      state.contradictions = new Set();
      state.isComplete = false;
      state.score.undosUsed++;
    }));
  },

  // -------------------------------------------------------
  redo: () => {
    const { history, historyIndex } = get();
    if (historyIndex >= history.length - 1) return;
    const entry = history[historyIndex + 1];
    const { assignments, candidates } = entryToMaps(entry);
    set(produce((state: GameStore) => {
      state.assignments = assignments;
      state.candidates = candidates;
      state.historyIndex++;
    }));
  },

  // -------------------------------------------------------
  highlightEquation: (equationId) => {
    set({ highlightedEquationIds: equationId ? [equationId] : [] });
  },

  // -------------------------------------------------------
  dismissCompletion: () => set({ showCompletionModal: false }),
  openMenu: () => set({ showMenuModal: true }),
  closeMenu: () => set({ showMenuModal: false }),
  openInstructions: () => set({ showInstructionsModal: true }),
  closeInstructions: () => set({ showInstructionsModal: false }),

  nextPuzzle: () => {
    const { currentPuzzleIndex } = get();
    const next = (currentPuzzleIndex + 1) % PUZZLE_LIBRARY.length;
    get().loadPuzzle(next);
  },
}));

