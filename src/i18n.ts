import { create } from 'zustand';

// ============================================================
// Tiny i18n — English / Bahasa Indonesia
// ============================================================

export type Lang = 'en' | 'id';

const STORAGE_KEY = 'hexcrypt.lang';

function initialLang(): Lang {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'en' || saved === 'id') return saved;
  } catch { /* storage unavailable */ }
  return navigator.language?.toLowerCase().startsWith('id') ? 'id' : 'en';
}

interface LangState { lang: Lang; setLang: (l: Lang) => void; }

export const useLang = create<LangState>(set => ({
  lang: initialLang(),
  setLang: lang => {
    try { localStorage.setItem(STORAGE_KEY, lang); } catch { /* ignore */ }
    set({ lang });
  },
}));

const DICT = {
  // landing
  'land.tag':       { en: 'A logic puzzle on a honeycomb', id: 'Teka-teki logika di sarang lebah' },
  'land.sub':       { en: 'Every letter hides a digit. Crack the code using pure logic — no guessing needed.',
                      id: 'Setiap huruf menyembunyikan satu angka. Pecahkan kodenya dengan logika murni — tanpa menebak.' },
  'land.start':     { en: 'Start playing', id: 'Mulai bermain' },
  'land.browse':    { en: 'All puzzles', id: 'Semua puzzle' },
  'land.how':       { en: 'How to play', id: 'Cara bermain' },
  'land.example':   { en: 'Example', id: 'Contoh' },

  // top bar
  'bar.errors':     { en: 'Errors', id: 'Salah' },
  'bar.hints':      { en: 'Hints', id: 'Petunjuk' },
  'bar.undos':      { en: 'Undos', id: 'Undo' },
  'bar.menu':       { en: 'Puzzles', id: 'Puzzle' },
  'bar.help':       { en: 'How to play', id: 'Cara bermain' },
  'bar.undo':       { en: 'Undo (Ctrl+Z)', id: 'Urungkan (Ctrl+Z)' },
  'bar.redo':       { en: 'Redo (Ctrl+Y)', id: 'Ulangi (Ctrl+Y)' },

  // candidate panel
  'cand.title':     { en: 'Pick a digit', id: 'Pilih angka' },
  'cand.empty.t':   { en: 'Tap a tile to begin', id: 'Ketuk sebuah petak untuk mulai' },
  'cand.empty.s':   { en: 'Choose a letter on the board, then narrow down which digit it could be.',
                      id: 'Pilih huruf di papan, lalu persempit angka mana yang mungkin.' },
  'cand.remain':    { en: 'possible digits left', id: 'angka masih mungkin' },
  'cand.forced':    { en: 'Only one digit fits!', id: 'Hanya satu angka yang cocok!' },
  'cand.none':      { en: 'Contradiction — nothing fits', id: 'Kontradiksi — tidak ada yang cocok' },
  'cand.lock':      { en: 'Lock in', id: 'Kunci' },
  'cand.locked':    { en: 'Locked in', id: 'Terkunci' },
  'cand.clear':     { en: 'Clear', id: 'Hapus' },
  'cand.leading':   { en: 'First letter of a word — can\u2019t be 0', id: 'Huruf pertama kata — tidak boleh 0' },
  'cand.elim':      { en: 'ruled out', id: 'sudah dicoret' },

  // equations
  'eq.title':       { en: 'Equations', id: 'Persamaan' },
  'eq.map':         { en: 'Letter → digit', id: 'Huruf → angka' },

  // hints
  'hint.title':     { en: 'Logic coach', id: 'Pelatih logika' },
  'hint.empty':     { en: 'Stuck? Ask for a nudge. Hints explain the reasoning — they never hand you the answer.',
                      id: 'Buntu? Minta petunjuk. Petunjuk menjelaskan alur berpikir — bukan memberi jawaban.' },
  'hint.ask':       { en: 'Give me a hint', id: 'Beri petunjuk' },
  'hint.used':      { en: 'used', id: 'dipakai' },
  'hint.note':      { en: 'Hints are written in English', id: 'Teks petunjuk memakai bahasa Inggris' },

  // menu
  'menu.title':     { en: 'Choose a puzzle', id: 'Pilih puzzle' },
  'menu.tier':      { en: 'Tier', id: 'Tingkat' },
  'menu.level':     { en: 'Level', id: 'Level' },
  'tier.1':         { en: 'Warm-up', id: 'Pemanasan' },
  'tier.2':         { en: 'Easy', id: 'Mudah' },
  'tier.3':         { en: 'Tricky', id: 'Menantang' },
  'tier.4':         { en: 'Expert', id: 'Ahli' },
  'tier.5':         { en: 'MyKisah', id: 'MyKisah' },

  // completion
  'done.solved':    { en: 'Puzzle solved!', id: 'Puzzle selesai!' },
  'done.time':      { en: 'Time', id: 'Waktu' },
  'done.errors':    { en: 'Contradictions', id: 'Kontradiksi' },
  'done.hints':     { en: 'Hints used', id: 'Petunjuk dipakai' },
  'done.undos':     { en: 'Undos', id: 'Undo dipakai' },
  'done.review':    { en: 'Review board', id: 'Lihat papan' },
  'done.next':      { en: 'Next puzzle', id: 'Puzzle berikutnya' },
  'done.perfect':   { en: 'No errors, no hints, no undos. Pure logic!', id: 'Tanpa salah, petunjuk, atau undo. Logika murni!' },
  'rate.perfect':   { en: 'Perfect', id: 'Sempurna' },
  'rate.excellent': { en: 'Excellent', id: 'Luar biasa' },
  'rate.good':      { en: 'Good', id: 'Bagus' },
  'rate.complete':  { en: 'Complete', id: 'Selesai' },

  // misc
  'close':          { en: 'Close', id: 'Tutup' },
  'noPuzzle':       { en: 'No puzzle loaded', id: 'Belum ada puzzle' },
} as const;

export type TKey = keyof typeof DICT;

export function useT() {
  const lang = useLang(s => s.lang);
  return (key: TKey): string => DICT[key][lang];
}

/** Compact EN | ID switch used on the landing page, top bar and modal. */
export const LANG_LABEL: Record<Lang, string> = { en: 'EN', id: 'ID' };
