import { useEffect } from 'react';
import * as E from '../game/engine';
import { useGame } from '../game/store';
import type { ViewId } from '../game/types';
import { BaseView } from './base/BaseView';
import { CharacterModal } from './CharacterModal';
import { CharactersView } from './CharactersView';
import { NewsView } from './NewsView';
import { PixelIcon } from './PixelIcon';
import { PrefsModal } from './PrefsModal';
import { ProfileModal } from './ProfileModal';
import { ResourcesView } from './ResourcesView';
import { TasksView } from './TasksView';
import { TutorialCard } from './TutorialCard';
import { WorldMapView } from './WorldMapView';

const DOCK: { view: ViewId; label: string; icon: string }[] = [
  { view: 'base', label: 'Base', icon: 'tent' },
  { view: 'characters', label: 'Characters', icon: 'people' },
  { view: 'tasks', label: 'Tasks', icon: 'scroll' },
  { view: 'resources', label: 'Resources', icon: 'crate' },
  { view: 'map', label: 'Map', icon: 'map' },
  { view: 'news', label: 'News', icon: 'news' },
];

function TopBar() {
  const speed = useGame((s) => s.settings.speed);
  const setSpeed = useGame((s) => s.setSpeed);
  const openModal = useGame((s) => s.openModal);
  const baseLevel = useGame((s) => s.base.level);
  const gameTime = useGame((s) => s.gameTime);
  const clock = E.clockParts(gameTime);

  const cycleSpeed = () => {
    const next = speed === 1 ? 10 : speed === 10 ? 60 : 1;
    setSpeed(next);
    useGame.getState().toast(`Time flows ×${next}`);
  };

  return (
    <header className="topbar">
      <div className="tb-brand">
        <PixelIcon name="tent" size={20} />
        <span className="tb-logo">gather</span>
      </div>
      <div className="tb-lv">Base Lv {baseLevel}</div>
      <div className="tb-spacer" />
      <div className="tb-clock" title="Camp time">
        <span className="tb-day">Day {clock.day}</span>
        <span className="tb-time">
          {clock.hh}:{clock.mm}
        </span>
      </div>
      <button className="tb-btn tb-speed" onClick={cycleSpeed} aria-label={`Time speed ×${speed}`}>
        <PixelIcon name="hourglass" size={18} />
        <span>×{speed}</span>
      </button>
      <button
        className="tb-btn"
        onClick={() => openModal({ type: 'profile' })}
        aria-label="Profile"
      >
        <PixelIcon name="profile" size={20} />
        <span className="tb-lbl">Profile</span>
      </button>
      <button
        className="tb-btn"
        onClick={() => openModal({ type: 'prefs' })}
        aria-label="Preferences"
      >
        <PixelIcon name="gear" size={20} />
        <span className="tb-lbl">Prefs</span>
      </button>
    </header>
  );
}

function Dock() {
  const view = useGame((s) => s.ui.view);
  const setView = useGame((s) => s.setView);
  const arrivals = useGame((s) => s.arrivals.length);
  const gameTime = useGame((s) => s.gameTime);
  const news = useGame((s) => s.news);
  const newsSeenAt = useGame((s) => s.newsSeenAt);
  const unread = news.reduce((n, item) => (item.at > newsSeenAt ? n + 1 : n), 0);

  return (
    <nav className="dock" aria-label="Views">
      {DOCK.map((d) => {
        const badge =
          d.view === 'characters' ? arrivals : d.view === 'news' ? unread : 0;
        return (
          <button
            key={d.view}
            className={`dock-item ${view === d.view ? 'active' : ''}`}
            onClick={() => setView(d.view)}
            aria-current={view === d.view ? 'page' : undefined}
          >
            <span className="dock-icon">
              <PixelIcon name={d.icon} size={24} />
              {badge > 0 && <span className="dock-badge">{badge > 9 ? '9+' : badge}</span>}
            </span>
            <span className="dock-label">{d.label}</span>
          </button>
        );
      })}
      {/* keep gameTime referenced so the news badge stays live */}
      <span hidden>{Math.floor(gameTime / 60000)}</span>
    </nav>
  );
}

function Toast() {
  const toast = useGame((s) => s.ui.toast);
  const clearToast = useGame((s) => s.clearToast);
  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => clearToast(), 2200);
    return () => window.clearTimeout(id);
  }, [toast, clearToast]);
  if (!toast) return null;
  return (
    <div className="toast" role="status">
      {toast.text}
    </div>
  );
}

export function GameShell() {
  const view = useGame((s) => s.ui.view);
  const modal = useGame((s) => s.ui.modal);
  const mood = useGame((s) => E.campMood(s));
  const reduceMotion = useGame((s) => s.settings.reduceMotion);

  // simulation clock
  useEffect(() => {
    let last = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      useGame.getState().tick(now - last);
      last = now;
    }, 250);
    const onVis = () => {
      last = performance.now();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  return (
    <div className={`shell mood-${mood} ${reduceMotion ? 'reduce-motion' : ''}`}>
      <BaseView />

      {view !== 'base' && (
        <div className="view-overlay">
          {view === 'characters' && <CharactersView />}
          {view === 'tasks' && <TasksView />}
          {view === 'resources' && <ResourcesView />}
          {view === 'map' && <WorldMapView />}
          {view === 'news' && <NewsView />}
        </div>
      )}

      <TopBar />
      <Dock />
      <TutorialCard />
      <Toast />

      {modal?.type === 'character' && <CharacterModal id={modal.id} />}
      {modal?.type === 'profile' && <ProfileModal />}
      {modal?.type === 'prefs' && <PrefsModal />}
    </div>
  );
}
