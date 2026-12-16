import { CABIN_BASE_COST, FIRE_WOOD_COST } from '../game/data';
import * as E from '../game/engine';
import { useGame } from '../game/store';
import { PixelIcon } from './PixelIcon';

export function BuildingPanel() {
  const s = useGame((st) => st);
  const kind = s.ui.selectedBuilding;
  if (!kind) return null;

  const close = () => s.selectBuilding(null);
  const wood = s.resources.wood;
  const raw = s.resources.squirrelMeat;

  let icon = 'tent';
  let title = 'Tent';
  let desc = '';
  let body: React.ReactNode = null;

  if (kind === 'tent') {
    const c = E.cabinCost(s);
    const can = wood >= c.cost;
    icon = 'tent';
    title = 'Tent';
    desc = 'Canvas, pine poles, and stubbornness. It keeps the rain off — for now.';
    const parts = [`Base cost ${CABIN_BASE_COST}`];
    if (c.skillSaved > 0) parts.push(`building skill −${c.skillSaved}`);
    if (c.progress > 0) parts.push(`build duty −${c.progress}`);
    body = (
      <>
        <div className="bp-upgrade">
          <div className="bp-upgrade-name">
            <PixelIcon name="build" size={18} />
            <span>One-room cabin · Base Lv {s.base.level + 1}</span>
          </div>
          <p className="bp-desc">
            Log walls and a real door. Shelter for one idle hand — they recover stamina far faster
            by the fire (defense 12 instead of 4).
          </p>
          <div className="bp-cost">
            <span className={can ? '' : 'short'}>
              {c.cost} wood
            </span>
            <span className="bp-cost-note">
              ({parts.join(' · ')} · you have {wood})
            </span>
          </div>
          <button className="btn primary" disabled={!can} onClick={() => s.upgradeTent()}>
            {can ? `Raise the cabin — ${c.cost} wood` : `Needs ${c.cost} wood — you have ${wood}`}
          </button>
          {!can && (
            <p className="field-note">
              Send a longer quest for more wood. Build duty also shaves the price.
            </p>
          )}
        </div>
      </>
    );
  } else if (kind === 'cabin') {
    const restfulId = E.cabinRestfulCharId(s);
    const restful = s.roster.find((c) => c.id === restfulId);
    icon = 'build';
    title = 'One-Room Cabin';
    desc =
      'Log walls, a warm window, a real door. One idle hand at camp recovers stamina quickly here, and the walls make raids far less likely to succeed (defense 12).';
    body = (
      <p className="bp-status">
        {restful
          ? `${restful.name} is resting deeply by the fire.`
          : 'Leave one hand idle and they will recover stamina fast by the fire.'}
      </p>
    );
  } else {
    icon = 'fire';
    if (!s.base.fireLit) {
      const can = wood >= FIRE_WOOD_COST;
      title = 'Cold Campfire';
      desc = 'A ring of stones and a pile of charred logs. It wants wood and a spark.';
      body = (
        <>
          <button className="btn primary" disabled={!can} onClick={() => s.lightFire()}>
            {can ? `Light the fire — ${FIRE_WOOD_COST} wood` : `Needs ${FIRE_WOOD_COST} wood — you have ${wood}`}
          </button>
          {!can && <p className="field-note">Send a quest to bring back more wood.</p>}
        </>
      );
    } else {
      title = 'Campfire';
      desc = 'The fire is lit. Warmth lifts the mood of everyone at camp — and it cooks raw squirrel.';
      const can = raw >= 1;
      body = (
        <>
          <button className="btn primary" disabled={!can} onClick={() => s.cookOne()}>
            {can ? 'Cook squirrel — 1 raw' : 'Nothing raw to cook'}
          </button>
          {!can && (
            <p className="field-note">
              Quests longer than 5 minutes can bring back squirrel meat. Assign a Cook so the fire
              works while you are away.
            </p>
          )}
          {!can && s.resources.cookedSquirrel > 0 && (
            <p className="bp-status">Cooked squirrel in store: {s.resources.cookedSquirrel}</p>
          )}
        </>
      );
    }
  }

  return (
    <div className="building-panel pixel-panel" role="dialog" aria-label={title}>
      <div className="bp-head">
        <PixelIcon name={icon} size={22} />
        <h3 className="bp-title">{title}</h3>
        <button className="icon-btn" onClick={close} aria-label="Close">
          ✕
        </button>
      </div>
      <p className="bp-desc">{desc}</p>
      {body}
    </div>
  );
}
