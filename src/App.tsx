import { useGame } from './game/store';
import { CharacterCreation } from './ui/CharacterCreation';
import { GameShell } from './ui/GameShell';
import { IntroScreen } from './ui/IntroScreen';
import { TitleScreen } from './ui/TitleScreen';

export function App() {
  const phase = useGame((s) => s.phase);
  if (phase === 'intro') return <IntroScreen />;
  if (phase === 'creation') return <CharacterCreation />;
  if (phase === 'playing') return <GameShell />;
  return <TitleScreen />;
}
