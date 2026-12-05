import { useEffect } from 'react';
import { useGameStore } from '../store/gameStore';
import { PUZZLE_LIBRARY } from '../engine/puzzleLibrary';
import { useLang, useT } from '../i18n';
import LangSwitch from './LangSwitch';
import { IconClose, IconStar } from './Icons';

function formatTime(ms: number): string {
  const s = Math.floor(ms / 1000);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

type Rating = 'perfect' | 'excellent' | 'good' | 'complete';
function scoreRating(score: { contradictions: number; hintsUsed: number; undosUsed: number }): { r: Rating; stars: number } {
  const total = score.contradictions + score.hintsUsed * 2 + score.undosUsed;
  if (total === 0) return { r: 'perfect', stars: 3 };
  if (total <= 2) return { r: 'excellent', stars: 3 };
  if (total <= 5) return { r: 'good', stars: 2 };
  return { r: 'complete', stars: 1 };
}

// ============================================================
// Completion
// ============================================================

const CONFETTI = Array.from({ length: 26 }, (_, i) => ({
  left: (i * 37) % 100,
  delay: (i % 9) * 0.12,
  dur: 2.2 + (i % 5) * 0.35,
  hue: ['#8b6bff', '#3ee6b4', '#ffc857', '#ff7ac8', '#4f8bff'][i % 5],
  rot: (i * 53) % 360,
}));

export function CompletionModal() {
  const { score, showCompletionModal, dismissCompletion, nextPuzzle, currentPuzzleIndex } = useGameStore();
  const t = useT();
  if (!showCompletionModal) return null;

  const { r, stars } = scoreRating(score);
  const hasNext = currentPuzzleIndex < PUZZLE_LIBRARY.length - 1;

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="done-title">
      <div className="confetti" aria-hidden>
        {CONFETTI.map((c, i) => (
          <i key={i} style={{ left: `${c.left}%`, background: c.hue, animationDelay: `${c.delay}s`, animationDuration: `${c.dur}s`, transform: `rotate(${c.rot}deg)` }} />
        ))}
      </div>
      <div className="modal celebrate">
        <div className="stars" aria-label={`${stars} / 3`}>
          {[0, 1, 2].map(i => (
            <span key={i} className={i < stars ? 'on' : ''} style={{ animationDelay: `${0.25 + i * 0.18}s` }}><IconStar size={46} /></span>
          ))}
        </div>
        <h1 id="done-title" className="modal-title">{t('done.solved')}</h1>
        <p className={`rating rating-${r}`}>{t(`rate.${r}` as 'rate.perfect')}</p>

        <div className="result-grid">
          <div><span>{t('done.time')}</span><b>{score.completionTime ? formatTime(score.completionTime) : '--:--'}</b></div>
          <div><span>{t('done.errors')}</span><b className={score.contradictions ? 'bad' : ''}>{score.contradictions}</b></div>
          <div><span>{t('done.hints')}</span><b>{score.hintsUsed}</b></div>
          <div><span>{t('done.undos')}</span><b>{score.undosUsed}</b></div>
        </div>

        {r === 'perfect' && <p className="perfect-note">{t('done.perfect')}</p>}

        <div className="modal-actions">
          <button className="btn ghost" onClick={dismissCompletion}>{t('done.review')}</button>
          {hasNext && <button className="btn primary" onClick={nextPuzzle}>{t('done.next')} →</button>}
        </div>
      </div>
    </div>
  );
}

// ============================================================
// Puzzle menu
// ============================================================

export function MenuModal() {
  const { showMenuModal, closeMenu, loadPuzzle, currentPuzzleIndex } = useGameStore();
  const t = useT();
  if (!showMenuModal) return null;

  const tiers = [1, 2, 3, 4, 5].map(d => ({ tier: d, puzzles: PUZZLE_LIBRARY.filter(p => p.difficulty === d) }));

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="menu-title" onMouseDown={e => e.target === e.currentTarget && closeMenu()}>
      <div className="modal wide">
        <div className="modal-head">
          <h1 id="menu-title" className="modal-title sm">{t('menu.title')}</h1>
          <button className="icon-btn" onClick={closeMenu} aria-label={t('close')}><IconClose /></button>
        </div>

        <div className="menu-scroll">
          {tiers.map(({ tier, puzzles }) => (
            <div key={tier} className="tier-block">
              <div className={`tier-title tier-${tier}`}><span className="tier-chip">{['I', 'II', 'III', 'IV', 'V'][tier - 1]}</span>{t(`tier.${tier}` as 'tier.1')}</div>
              <div className="puzzle-grid">
                {puzzles.map((p, i) => {
                  const idx = PUZZLE_LIBRARY.indexOf(p);
                  return (
                    <button
                      key={p.id}
                      className={`puzzle-card ${idx === currentPuzzleIndex ? 'current' : ''}`}
                      onClick={() => { loadPuzzle(idx); closeMenu(); }}
                    >
                      <span className="puzzle-num">{i + 1}</span>
                      <span className="puzzle-name">{p.title}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ============================================================
// How to play — fully bilingual (EN / ID)
// ============================================================

const GUIDE = {
  en: {
    title: 'How to play',
    goalH: 'Your goal',
    goal: 'Each letter stands for one hidden digit (0–9). Work out every digit so that all the equations are true.',
    stepsH: 'Three simple steps',
    steps: [
      ['Tap a tile', 'Select a letter on the board (or click an equation to light up its tiles).'],
      ['Narrow it down', 'Tap digits on the keypad to cross out what it can\u2019t be. Greyed digits are already ruled out by logic.'],
      ['Lock it in', 'When only one digit is left, press Lock. Solved tiles turn green and glow.'],
    ],
    rulesH: 'The rules',
    rules: [
      ['Every letter is different', 'Two letters never share a digit. If A = 1, then B can\u2019t be 1.'],
      ['No leading zeros', 'The first letter of a word can\u2019t be 0. Those tiles wear a ≠0 badge.'],
      ['Equations must balance', 'Add the words up as numbers — the total must match the result exactly.'],
    ],
    legendH: 'Reading the board',
    legend: ['Unknown', 'Selected', 'Locked', 'Conflict', 'Can\u2019t be 0'],
    keysH: 'Shortcuts',
    keys: [['Ctrl + Z', 'Undo'], ['Ctrl + Y', 'Redo'], ['Esc', 'Puzzle list / close']],
    tip: 'Every puzzle can be solved by logic alone. Stuck? Ask the Logic coach for a hint — it explains why, never just the answer.',
    ok: 'Got it, let\u2019s play',
  },
  id: {
    title: 'Cara bermain',
    goalH: 'Tujuanmu',
    goal: 'Setiap huruf mewakili satu angka tersembunyi (0–9). Temukan semua angkanya sampai semua persamaan bernilai benar.',
    stepsH: 'Tiga langkah mudah',
    steps: [
      ['Ketuk sebuah petak', 'Pilih huruf di papan (atau klik persamaan untuk menyorot petak-petaknya).'],
      ['Persempit pilihan', 'Ketuk angka di keypad untuk mencoret yang mustahil. Angka abu-abu sudah dicoret oleh logika.'],
      ['Kunci jawabannya', 'Saat tinggal satu angka, tekan Kunci. Petak yang benar berubah hijau dan bercahaya.'],
    ],
    rulesH: 'Aturan',
    rules: [
      ['Setiap huruf berbeda', 'Dua huruf tidak boleh punya angka yang sama. Jika A = 1, maka B tidak boleh 1.'],
      ['Tanpa nol di depan', 'Huruf pertama sebuah kata tidak boleh 0. Petaknya diberi lencana ≠0.'],
      ['Persamaan harus seimbang', 'Jumlahkan kata-kata sebagai bilangan — hasilnya harus sama persis dengan jawabannya.'],
    ],
    legendH: 'Membaca papan',
    legend: ['Belum tahu', 'Dipilih', 'Terkunci', 'Bentrok', 'Tidak boleh 0'],
    keysH: 'Pintasan',
    keys: [['Ctrl + Z', 'Urungkan'], ['Ctrl + Y', 'Ulangi'], ['Esc', 'Daftar puzzle / tutup']],
    tip: 'Setiap puzzle bisa diselesaikan hanya dengan logika. Buntu? Minta petunjuk ke Pelatih logika — ia menjelaskan alasannya, bukan sekadar jawaban.',
    ok: 'Mengerti, ayo main',
  },
} as const;

const LEGEND_STYLES = ['idle', 'selected', 'locked', 'error', 'lead'] as const;
const LEGEND_FACE = ['A', 'B', '7', 'C', 'D'];

export function InstructionsModal() {
  const { showInstructionsModal, closeInstructions } = useGameStore();
  const lang = useLang(s => s.lang);
  const g = GUIDE[lang];

  useEffect(() => {
    if (showInstructionsModal) {
      try { localStorage.setItem('hexcrypt.seen', '1'); } catch { /* ignore */ }
    }
  }, [showInstructionsModal]);

  if (!showInstructionsModal) return null;

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="howto-title" onMouseDown={e => e.target === e.currentTarget && closeInstructions()}>
      <div className="modal wide guide">
        <div className="modal-head">
          <h1 id="howto-title" className="modal-title sm">{g.title}</h1>
          <div className="modal-head-right">
            <LangSwitch />
            <button className="icon-btn" onClick={closeInstructions} aria-label={lang === 'en' ? 'Close' : 'Tutup'}><IconClose /></button>
          </div>
        </div>

        <div className="guide-scroll" key={lang}>
          <section className="guide-goal">
            <h3>{g.goalH}</h3>
            <p>{g.goal}</p>
            <div className="example-eq" aria-hidden>
              <span>A</span><i>+</i><span>A</span><i>=</i><span>B</span>
              <em>→</em>
              <span className="ok">1</span><i>+</i><span className="ok">1</span><i>=</i><span className="ok">2</span>
            </div>
          </section>

          <section>
            <h3>{g.stepsH}</h3>
            <ol className="steps">
              {g.steps.map(([h, p], i) => (
                <li key={i}><span className="step-n">{i + 1}</span><div><b>{h}</b><p>{p}</p></div></li>
              ))}
            </ol>
          </section>

          <section>
            <h3>{g.rulesH}</h3>
            <ul className="rules">
              {g.rules.map(([h, p], i) => (<li key={i}><b>{h}</b><p>{p}</p></li>))}
            </ul>
          </section>

          <section>
            <h3>{g.legendH}</h3>
            <div className="legend-row">
              {g.legend.map((label, i) => (
                <div key={i} className="legend-cell">
                  <div className={`legend-tile ${LEGEND_STYLES[i]}`}>{LEGEND_FACE[i]}{LEGEND_STYLES[i] === 'lead' && <em>≠0</em>}</div>
                  <span>{label}</span>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h3>{g.keysH}</h3>
            <div className="keys-row">
              {g.keys.map(([k, v]) => (<div key={k}><kbd>{k}</kbd><span>{v}</span></div>))}
            </div>
          </section>

          <p className="guide-tip">{g.tip}</p>
        </div>

        <div className="modal-actions">
          <button className="btn primary" onClick={closeInstructions}>{g.ok}</button>
        </div>
      </div>
    </div>
  );
}
