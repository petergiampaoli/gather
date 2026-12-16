import { AREAS, AREA_LIST, MAP_PATHS, RESOURCES } from '../game/data';
import { useGame } from '../game/store';
import type { AreaId, ResourceId } from '../game/types';
import { UiIcon } from './UiIcon';

/** The shared world-map board (used by the Map view and the quest location picker). */
export function MapBoard({
  selected,
  onSelect,
  picker = false,
}: {
  selected: AreaId;
  onSelect: (id: AreaId) => void;
  picker?: boolean;
}) {
  const areas = useGame((s) => s.areas);
  const quests = useGame((s) => s.quests);
  const activeScout = (areaId: AreaId) => quests.find((q) => q.kind === 'scout' && q.areaId === areaId);

  return (
    <div className={`map-box ${picker ? 'picker' : ''}`}>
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
            className={`map-node ${known ? 'known' : 'unknown'} ${selected === a.id ? 'selected' : ''}`}
            style={{ left: `${a.mapPos.x}%`, top: `${a.mapPos.y}%` }}
            onClick={() => onSelect(a.id)}
          >
            <span className="map-node-ring">
              {known ? <UiIcon name={a.icon} size={24} /> : <span className="map-q">?</span>}
              {scouting && (
                <span className="map-node-scout">
                  <UiIcon name="compass" size={11} />
                </span>
              )}
            </span>
            <span className="map-node-name">{known ? a.name : scouting ? 'Scouting…' : '???'}</span>
          </button>
        );
      })}
      <div className="map-fog map-fog-a" aria-hidden="true" />
      <div className="map-fog map-fog-b" aria-hidden="true" />
    </div>
  );
}

export function ResourceChips({ areaId }: { areaId: AreaId }) {
  const area = AREAS[areaId];
  const resources = Object.keys(area.yields(60)) as ResourceId[];
  return (
    <div className="map-res-list">
      {resources.map((rid) => {
        const req = area.requiresTool?.[rid];
        return (
          <span className={`map-res ${req ? 'gated' : ''}`} key={rid}>
            <UiIcon name={RESOURCES[rid].icon} size={15} />
            {RESOURCES[rid].name}
            {req && <em>needs pickaxe</em>}
          </span>
        );
      })}
    </div>
  );
}
