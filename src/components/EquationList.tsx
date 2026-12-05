import React from 'react';
import { useGameStore } from '../store/gameStore';
import { useT } from '../i18n';
import { IconCheck } from './Icons';

function formatWord(word: string[], assignments: Map<string, number>): React.ReactNode {
  return word.map((letter, i) => {
    const digit = assignments.get(letter);
    return (
      <span key={i} className={`eq-ch ${digit !== undefined ? 'known' : ''}`} title={digit !== undefined ? `${letter}=${digit}` : letter}>
        {digit !== undefined ? digit : letter}
      </span>
    );
  });
}

export default function EquationList() {
  const { puzzle, assignments, solvedEquationIds, highlightedEquationIds, highlightEquation } = useGameStore();
  const t = useT();
  if (!puzzle) return null;

  return (
    <section className="card equation-card">
      <div className="card-head">
        <h2>{t('eq.title')}</h2>
        <span className="count-pill">{solvedEquationIds.size}/{puzzle.equations.length}</span>
      </div>

      <div className="equation-list">
        {puzzle.equations.map(eq => {
          const solved = solvedEquationIds.has(eq.id);
          const hi = highlightedEquationIds.includes(eq.id);
          return (
            <button
              key={eq.id}
              className={`eq-row ${solved ? 'solved' : ''} ${hi ? 'hi' : ''}`}
              onClick={() => highlightEquation(hi ? null : eq.id)}
              aria-label={`${eq.terms.map(x => x.join('')).join(' + ')} = ${eq.result.join('')}`}
            >
              <div className="eq-body">
                {eq.terms.map((term, ti) => (
                  <React.Fragment key={ti}>
                    {ti > 0 && <span className="eq-op">+</span>}
                    <span className="eq-word">{formatWord(term, assignments)}</span>
                  </React.Fragment>
                ))}
                <span className="eq-op">=</span>
                <span className="eq-word">{formatWord(eq.result, assignments)}</span>
              </div>
              <span className="eq-state">{solved ? <IconCheck size={14} /> : null}</span>
            </button>
          );
        })}
      </div>

      <div className="symbol-map">
        <div className="mini-label">{t('eq.map')}</div>
        <div className="symbol-grid">
          {puzzle.letters.map(letter => {
            const d = assignments.get(letter);
            return (
              <div key={letter} className={`symbol ${d !== undefined ? 'known' : ''}`}>
                <span>{letter}</span><b>{d !== undefined ? d : '·'}</b>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
