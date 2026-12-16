import { AREAS, ITEMS, RESOURCES } from '../game/data';
import * as E from '../game/engine';
import { useGame } from '../game/store';
import type { NewsItem, NewsKind, ResourceId } from '../game/types';
import { Avatar } from './Avatar';
import { Modal } from './common';
import { UiIcon } from './UiIcon';

export const KIND_ICON: Record<NewsKind, string> = {
  quest: 'scroll',
  scout: 'compass',
  arrival: 'people',
  raid: 'guard',
  build: 'build',
  level: 'sparkle',
  task: 'scroll',
  cook: 'cook',
  fire: 'fire',
  info: 'news',
  skill: 'learn',
};

export function articleTitle(n: NewsItem): string {
  switch (n.kind) {
    case 'quest':
      return 'Quest returned';
    case 'scout':
      return 'Scouting report';
    case 'arrival':
      return 'A stranger at the firelight';
    case 'raid':
      return 'Raid';
    case 'build':
      return 'The camp grows';
    case 'level':
      return 'Level up';
    case 'skill':
      return 'Skill up';
    case 'cook':
      return 'From the fire';
    case 'fire':
      return 'The fire';
    case 'task':
      return 'Camp work';
    default:
      return 'Camp note';
  }
}

/** A single news entry opened as an article (with the full quest haul when there is one). */
export function ArticleModal({ newsId }: { newsId: string }) {
  const item = useGame((s) => s.news.find((n) => n.id === newsId));
  const areas = useGame((s) => s.areas);
  const roster = useGame((s) => s.roster);
  const arrivals = useGame((s) => s.arrivals);
  const closeModal = useGame((s) => s.closeModal);
  const openModal = useGame((s) => s.openModal);

  if (!item) return null;
  const p = item.payload;
  const yields = p?.yields
    ? (Object.entries(p.yields) as [ResourceId, number][]).filter(([, v]) => v > 0)
    : [];
  const everyone = [...roster, ...arrivals];
  const members = (p?.memberIds ?? [])
    .map((id) => everyone.find((c) => c.id === id))
    .filter((c): c is NonNullable<typeof c> => !!c);
  const area = p?.areaId ? AREAS[p.areaId] : null;
  const areaKnown = p?.areaId ? areas[p.areaId]?.discovered : false;
  const rewardItem = p?.itemId ? ITEMS[p.itemId] : null;

  return (
    <Modal title={articleTitle(item)} icon={KIND_ICON[item.kind]} onClose={closeModal} className="article-modal">
      <div className="article-meta">
        <UiIcon name="clock" size={13} />
        {E.fmtDateTime(item.at)}
      </div>
      <p className="article-text">{item.text}</p>

      {yields.length > 0 && (
        <div className="article-haul">
          <h3 className="char-h3">Everything brought back</h3>
          <div className="haul-grid">
            {yields.map(([rid, v]) => (
              <div className="haul-item" key={rid}>
                <span className="haul-icon">
                  <UiIcon name={RESOURCES[rid].icon} size={18} />
                </span>
                <span className="haul-count">+{v}</span>
                <span className="haul-name">{RESOURCES[rid].short}</span>
              </div>
            ))}
          </div>
          {members.length > 0 && (
            <div className="haul-party">
              <span className="haul-party-lbl">Carried back by</span>
              <div className="haul-party-list">
                {members.map((m) => (
                  <button
                    key={m.id}
                    className="party-chip small"
                    onClick={() => openModal({ type: 'character', id: m.id })}
                  >
                    <Avatar name={m.name} palette={m.palette} size={22} />
                    <span className="pc-name">{m.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {area && yields.length === 0 && (
        <div className="article-area">
          <UiIcon name={areaKnown ? area.icon : 'compass'} size={16} />
          <span>{areaKnown ? area.name : 'Unknown ground'}</span>
        </div>
      )}

      {rewardItem && (
        <div className="article-item">
          <UiIcon name={rewardItem.icon} size={22} />
          <div>
            <b>{rewardItem.name}</b>
            <span>{rewardItem.effectText}</span>
          </div>
        </div>
      )}

      <div className="article-actions">
        <button className="btn ghost" onClick={closeModal}>
          Close
        </button>
      </div>
    </Modal>
  );
}
