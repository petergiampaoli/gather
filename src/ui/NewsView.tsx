import * as E from '../game/engine';
import { useGame } from '../game/store';
import type { NewsKind } from '../game/types';
import { PixelIcon } from './PixelIcon';

const KIND_ICON: Record<NewsKind, string> = {
  quest: 'scroll',
  scout: 'map',
  arrival: 'people',
  raid: 'guard',
  build: 'build',
  level: 'mood',
  task: 'scroll',
  cook: 'cook',
  fire: 'fire',
  info: 'news',
  skill: 'learn',
};

export function NewsView() {
  const news = useGame((s) => s.news);
  return (
    <div className="view news-view">
      <header className="view-head">
        <h1>Camp Chronicle</h1>
        <p className="muted">Everything the fire has heard.</p>
      </header>
      {news.length === 0 ? (
        <p className="empty-note">Nothing has happened yet. That will change.</p>
      ) : (
        <div className="news-list">
          {news.map((n) => (
            <article className={`news-item kind-${n.kind}`} key={n.id}>
              <div className="news-icon">
                <PixelIcon name={KIND_ICON[n.kind]} size={18} />
              </div>
              <div className="news-body">
                <p className="news-text">{n.text}</p>
                <span className="news-time">{E.fmtDateTime(n.at)}</span>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
