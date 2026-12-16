import { useEffect, type CSSProperties, type ReactNode } from 'react';
import { UiIcon } from './UiIcon';

export function Bar({
  value,
  max,
  color,
  className,
}: {
  value: number;
  max: number;
  color?: string;
  className?: string;
}) {
  const pct = Math.max(0, Math.min(100, (value / Math.max(1, max)) * 100));
  return (
    <div className={`bar ${className ?? ''}`}>
      <div
        className="bar-fill"
        style={{ width: `${pct}%`, ...(color ? ({ '--fill': color } as CSSProperties) : {}) }}
      />
    </div>
  );
}

export function Modal({
  title,
  icon,
  onClose,
  children,
  className,
}: {
  title: ReactNode;
  icon?: string;
  onClose: () => void;
  children: ReactNode;
  className?: string;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="modal-backdrop"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={`modal-sheet ${className ?? ''}`} role="dialog" aria-modal="true">
        <div className="modal-head">
          {icon && <UiIcon name={icon} size={20} className="modal-head-icon" />}
          <h2 className="modal-title">{title}</h2>
          <button className="icon-btn modal-x" onClick={onClose} aria-label="Close">
            <UiIcon name="x" size={18} />
          </button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}
