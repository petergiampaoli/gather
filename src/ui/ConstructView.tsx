import {
  CONSTRUCT_BUILDING_XP,
  HOUSING_CAPACITY_CABIN,
  HOUSING_CAPACITY_TENT,
} from '../game/data';
import * as E from '../game/engine';
import { useGame } from '../game/store';
import { TutorialCard } from './TutorialCard';
import { UiIcon } from './UiIcon';

export function ConstructView() {
  const s = useGame((st) => st);
  const wood = s.resources.wood;
  const base = s.base;
  const cabin = E.cabinCost(s);
  const station = E.cookingStationCost(s);
  const shelf = E.bookshelfCost(s);
  const slots = E.slotCounts(base);

  const canCabin = !base.hasCabin && wood >= cabin.cost;
  const canStation = !base.cookingStation && wood >= station.cost;
  const canShelf = base.hasCabin && !base.bookshelf && wood >= shelf.cost;

  return (
    <div className="view construct-view">
      <TutorialCard inline />
      <p className="sheet-sub">
        Raise what the camp needs. Constructions are instant — wood in, built. Every resting hand
        learns a little Building (+{CONSTRUCT_BUILDING_XP} XP) when something goes up.
      </p>

      <div className="construct-list">
        {/* ---- Tent / shelter ---- */}
        <section className={`construct-card ${base.hasCabin ? 'done' : ''}`}>
          <div className="construct-head">
            <span className="construct-icon">
              <UiIcon name="tent" size={22} />
            </span>
            <div className="construct-title-wrap">
              <span className="construct-name">{base.hasCabin ? 'One-Room Cabin' : 'Tent'}</span>
              <span className="construct-state built">
                Built · Base Lv {base.level} · Room for {E.housingCapacity(base.hasCabin)}
              </span>
            </div>
            <span className="chip chip-avail">Shelter</span>
          </div>
          {!base.hasCabin ? (
            <>
              <p className="construct-desc">
                Canvas and pine poles. Sleeps {HOUSING_CAPACITY_TENT} hands. The fire inside gives
                light and warmth.
              </p>
              <div className="construct-action">
                <div className="construct-next">
                  <b>One-Room Cabin</b> — logs, a door, room for {HOUSING_CAPACITY_CABIN} hands.
                  One resting hand recovers stamina fast, defense rises to 12, the Bookshelf is
                  unlocked and duty slots double. Reaching it makes the camp Base Lv 2.
                </div>
                <button className="btn primary" disabled={!canCabin} onClick={() => s.upgradeTent()}>
                  {canCabin
                    ? `Upgrade to Cabin — ${cabin.cost} wood`
                    : `Needs ${cabin.cost} wood — you have ${wood}`}
                </button>
                {cabin.skillSaved > 0 && (
                  <p className="field-note">Building skill saved {cabin.skillSaved} wood.</p>
                )}
              </div>
            </>
          ) : (
            <p className="field-note">
              Upgraded and built. Room for {HOUSING_CAPACITY_CABIN} hands; a Bookshelf can be built
              against the cabin wall.
            </p>
          )}
        </section>

        {/* ---- Cooking Station ---- */}
        <section className={`construct-card ${base.cookingStation ? 'done' : ''}`}>
          <div className="construct-head">
            <span className="construct-icon">
              <UiIcon name="cook" size={22} />
            </span>
            <div className="construct-title-wrap">
              <span className="construct-name">Cooking Station</span>
              <span className={`construct-state ${base.cookingStation ? 'built' : ''}`}>
                {base.cookingStation ? 'Built' : 'Not built'}
              </span>
            </div>
            <span className={`chip ${base.cookingStation ? 'chip-avail' : 'chip-task'}`}>
              {base.cookingStation ? `Cook ×${slots.cook}` : 'Unlocks Cook'}
            </span>
          </div>
          <p className="construct-desc">
            A tripod and hanging iron pot over a stone hearth. Unlocks the Cook duty, and lets you
            cook raw squirrel while the tent fire burns.
          </p>
          {!base.cookingStation ? (
            <div className="construct-action">
              <button
                className="btn primary"
                disabled={!canStation}
                onClick={() => s.buildCookingStation()}
              >
                {canStation
                  ? `Construct — ${station.cost} wood`
                  : `Needs ${station.cost} wood — you have ${wood}`}
              </button>
            </div>
          ) : (
            <p className="field-note">
              Cook duty unlocked — {slots.cook} slot{slots.cook === 1 ? '' : 's'} on the duty board.
              Tap the station beside the tent to cook.
            </p>
          )}
        </section>

        {/* ---- Bookshelf ---- */}
        <section
          className={`construct-card ${base.bookshelf ? 'done' : ''} ${!base.hasCabin ? 'locked' : ''}`}
        >
          <div className="construct-head">
            <span className="construct-icon">
              <UiIcon name="learn" size={22} />
            </span>
            <div className="construct-title-wrap">
              <span className="construct-name">Bookshelf</span>
              <span className={`construct-state ${base.bookshelf ? 'built' : ''}`}>
                {base.bookshelf ? 'Built' : base.hasCabin ? 'Not built' : 'Needs a cabin'}
              </span>
            </div>
            <span className={`chip ${base.bookshelf ? 'chip-avail' : 'chip-task'}`}>
              {base.bookshelf ? `Learn ×${slots.learn}` : 'Unlocks Learn'}
            </span>
          </div>
          <p className="construct-desc">
            A plank shelf of scavenged books against the cabin wall. Unlocks the Learn duty — study
            earns character XP over time.
          </p>
          {!base.hasCabin ? (
            <p className="construct-action-note">
              <UiIcon name="lock" size={13} /> Upgrade the tent to a One-Room Cabin first.
            </p>
          ) : !base.bookshelf ? (
            <div className="construct-action">
              <button className="btn primary" disabled={!canShelf} onClick={() => s.buildBookshelf()}>
                {canShelf
                  ? `Construct — ${shelf.cost} wood`
                  : `Needs ${shelf.cost} wood — you have ${wood}`}
              </button>
            </div>
          ) : (
            <p className="field-note">
              Learn duty unlocked — {slots.learn} slot{slots.learn === 1 ? '' : 's'} on the duty
              board.
            </p>
          )}
        </section>

        {/* ---- future ---- */}
        <section className="construct-card locked">
          <div className="construct-head">
            <span className="construct-icon">
              <UiIcon name="farm" size={22} />
            </span>
            <div className="construct-title-wrap">
              <span className="construct-name">Garden Plot</span>
              <span className="construct-state">Not available yet</span>
            </div>
            <span className="chip chip-task">Unlocks Farm</span>
          </div>
          <p className="construct-desc">
            Tilled earth and seeds. Not in this build — when plots arrive, the Farm duty unlocks
            with them.
          </p>
        </section>
      </div>

      <p className="field-note">
        Duty slots right now — Guard ×{slots.guard}
        {base.cookingStation ? ` · Cook ×${slots.cook}` : ''}
        {base.bookshelf ? ` · Learn ×${slots.learn}` : ''}. Buildings unlock duties; base level
        decides how many slots each one has (Tasks → Base).
      </p>
    </div>
  );
}
