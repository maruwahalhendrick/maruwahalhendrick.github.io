import { useEffect, useRef, useState } from 'react';

type Section = { id: string; label: string };

type Props = {
  sections: Section[];
  activeSectionId: string;
  progress: number;
  onJump: (id: string) => void;
};

import { icons } from './Icons';

export default function ReadingScrubber({
  sections,
  activeSectionId,
  progress,
  onJump,
}: Props) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  // Clamp progress between 0 and 100
  const clampedProgress = Math.max(0, Math.min(100, progress));

  const activeIndex = sections.findIndex((s) => s.id === activeSectionId);
  const hoveredIndex = hoveredId ? sections.findIndex((s) => s.id === hoveredId) : -1;

  const handleJump = (id: string) => {
    onJump(id);
  };

  return (
    <nav className="mh-scrubber-shell" aria-label="Reading progress">
      {/* Hairline Brass progress bar along top edge (GPU scaleX, zero layout thrash) */}
      <div
        className="mh-scrubber-bar"
        style={{ transform: `scaleX(${clampedProgress / 100})` }}
      />

      {/* Sticky chapter scrubber rail on wide screens */}
      <div className="mh-scrubber-rail" aria-label="Chapter sections">
        {sections.map((section, idx) => {
          const isCompleted = idx < activeIndex;
          const isActive = section.id === activeSectionId;
          const isHovered = section.id === hoveredId;
          return (
            <button
              key={section.id}
              type="button"
              className={`mh-scrubber-item ${isActive ? 'active' : ''} ${isCompleted ? 'completed' : ''}`}
              onClick={() => handleJump(section.id)}
              onMouseEnter={() => setHoveredId(section.id)}
              onMouseLeave={() => setHoveredId(null)}
              aria-pressed={isActive}
              aria-label={section.label}
            >
              <div className="mh-scrubber-dot" />
              {isHovered || isActive ? (
                <span className="mh-scrubber-label">{section.label}</span>
              ) : null}
              <div className="mh-scrubber-line" />
              {isCompleted && <span className="mh-scrubber-icon">{icons.jump}</span>}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
