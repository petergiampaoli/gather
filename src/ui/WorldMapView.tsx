import { useMemo, useState } from 'react';
import { AREAS, AREA_LIST, MAP_PATHS, RESOURCES } from '../game/data';
import * as E from '../game/engine';
import { useGame } from '../game/store';
import type { AreaId, ResourceId } from '../game/types';
import { PixelIcon } from './PixelIcon';

export function WorldMapView() {
  const areas = useGame((s) => s.areas);
  const roster = useGame((s) => s.roster);
  const quests = useGame((s) => s.quests);
  const gameTime = useGame((s) => s.gameTime);
  const sendScout = useGame((s) => s.sendScout);
  const planQuest = useGame((s) => s.planQuest);

  const [sel, setSel] = useState<AreaId>('woods');
  const [scoutId, setScoutId] = useState<string>('');

  const available = useMemo(() => roster.filter((c) => c.status === 'available'), [roster]);
  const chosenScout = available.find((c) => c.id === scoutId)?.id ?? available[0]?.id ?? '';
  const area = AREAS[sel];
  const discoveredCount = AREA_LIST.filter((a) => areas[a.id].discovered).length;

  const activeScout = (areaId: AreaId) =>
    quests.find((q) => q.kind === 'scout' && q.areaId === areaId);

  const resourcesAt = (a: (typeof AREA_LIST)[number]): ResourceId[] =>
    Object.keys(a.yields(60)) as ResourceId[];

  return (
    <div className="view map-view">
      <header className="view-head">
        <h1>The Woods</h1>
        <p className="muted">
          {discoveredCount} of {AREA_LIST.length} places known. Send a scout to chart the rest.
        </p>
      </header>

      <div className="map-box">
        <svg className="map-paths" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {MAP_PATHS.map(([a, b], i) => {
            const pa = AREAS[a].mapPos;
            const pb = AREAS[b].mapPos;
            const bothKnown = areas[a].discovered && areas[b].discovered;
            return (
              <line
                key={i}
                x1={pa.x}
                y1={pa.y}
                x2={pb.x}
                y2={pb.y}
                stroke={bothKnown ? '#c9853f' : '#4d6355'}
                strokeOpacity={bothKnown ? 0.65 : 0.35}
                strokeWidth={bothKnown ? 0.7 : 0.5}
                strokeDasharray="2 2.4"
                vectorEffect="non-scaling-stroke"
              />
            );
          })}
        </svg>

        {AREA_LIST.map((a) => {
          const known = areas[a.id].discovered;
          const scouting = activeScout(a.id);
          return (
            <button
              key={a.id}
              className={`map-node ${known ? 'known' : 'unknown'} ${sel === a.id ? 'selected' : ''}`}
              style={{ left: `${a.mapPos.x}%`, top: `${a.mapPos.y}%` }}
              onClick={() => setSel(a.id)}
            >
              <span className="map-node-ring">
                {known ? <PixelIcon name={a.icon} size={28} /> : <span className="map-q">?</span>}
                {scouting && <span className="map-node-scout">⌛</span>}
              </span>
              <span className="map-node-name">{known ? a.name : scouting ? 'Scouting…' : '???'}</span>
            </button>
          );
        })}
        <div className="map-fog map-fog-a" aria-hidden="true" />
        <div className="map-fog map-fog-b" aria-hidden="true" />
      </div>

      <section className="panel map-detail">
        {areas[sel].discovered ? (
          <>
            <div className="map-detail-head">
              <PixelIcon name={area.icon} size={28} />
              <div>
                <h2 className="map-detail-name">{area.name}</h2>
                <span className="map-detail-state">Known ground</span>
              </div>
            </div>
            <p className="area-desc">{area.desc}</p>
            <div className="map-res-list">
              {resourcesAt(area).map((rid) => {
                const req = area.requiresTool?.[rid];
                return (
                  <span className={`map-res ${req ? 'gated' : ''}`} key={rid}>
                    <PixelIcon name={RESOURCES[rid].icon} size={16} />
                    {RESOURCES[rid].name}
                    {req && <em>needs pickaxe</em>}
                  </span>
                );
              })}
            </div>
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
              The trees hide whatever is there. Send a hand to scout it — 15 minutes, and they come
              back with a name for the place. Sometimes they bring something back.
            </p>
            {activeScout(sel) ? (
              <p className="scout-active">
                Scouting in progress — back in {E.fmtRemaining(activeScout(sel)!.completesAt - gameTime)}.
              </p>
            ) : available.length === 0 ? (
              <p className="empty-note">No one is free to scout right now.</p>
            ) : (
              <div className="scout-form">
                <select
                  className="task-select scout-select"
                  value={chosenScout}
                  onChange={(e) => setScoutId(e.target.value)}
                  aria-label="Who scouts"
                >
                  {available.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} — Lv {c.level}
                    </option>
                  ))}
                </select>
                <button className="btn primary" onClick={() => sendScout(sel, chosenScout)}>
                  Send Scout — 15m
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
