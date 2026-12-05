import { useRef, useEffect } from 'react';
import { useGameStore } from '../store/gameStore';
import { useT } from '../i18n';
import { IconBulb } from './Icons';

export default function HintConsole() {
  const { puzzle, hintLog, score, requestHint } = useGameStore();
  const feedRef = useRef<HTMLDivElement>(null);
  const t = useT();

  useEffect(() => {
    const el = feedRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [hintLog.length]);

  if (!puzzle) return null;

  return (
    <section className="card hint-card">
      <div className="card-head">
        <h2>{t('hint.title')}</h2>
        <span className="count-pill">{score.hintsUsed} {t('hint.used')}</span>
      </div>

      <div className="hint-feed" ref={feedRef} role="log" aria-live="polite">
        {hintLog.length === 0 ? (
          <p className="hint-empty">{t('hint.empty')}</p>
        ) : (
          hintLog.map((hint, i) => (
            <div key={hint.id} className={`hint-bubble ${hint.severity} ${i === hintLog.length - 1 ? 'latest' : ''}`}>
              {hint.relatedLetters.length > 0 && (
                <div className="hint-letters">
                  {hint.relatedLetters.map(l => <span key={l}>{l}</span>)}
                </div>
              )}
              <p>{hint.text}</p>
            </div>
          ))
        )}
      </div>

      <button className="btn soft hint-btn" onClick={requestHint}>
        <IconBulb size={18} /> {t('hint.ask')}
      </button>
    </section>
  );
}
