import { useState } from 'react';
import { AREAS, AREA_LIST } from '../game/data';
import * as E from '../game/engine';
import { useGame } from '../game/store';
import type { AreaId } from '../game/types';
import { MapBoard, ResourceChips } from './MapBoard';
import { UiIcon } from './UiIcon';

export function WorldMapView() {
  const areas = useGame((s) => s.areas);
  const quests = useGame((s) => s.quests);
  const gameTime = useGame((s) => s.gameTime);
  const planQuest = useGame((s) => s.planQuest);
  const planScout = useGame((s) => s.planScout);
  const rushQuest = useGame((s) => s.rushQuest);

  const [sel, setSel] = useState<AreaId>('woods');
  const area = AREAS[sel];
  const known = areas[sel].discovered;
  const discoveredCount = AREA_LIST.filter((a) => areas[a.id].discovered).length;
  const activeScout = quests.find((q) => q.kind === 'scout' && q.areaId === sel);

  return (
    <div className="view map-view">
      <p className="sheet-sub">
        {discoveredCount} of {AREA_LIST.length} places known. Send a scout to chart the rest.
      </p>

      <MapBoard selected={sel} onSelect={setSel} />

      <section className="panel map-detail">
        {known ? (
          <>
            <div className="map-detail-head">
              <UiIcon name={area.icon} size={22} />
              <div>
                <h2 className="map-detail-name">{area.name}</h2>
                <span className="map-detail-state">Known ground</span>
              </div>
            </div>
            <p className="area-desc">{area.desc}</p>
            <ResourceChips areaId={sel} />
            <button className="btn primary" onClick={() => planQuest(sel)}>
              Plan a quest here
            </button>
          </>
        ) : (
          <>
            <div className="map-detail-head">
              <span className="map-q-big">?</span>
              <div>
                <h2 className="map-detail-name">Uncharted ground</h2>
                <span className="map-detail-state">Nobody has walked here yet</span>
              </div>
            </div>
            <p className="area-desc">
              The trees hide whatever is there. Scouting takes 15 minutes and always comes back with
              the place’s name — sometimes with something more.
            </p>
            {activeScout ? (
              <>
                <p className="scout-active">
                  Scouting in progress — back in{' '}
                  {E.fmtRemaining(activeScout.completesAt - gameTime)}.
                </p>
                <div className="picker-actions">
                  <button className="btn primary" onClick={() => rushQuest(activeScout.id)}>
                    Finish now — free
                  </button>
                  <button className="btn ghost" onClick={() => planScout(sel)}>
                    Open Explore
                  </button>
                </div>
              </>
            ) : (
              <div className="picker-actions">
                <button className="btn primary" onClick={() => planScout(sel)}>
                  Scout from Explore
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
