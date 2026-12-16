import { FIRE_WOOD_COST, ITEMS, RESOURCE_IDS, RESOURCES } from '../game/data';
import * as E from '../game/engine';
import { useGame } from '../game/store';
import type { ResourceId } from '../game/types';
import { PixelIcon } from './PixelIcon';

export function ResourcesView() {
  const resources = useGame((s) => s.resources);
  const base = useGame((s) => s.base);
  const roster = useGame((s) => s.roster);
  const owned = useGame((s) => s.ownedItems);
  const lightFire = useGame((s) => s.lightFire);
  const cookOne = useGame((s) => s.cookOne);

  let defense = base.hasCabin ? 12 : 4;
  for (const c of roster) {
    if (c.status !== 'available') continue;
    defense += c.task?.type === 'guard' ? E.combatPower(c) : E.combatPower(c) * 0.4;
  }
  const idle = roster.find((c) => c.status === 'available' && !c.task);
  const restful = base.hasCabin ? idle : null;

  return (
    <div className="view resources-view">
      <header className="view-head">
        <h1>Stores</h1>
        <p className="muted">What the camp has gathered.</p>
      </header>

      <div className="res-grid">
        {RESOURCE_IDS.map((rid: ResourceId) => {
          const def = RESOURCES[rid];
          const count = resources[rid];
          return (
            <div className={`res-card ${count === 0 ? 'empty' : ''}`} key={rid}>
              <div className="res-icon">
                <PixelIcon name={def.icon} size={30} />
              </div>
              <div className="res-main">
                <div className="res-top">
                  <span className="res-name">{def.name}</span>
                  <span className="res-count">{count}</span>
                </div>
                <p className="res-desc">{def.desc}</p>
                {def.food && <span className="tag tag-food">food</span>}
                {rid === 'squirrelMeat' && <span className="tag tag-raw">needs fire</span>}
              </div>
            </div>
          );
        })}
      </div>

      <section className="panel camp-panel">
        <h2 className="panel-title">The camp</h2>
        <div className="camp-facts">
          <div className="camp-fact">
            <span className="cf-lbl">Base level</span>
            <span className="cf-val">{base.level}</span>
          </div>
          <div className="camp-fact">
            <span className="cf-lbl">Shelter</span>
            <span className="cf-val">{base.hasCabin ? 'One-room cabin' : 'Tent'}</span>
          </div>
          <div className="camp-fact">
            <span className="cf-lbl">Campfire</span>
            <span className="cf-val">{base.fireLit ? 'Lit' : 'Cold'}</span>
          </div>
          <div className="camp-fact">
            <span className="cf-lbl">Defense</span>
            <span className="cf-val">{Math.round(defense)}</span>
          </div>
          {base.hasCabin && (
            <div className="camp-fact wide">
              <span className="cf-lbl">Cabin rest</span>
              <span className="cf-val">
                {restful ? `${restful.name} (idle) recovers stamina fast` : 'Idle hands recover fast'}
              </span>
            </div>
          )}
        </div>

        <div className="camp-actions">
          <button
            className="btn"
            disabled={base.fireLit || resources.wood < FIRE_WOOD_COST}
            onClick={lightFire}
          >
            <PixelIcon name="fire" size={16} />
            {base.fireLit ? 'Fire is lit' : `Light fire — ${FIRE_WOOD_COST} wood`}
          </button>
          <button
            className="btn"
            disabled={!base.fireLit || resources.squirrelMeat < 1}
            onClick={cookOne}
          >
            <PixelIcon name="cooked" size={16} />
            Cook squirrel — 1 raw
          </button>
        </div>
        {!base.fireLit && resources.wood < FIRE_WOOD_COST && (
          <p className="field-note">You need {FIRE_WOOD_COST} wood to light the campfire.</p>
        )}
        {resources.stone === 0 && (
          <p className="field-note">Stone is out there somewhere — mining it needs a pickaxe in the party.</p>
        )}
      </section>

      <section className="panel camp-panel">
        <h2 className="panel-title">Equipment owned</h2>
        <div className="owned-items">
          {owned.map((id) => {
            const item = ITEMS[id];
            return (
              <div className="owned-item" key={id}>
                <PixelIcon name={item.icon} size={22} />
                <div>
                  <span className="oi-name">{item.name}</span>
                  <span className="oi-effect">{item.effectText}</span>
                </div>
              </div>
            );
          })}
        </div>
        <p className="field-note">Equip items per character from the Characters view.</p>
      </section>
    </div>
  );
}
