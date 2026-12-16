import { useEffect, useRef } from 'react';
import * as E from '../../game/engine';
import { useGame } from '../../game/store';
import { BuildingPanel } from '../BuildingPanel';
import { BaseScene, type SceneState } from './BaseScene';

function pickSceneState(s: ReturnType<typeof useGame.getState>): SceneState {
  return {
    base: s.base,
    roster: s.roster,
    settings: s.settings,
    selectedBuilding: s.ui.selectedBuilding,
  };
}

export function BaseView() {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let cancelled = false;
    let scene: BaseScene | null = null;
    scene = new BaseScene(host, {
      onSelectBuilding: (kind) => useGame.getState().selectBuilding(kind),
      onSelectCharacter: (id) => useGame.getState().openModal({ type: 'character', id }),
    });
    scene.init().then(() => {
      if (!cancelled && scene) scene.sync(pickSceneState(useGame.getState()));
    });
    const unsub = useGame.subscribe((s) => {
      if (!cancelled) scene?.sync(pickSceneState(s));
    });
    return () => {
      cancelled = true;
      unsub();
      scene?.destroy();
      scene = null;
    };
  }, []);

  const mood = useGame((s) => E.campMood(s));
  const selected = useGame((s) => s.ui.selectedBuilding);

  return (
    <div className={`base-view mood-${mood}`}>
      <div ref={hostRef} className="base-canvas-host" />
      <div className="base-tint" aria-hidden="true" />
      <div className="base-fog" aria-hidden="true" />
      <div className="base-vignette" aria-hidden="true" />
      <div className="base-hud">
        <span className={`camp-chip mood-chip-${mood}`}>
          <span className="camp-dot" />
          {E.CAMP_MOOD_LABEL[mood]}
        </span>
      </div>
      {selected && <BuildingPanel />}
    </div>
  );
}
