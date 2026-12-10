import React from 'react';
import { LucideIcon, RotateCcw } from 'lucide-react';

interface PlaceholderTabProps {
  icon: LucideIcon;
  title: string;
  blockLabel: string;
  description: string;
  onResetDemo?: () => void;
}

export const PlaceholderTab: React.FC<PlaceholderTabProps> = ({
  icon: Icon,
  title,
  blockLabel,
  description,
  onResetDemo
}) => {
  return (
    <div className="placeholder-view">
      <header className="top-header">
        <div>
          <span className="eyebrow">{blockLabel}</span>
          <h1 className="page-title">{title}</h1>
        </div>
      </header>

      <div className="placeholder-card">
        <div className="placeholder-icon-wrap">
          <Icon size={28} />
        </div>
        <h2>In arrivo nel {blockLabel}</h2>
        <p>{description}</p>

        {onResetDemo && (
          <button type="button" className="btn btn--secondary" onClick={onResetDemo}>
            <RotateCcw size={16} />
            Ripristina luoghi iniziali di esempio
          </button>
        )}
      </div>
    </div>
  );
};
