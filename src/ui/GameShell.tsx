import { useEffect } from 'react';
import * as E from '../game/engine';
import { useGame } from '../game/store';
import type { ViewId } from '../game/types';
import { ArticleModal } from './ArticleModal';
import { BaseView } from './base/BaseView';
import { CharacterModal } from './CharacterModal';
import { CharactersView } from './CharactersView';
import { ConstructView } from './ConstructView';
import { MapPickerModal } from './MapPickerModal';
import { NewsView } from './NewsView';
import { PrefsModal } from './PrefsModal';
import { ProfileModal } from './ProfileModal';
import { ResourcesView } from './ResourcesView';
import { TasksView } from './TasksView';
import { TutorialCard } from './TutorialCard';
import { UiIcon } from './UiIcon';
import { WorldMapView } from './WorldMapView';

const DOCK: { view: ViewId; label: string; icon: string }[] = [
  { view: 'base', label: 'Base', icon: 'tent' },
  { view: 'characters', label: 'Characters', icon: 'people' },
  { view: 'tasks', label: 'Tasks', icon: 'scroll' },
  { view: 'construct', label: 'Construct', icon: 'build' },
  { view: 'resources', label: 'Resources', icon: 'crate' },
  { view: 'map', label: 'Map', icon: 'map' },
  { view: 'news', label: 'News', icon: 'news' },
];

const SHEETS: Record<Exclude<ViewId, 'base'>, { title: string; icon: string }> = {
  characters: { title: 'The Hands', icon: 'people' },
  tasks: { title: 'Tasks', icon: 'scroll' },
  construct: { title: 'Construct', icon: 'build' },
  resources: { title: 'Stores', icon: 'crate' },
  map: { title: 'The Woods', icon: 'map' },
  news: { title: 'Camp Chronicle', icon: 'news' },
};

function TopBar() {
  const openModal = useGame((s) => s.openModal);
  const baseLevel = useGame((s) => s.base.level);
  const gameTime = useGame((s) => s.gameTime);
  const clock = E.clockParts(gameTime);

  return (
    <header className="topbar">
      <div className="tb-brand">
        <UiIcon name="tent" size={18} />
        <span className="tb-logo">gather</span>
      </div>
      <div className="tb-lv">Base Lv {baseLevel}</div>
      <div className="tb-spacer" />
      <div className="tb-clock" title="Camp time">
        <UiIcon name="clock" size={14} />
        <span className="tb-day">Day {clock.day}</span>
        <span className="tb-time">
          {clock.hh}:{clock.mm}
        </span>
      </div>
      <button className="tb-btn" onClick={() => openModal({ type: 'profile' })} aria-label="Profile">
        <UiIcon name="profile" size={18} />
        <span className="tb-lbl">Profile</span>
      </button>
      <button className="tb-btn" onClick={() => openModal({ type: 'prefs' })} aria-label="Preferences">
        <UiIcon name="gear" size={18} />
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
        const badge = d.view === 'characters' ? arrivals : d.view === 'news' ? unread : 0;
        const active = view === d.view;
        return (
          <button
            key={d.view}
            className={`dock-item ${active ? 'active' : ''}`}
            onClick={() => {
              if (d.view === 'base') setView('base');
              else if (active) setView('base');
              else setView(d.view);
            }}
            aria-current={active ? 'page' : undefined}
          >
            <span className="dock-icon">
              <UiIcon name={d.icon} size={22} />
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

function ViewSheet({ view, onClose }: { view: Exclude<ViewId, 'base'>; onClose: () => void }) {
  const meta = SHEETS[view];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <>
      <div className="sheet-scrim" onPointerDown={onClose} />
      <section className="sheet" role="dialog" aria-modal="true" aria-label={meta.title}>
        <div className="sheet-grab" aria-hidden="true" />
        <header className="sheet-head">
          <span className="sheet-head-icon">
            <UiIcon name={meta.icon} size={20} />
          </span>
          <h1 className="sheet-title">{meta.title}</h1>
          <button className="icon-btn sheet-close" onClick={onClose} aria-label="Close">
            <UiIcon name="x" size={18} />
          </button>
        </header>
        <div className="sheet-body">
          {view === 'characters' && <CharactersView />}
          {view === 'tasks' && <TasksView />}
          {view === 'construct' && <ConstructView />}
          {view === 'resources' && <ResourcesView />}
          {view === 'map' && <WorldMapView />}
          {view === 'news' && <NewsView />}
        </div>
      </section>
    </>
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

  // real-time clock — 1:1 with the wall clock; catches up after backgrounding
  useEffect(() => {
    let last = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      useGame.getState().tick(now - last);
      last = now;
    }, 250);
    const onVis = () => {
      if (document.visibilityState === 'visible') {
        useGame.getState().syncWallClock();
      }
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

      {view !== 'base' && <ViewSheet view={view} onClose={() => useGame.getState().setView('base')} />}

      <TopBar />
      <Dock />

      {view === 'base' && <TutorialCard />}
      <Toast />

      {modal?.type === 'character' && <CharacterModal id={modal.id} />}
      {modal?.type === 'profile' && <ProfileModal />}
      {modal?.type === 'prefs' && <PrefsModal />}
      {modal?.type === 'article' && <ArticleModal newsId={modal.newsId} />}
      {modal?.type === 'mapPicker' && <MapPickerModal />}
    </div>
  );
}
