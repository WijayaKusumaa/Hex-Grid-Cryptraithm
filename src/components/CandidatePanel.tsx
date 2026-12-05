import { useGameStore } from '../store/gameStore';
import { useT } from '../i18n';
import type { Digit } from '../engine/types';
import { IconLock } from './Icons';

// Keypad: 1-9 then 0. Greyed digits were ruled out by the solver.
const DIGIT_ORDER: Digit[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0];

export default function CandidatePanel() {
  const {
    puzzle, selectedLetter, assignments, candidates,
    contradictions, toggleCandidate, confirmAssignment, clearAssignment,
  } = useGameStore();
  const t = useT();

  if (!puzzle || !selectedLetter) {
    return (
      <section className="card candidate-card">
        <div className="card-head"><h2>{t('cand.title')}</h2></div>
        <div className="empty-state">
          <div className="empty-tile" aria-hidden>?</div>
          <strong>{t('cand.empty.t')}</strong>
          <p>{t('cand.empty.s')}</p>
        </div>
      </section>
    );
  }

  const isConfirmed = assignments.has(selectedLetter);
  const confirmedDigit = assignments.get(selectedLetter);
  const domain = candidates.get(selectedLetter) ?? new Set<Digit>();
  const isError = contradictions.has(selectedLetter);
  const isLeading = puzzle.cells.find(c => c.letter === selectedLetter)?.isLeading;
  const forced = domain.size === 1 ? [...domain][0] : null;

  return (
    <section className="card candidate-card">
      <div className="card-head">
        <h2>{t('cand.title')}</h2>
        <span className={`letter-pill ${isError ? 'bad' : isConfirmed ? 'ok' : ''}`}>{selectedLetter}</span>
      </div>

      {isConfirmed ? (
        <div className="locked-state">
          <div className="locked-digit" key={confirmedDigit}>{confirmedDigit}</div>
          <div className="locked-label"><IconLock size={14} /> {t('cand.locked')}</div>
          <button className="btn ghost" onClick={() => clearAssignment(selectedLetter)}>{t('cand.clear')}</button>
        </div>
      ) : (
        <>
          <div className="keypad">
            {DIGIT_ORDER.map(d => {
              const inDomain = domain.has(d);
              return (
                <button
                  key={d}
                  className={`key ${inDomain ? '' : 'out'} ${forced === d ? 'forced' : ''}`}
                  onClick={() => inDomain && toggleCandidate(selectedLetter, d)}
                  disabled={!inDomain}
                  aria-label={`${d}${inDomain ? '' : ` (${t('cand.elim')})`}`}
                  title={inDomain ? undefined : `${d} — ${t('cand.elim')}`}
                >
                  {d}
                </button>
              );
            })}
          </div>

          <p className={`domain-line ${domain.size === 0 ? 'bad' : forced !== null ? 'ok' : ''}`}>
            {domain.size === 0 ? t('cand.none')
              : forced !== null ? `✦ ${t('cand.forced')}`
              : `${domain.size} ${t('cand.remain')}`}
          </p>

          <button
            className="btn primary lock-btn"
            disabled={forced === null}
            onClick={() => forced !== null && confirmAssignment(selectedLetter, forced)}
          >
            <IconLock size={18} />
            {forced !== null ? `${t('cand.lock')} ${selectedLetter} = ${forced}` : t('cand.lock')}
          </button>
        </>
      )}

      {isLeading && <p className="note-line"><span className="mini-badge">≠0</span> {t('cand.leading')}</p>}
    </section>
  );
}
