import { useState, useEffect } from 'react';
import { useGameStore } from '../store/gameStore';
import { useT } from '../i18n';
import LangSwitch from './LangSwitch';
import { IconGrid, IconHelp, IconUndo, IconRedo, IconCheck, IconClock } from './Icons';

function useLiveTimer(startTime: number, completed: boolean): string {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    if (completed) return;
    const id = setInterval(() => setElapsed(Date.now() - startTime), 1000);
    return () => clearInterval(id);
  }, [startTime, completed]);
  const s = Math.floor(elapsed / 1000);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

const TIER_ROMAN: Record<number, string> = { 1: 'I', 2: 'II', 3: 'III', 4: 'IV', 5: 'V' };

export default function ScoreBar() {
  const { puzzle, score, undo, redo, openMenu, openInstructions, historyIndex, history } = useGameStore();
  const timer = useLiveTimer(score.startTime, score.completed);
  const t = useT();
  if (!puzzle) return null;

  return (
    <header className="topbar" role="banner">
      <div className="topbar-left">
        <button className="icon-btn" onClick={openMenu} title={t('bar.menu')} aria-label={t('bar.menu')}><IconGrid /></button>
        <div className="puzzle-id">
          <span className={`tier-chip tier-${puzzle.difficulty}`}>{TIER_ROMAN[puzzle.difficulty]}</span>
          <span className="puzzle-title">{puzzle.title}</span>
        </div>
      </div>

      <div className={`timer-pill ${score.completed ? 'done' : ''}`} aria-label={`Time ${timer}`}>
        {score.completed ? <IconCheck size={16} /> : <IconClock size={16} />}
        <span>{timer}</span>
      </div>

      <div className="topbar-right">
        <div className="stat-chips">
          <div className={`stat-chip ${score.contradictions > 0 ? 'bad' : ''}`}><b>{score.contradictions}</b><span>{t('bar.errors')}</span></div>
          <div className="stat-chip"><b>{score.hintsUsed}</b><span>{t('bar.hints')}</span></div>
          <div className="stat-chip"><b>{score.undosUsed}</b><span>{t('bar.undos')}</span></div>
        </div>
        <button className="icon-btn" onClick={undo} disabled={historyIndex <= 0} title={t('bar.undo')} aria-label={t('bar.undo')}><IconUndo /></button>
        <button className="icon-btn" onClick={redo} disabled={historyIndex >= history.length - 1} title={t('bar.redo')} aria-label={t('bar.redo')}><IconRedo /></button>
        <LangSwitch />
        <button className="icon-btn accent" onClick={openInstructions} title={t('bar.help')} aria-label={t('bar.help')}><IconHelp /></button>
      </div>
    </header>
  );
}
