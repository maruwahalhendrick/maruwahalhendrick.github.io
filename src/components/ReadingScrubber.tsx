type Section = { id: string; label: string };

type Props = {
  sections: Section[];
  activeSectionId: string;
  progress: number;
  onJump: (id: string) => void;
};

export default function ReadingScrubber({
  sections,
  activeSectionId,
  progress,
  onJump,
}: Props) {
  const clampedProgress = Math.max(0, Math.min(100, progress));
  const activeIndex = sections.findIndex((s) => s.id === activeSectionId);

  if (sections.length === 0) return null;

  return (
    <nav className="mh-scrubber-shell" aria-label="Reading progress">
      <div
        className="mh-scrubber-progress"
        style={{ transform: `scaleX(${clampedProgress / 100})` }}
        aria-hidden="true"
      />
      <div className="mh-scrubber-rail" role="list" aria-label="Article sections">
        {sections.map((section, idx) => {
          const isCompleted = idx < activeIndex;
          const isActive = section.id === activeSectionId;
          return (
            <button
              key={section.id}
              type="button"
              className={`mh-scrubber-item ${isActive ? 'active' : ''} ${isCompleted ? 'completed' : ''}`}
              onClick={() => onJump(section.id)}
              aria-current={isActive ? 'location' : undefined}
            >
              <span className="mh-scrubber-dot" aria-hidden="true" />
              <span className="mh-scrubber-label">{section.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
