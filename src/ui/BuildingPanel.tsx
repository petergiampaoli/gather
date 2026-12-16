import { CABIN_BASE_COST, FIRE_WOOD_COST } from '../game/data';
import * as E from '../game/engine';
import { useGame } from '../game/store';
import { UiIcon } from './UiIcon';

export function BuildingPanel() {
  const s = useGame((st) => st);
  const kind = s.ui.selectedBuilding;
  if (!kind) return null;

  const close = () => s.selectBuilding(null);
  const wood = s.resources.wood;
  const raw = s.resources.squirrelMeat;
  const fireLit = s.base.fireLit;

  const isCabin = kind === 'cabin' || s.base.hasCabin;

  // Fire & cooking live inside the tent / cabin now that the campfire sprite is gone.
  const fireSection = (
    <div className="bp-fire">
      <div className="bp-sub">
        <UiIcon name="fire" size={16} />
        <span>{fireLit ? 'The fire is burning inside.' : 'It is cold and dark.'}</span>
      </div>
      {fireLit ? (
        <>
          <button className="btn primary" disabled={raw < 1} onClick={() => s.cookOne()}>
            {raw >= 1 ? 'Cook squirrel — 1 raw' : 'Nothing raw to cook'}
          </button>
          {raw < 1 && (
            <p className="field-note">
              Quests longer than 5 minutes can bring back squirrel meat. Assign a Cook so the fire works
              while you are away.
            </p>
          )}
        </>
      ) : (
        <>
          <button
            className="btn primary"
            disabled={wood < FIRE_WOOD_COST}
            onClick={() => s.lightFire()}
          >
            {wood >= FIRE_WOOD_COST
              ? `Light the fire — ${FIRE_WOOD_COST} wood`
              : `Needs ${FIRE_WOOD_COST} wood — you have ${wood}`}
          </button>
          {wood < FIRE_WOOD_COST && (
            <p className="field-note">Send a quest to bring back more wood.</p>
          )}
        </>
      )}
    </div>
  );

  let body: React.ReactNode;
  let desc: string;
  let title: string;
  let icon: string;

  if (!isCabin) {
    const c = E.cabinCost(s);
    const can = wood >= c.cost;
    icon = 'tent';
    title = 'Tent';
    desc = 'Canvas, pine poles, and stubbornness. The only thing between you and the dark.';
    const parts = [`Base cost ${CABIN_BASE_COST}`];
    if (c.skillSaved > 0) parts.push(`building skill −${c.skillSaved}`);
    if (c.progress > 0) parts.push(`build duty −${c.progress}`);
    body = (
      <>
        {fireSection}
        <div className="bp-upgrade">
          <div className="bp-upgrade-name">
            <UiIcon name="build" size={16} />
            <span>One-room cabin · Base Lv {s.base.level + 1}</span>
          </div>
          <p className="bp-desc">
            Log walls and a real door. Shelter for one idle hand — they recover stamina far faster by
            the fire (defense 12 instead of 4).
          </p>
          <div className="bp-cost">
            <span className={can ? '' : 'short'}>{c.cost} wood</span>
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
  } else {
    const restfulId = E.cabinRestfulCharId(s);
    const restful = s.roster.find((c) => c.id === restfulId);
    icon = 'tent';
    title = 'One-Room Cabin';
    desc =
      'Log walls, a warm window, a real door. One idle hand at camp recovers stamina quickly here, and the walls make raids far less likely to succeed (defense 12).';
    body = (
      <>
        <p className="bp-status">
          {restful
            ? `${restful.name} is resting deeply by the fire.`
            : 'Leave one hand idle and they will recover stamina fast by the fire.'}
        </p>
        {fireSection}
      </>
    );
  }

  return (
    <div className="building-panel pixel-panel" role="dialog" aria-label={title}>
      <div className="bp-head">
        <UiIcon name={icon} size={20} />
        <h3 className="bp-title">{title}</h3>
        <button className="icon-btn bp-close" onClick={close} aria-label="Close">
          <UiIcon name="x" size={18} />
        </button>
      </div>
      <p className="bp-desc">{desc}</p>
      {body}
    </div>
  );
}
