import { useState } from 'react';
import { AREAS } from '../game/data';
import { useGame } from '../game/store';
import type { AreaId } from '../game/types';
import { Modal } from './common';
import { MapBoard, ResourceChips } from './MapBoard';
import { UiIcon } from './UiIcon';

/** Opened from Tasks → Quest → location field. Pick a known area or jump to Explore for uncharted ground. */
export function MapPickerModal() {
  const closeModal = useGame((s) => s.closeModal);
  const pickQuestArea = useGame((s) => s.pickQuestArea);
  const planScout = useGame((s) => s.planScout);
  const areas = useGame((s) => s.areas);
  const current = useGame((s) => s.ui.questArea);
  const [sel, setSel] = useState<AreaId>(current);
  const area = AREAS[sel];
  const known = areas[sel].discovered;

  return (
    <Modal title="Choose a location" icon="map" onClose={closeModal} className="map-picker-modal">
      <MapBoard selected={sel} onSelect={setSel} picker />
      {known ? (
        <div className="picker-detail">
          <div className="map-detail-head">
            <UiIcon name={area.icon} size={22} />
            <div>
              <h3 className="map-detail-name">{area.name}</h3>
              <span className="map-detail-state">Known ground</span>
            </div>
          </div>
          <p className="area-desc">{area.desc}</p>
          <ResourceChips areaId={sel} />
          <div className="picker-actions">
            <button className="btn primary" onClick={() => pickQuestArea(sel)}>
              Quest here
            </button>
            <button className="btn ghost" onClick={closeModal}>
              Back
            </button>
          </div>
        </div>
      ) : (
        <div className="picker-detail">
          <div className="map-detail-head">
            <span className="map-q-big">?</span>
            <div>
              <h3 className="map-detail-name">Uncharted ground</h3>
              <span className="map-detail-state">No quests can be planned here yet</span>
            </div>
          </div>
          <p className="area-desc">
            The trees hide whatever is there. Send a scout from Explore first to chart it.
          </p>
          <div className="picker-actions">
            <button className="btn primary" onClick={() => planScout(sel)}>
              Scout from Explore
            </button>
            <button className="btn ghost" onClick={closeModal}>
              Back
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
