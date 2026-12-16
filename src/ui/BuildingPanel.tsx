import { FIRE_WOOD_COST } from '../game/data';
import * as E from '../game/engine';
import { useGame } from '../game/store';
import { UiIcon } from './UiIcon';

export function BuildingPanel() {
  const s = useGame((st) => st);
  const selected = s.ui.selectedBuilding;
  if (!selected) return null;

  const close = () => s.selectBuilding(null);
  const wood = s.resources.wood;
  const raw = s.resources.squirrelMeat;
  const fireLit = s.base.fireLit;
  const effective = selected === 'tent' && s.base.hasCabin ? 'cabin' : selected;

  // fire section for the shelter (lighting only — cooking lives at the Cooking Station)
  const shelterFire = (
    <div className="bp-fire">
      <div className="bp-sub">
        <UiIcon name="fire" size={16} />
        <span>{fireLit ? 'The fire is burning inside.' : 'It is cold and dark.'}</span>
      </div>
      {!fireLit ? (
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
      ) : (
        <p className="field-note">
          {s.base.cookingStation
            ? 'Warmth and light. Cook at the Cooking Station beside the tent.'
            : 'Warmth and light. Build a Cooking Station from Construct to cook.'}
        </p>
      )}
    </div>
  );

  let icon = 'tent';
  let title = 'Tent';
  let desc = '';
  let body: React.ReactNode = null;

  if (effective === 'tent') {
    icon = 'tent';
    title = 'Tent';
    desc =
      'Canvas, pine poles, and stubbornness. The only thing between you and the dark. Room for 3 hands.';
    body = (
      <>
        {shelterFire}
        <div className="bp-upgrade">
          <div className="bp-upgrade-name">
            <UiIcon name="build" size={16} />
            <span>Construct</span>
          </div>
          <p className="bp-desc">
            Raise a one-room cabin, or build a Cooking Station — both live in the Construct tab.
          </p>
          <button
            className="btn"
            onClick={() => {
              s.selectBuilding(null);
              s.setView('construct');
            }}
          >
            Open Construct
          </button>
        </div>
      </>
    );
  } else if (effective === 'cabin') {
    const restfulId = E.cabinRestfulCharId(s);
    const restful = s.roster.find((c) => c.id === restfulId);
    icon = 'tent';
    title = 'One-Room Cabin';
    desc =
      'Log walls, a warm window, a real door. Room for 6 hands; one resting hand recovers stamina quickly by the fire, and the walls make raids far less likely to succeed (defense 12).';
    body = (
      <>
        <p className="bp-status">
          {restful
            ? `${restful.name} is resting deeply by the fire.`
            : 'Leave one hand resting and they will recover stamina fast by the fire.'}
        </p>
        {shelterFire}
      </>
    );
  } else if (effective === 'cookingStation') {
    icon = 'cook';
    title = 'Cooking Station';
    desc =
      'A tripod and a hanging iron pot over a stone hearth. Raw squirrel becomes food here — as long as the tent fire is burning.';
    const canCook = fireLit && raw >= 1;
    body = (
      <>
        {!fireLit ? (
          <>
            <p className="field-note bp-lead">The pot is cold. The tent fire must be lit to cook.</p>
            <button
              className="btn primary"
              disabled={wood < FIRE_WOOD_COST}
              onClick={() => s.lightFire()}
            >
              {wood >= FIRE_WOOD_COST
                ? `Light the tent fire — ${FIRE_WOOD_COST} wood`
                : `Needs ${FIRE_WOOD_COST} wood — you have ${wood}`}
            </button>
          </>
        ) : (
          <>
            <button className="btn primary" disabled={!canCook} onClick={() => s.cookOne()}>
              {canCook ? 'Cook squirrel — 1 raw' : 'Nothing raw to cook'}
            </button>
            {!canCook && (
              <p className="field-note">
                Quests longer than 5 minutes can bring back squirrel meat. Assign a Cook on the duty
                board so the station works while you are away.
              </p>
            )}
          </>
        )}
      </>
    );
  } else {
    const learnSlots = E.slotCounts(s.base).learn;
    icon = 'learn';
    title = 'Bookshelf';
    desc =
      'A plank shelf of scavenged books. Whoever studies here earns character XP over time.';
    body = (
      <>
        <p className="bp-status">
          Learn duty unlocked — {learnSlots} slot{learnSlots === 1 ? '' : 's'}.
        </p>
        <p className="field-note">
          Assign a hand to Learn from the duty board in Tasks → Base.
        </p>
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
