import { useEffect } from 'react';
import { useGameStore } from './store/gameStore';
import { useT } from './i18n';
import HexCanvas from './components/HexCanvas';
import CandidatePanel from './components/CandidatePanel';
import EquationList from './components/EquationList';
import HintConsole from './components/HintConsole';
import ScoreBar from './components/ScoreBar';
import LangSwitch from './components/LangSwitch';
import { CompletionModal, MenuModal, InstructionsModal } from './components/Modals';
import './styles/global.css';

// Decorative hero cluster — the same tiles the game uses.
const HERO = [
  { l: 'H', x: -1, y: 0, s: 'idle' }, { l: 'E', x: 0, y: -1, s: 'selected' },
  { l: '7', x: 1, y: 0, s: 'locked' }, { l: 'X', x: 0, y: 1, s: 'idle' },
  { l: '3', x: 2, y: -1, s: 'locked' }, { l: 'C', x: -2, y: 1, s: 'idle' },
];

function Landing() {
  const { loadPuzzle, openMenu, openInstructions } = useGameStore();
  const t = useT();

  const start = () => {
    loadPuzzle(0);
    let seen = false;
    try { seen = localStorage.getItem('hexcrypt.seen') === '1'; } catch { /* ignore */ }
    if (!seen) setTimeout(openInstructions, 450);
  };

  return (
    <main className="landing">
      <div className="landing-lang"><LangSwitch /></div>

      <div className="hero-cluster" aria-hidden>
        {HERO.map((h, i) => (
          <div
            key={i}
            className={`hero-tile ${h.s}`}
            style={{ ['--x' as string]: h.x, ['--y' as string]: h.y, animationDelay: `${i * 0.12}s` }}
          >
            {h.l}
          </div>
        ))}
      </div>

      <h1 className="landing-title">Hex<span>Crypt</span></h1>
      <p className="landing-tag">{t('land.tag')}</p>
      <p className="landing-sub">{t('land.sub')}</p>

      <div className="landing-actions">
        <button className="btn primary big" onClick={start}>{t('land.start')}</button>
        <button className="btn soft big" onClick={openMenu}>{t('land.browse')}</button>
        <button className="btn ghost big" onClick={openInstructions}>{t('land.how')}</button>
      </div>
    </main>
  );
}

export default function App() {
  const { puzzle, undo, redo, openMenu } = useGameStore();

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === 'z' && !e.shiftKey) { e.preventDefault(); undo(); }
      else if (mod && (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z'))) { e.preventDefault(); redo(); }
      else if (e.key === 'Escape') {
        // Esc closes whichever dialog is open first; otherwise opens the puzzle list.
        const s = useGameStore.getState();
        if (s.showInstructionsModal) s.closeInstructions();
        else if (s.showMenuModal) s.closeMenu();
        else if (s.showCompletionModal) s.dismissCompletion();
        else openMenu();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [undo, redo, openMenu]);

  return (
    <div className="app">
      <div className="ambient" aria-hidden><i /><i /><i /></div>
      {!puzzle ? (
        <Landing />
      ) : (
        <div className="game">
          <ScoreBar />
          <div className="stage">
            <div className="canvas-area"><HexCanvas /></div>
            <aside className="sidebar">
              <CandidatePanel />
              <EquationList />
              <HintConsole />
            </aside>
          </div>
        </div>
      )}
      <CompletionModal />
      <MenuModal />
      <InstructionsModal />
      <footer className="credit">&copy; {new Date().getFullYear()} Wijaya Kusuma </footer>
    </div>
  );
}
