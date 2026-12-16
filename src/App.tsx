import { useEffect, useState } from 'react';
import { useGame } from './game/store';
import { CharacterCreation } from './ui/CharacterCreation';
import { GameShell } from './ui/GameShell';
import { IntroScreen } from './ui/IntroScreen';
import { SplashScreen } from './ui/SplashScreen';
import { TitleScreen } from './ui/TitleScreen';

export function App() {
  const phase = useGame((s) => s.phase);
  const [booted, setBooted] = useState(false);

  useEffect(() => {
    const s = useGame.getState();
    // Returning players never see the menu: quick splash → straight into the base.
    if (s.roster.length > 0) s.setPhase('splash');
    setBooted(true);
  }, []);

  if (!booted) return <div className="boot-cover" />;

  if (phase === 'intro') return <IntroScreen />;
  if (phase === 'creation') return <CharacterCreation />;
  if (phase === 'splash') return <SplashScreen />;
  if (phase === 'playing') return <GameShell />;
  return <TitleScreen />;
}
