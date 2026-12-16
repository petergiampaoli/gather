import * as E from '../game/engine';
import { useGame } from '../game/store';
import type { NewsItem } from '../game/types';
import { KIND_ICON } from './ArticleModal';
import { UiIcon } from './UiIcon';

export function NewsView() {
  const news = useGame((s) => s.news);
  const roster = useGame((s) => s.roster);
  const arrivals = useGame((s) => s.arrivals);
  const openModal = useGame((s) => s.openModal);

  const open = (n: NewsItem) => {
    const cid = n.payload?.characterId;
    // Stranger / character news opens the character sheet directly.
    if (cid && (roster.some((c) => c.id === cid) || arrivals.some((c) => c.id === cid))) {
      openModal({ type: 'character', id: cid });
      return;
    }
    openModal({ type: 'article', newsId: n.id });
  };

  return (
    <div className="view news-view">
      <p className="sheet-sub">Everything the fire has heard. Tap any entry to read it.</p>
      {news.length === 0 ? (
        <p className="empty-note">Nothing has happened yet. That will change.</p>
      ) : (
        <div className="news-list">
          {news.map((n) => (
            <button className={`news-item kind-${n.kind}`} key={n.id} onClick={() => open(n)}>
              <span className="news-icon">
                <UiIcon name={KIND_ICON[n.kind]} size={18} />
              </span>
              <span className="news-body">
                <span className="news-text">{n.text}</span>
                <span className="news-time">{E.fmtDateTime(n.at)}</span>
              </span>
              <span className="news-chev">
                <UiIcon name="chevronRight" size={16} />
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
