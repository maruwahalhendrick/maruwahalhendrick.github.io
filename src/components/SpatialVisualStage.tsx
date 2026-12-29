import { icons } from './Icons';
import { WorkDiagram } from './WorkDiagrams';
import type { Lang, SyncedRepo, WorkItem } from '../types/content';

export default function SpatialVisualStage({
  work,
  syncedRepo,
  lang,
  expanded,
  onToggleExpand,
  onOpenWork,
  onOpenArtifact,
}: {
  work: WorkItem;
  syncedRepo?: SyncedRepo;
  lang: Lang;
  expanded: boolean;
  onToggleExpand: () => void;
  onOpenWork: (slug: string) => void;
  onOpenArtifact?: (artifactSlug: string) => void;
}) {
  return (
    <section className={`mh-stage-card ${expanded ? 'is-expanded' : ''}`} aria-label={work.title[lang]}>
      <div className="mh-stage-surface">
        <div className="mh-stage-topbar">
          <div className="mh-stage-live-header">
            <span className="mh-stage-kicker mh-tabular">
              {work.number} · {({ paper: lang === 'id' ? 'PAPER' : 'PAPER', project: lang === 'id' ? 'PROYEK' : 'PROJECT', interactive: lang === 'id' ? 'INTERAKTIF' : 'INTERACTIVE' })[work.category]} · {work.date}
            </span>
            <h3 className="mh-stage-title mh-serif">{work.title[lang]}</h3>
            <p className="mh-stage-summary">{work.summary[lang]}</p>
          </div>
          <button type="button" className="mh-expand-btn" onClick={onToggleExpand} aria-expanded={expanded}>
            {expanded ? icons.close : icons.expand}
            <span className="mh-mono" style={{ fontSize: '10px', marginLeft: 6 }}>
              {expanded ? (lang === 'id' ? 'Tampilan Belah' : 'Split View') : lang === 'id' ? 'Fokus Tengah' : 'Center Focus'}
            </span>
          </button>
        </div>

        <div className="mh-visual-diagram">
          <WorkDiagram kind={work.visualKind} slug={work.slug} lang={lang} />
        </div>

        <div className="mh-metrics-strip">
          {work.keyMetrics.map((m) => (
            <div key={m.label.en} className="mh-metric">
              <span className="mh-metric-label">{m.label[lang]}</span>
              <span className="mh-metric-value mh-tabular">{m.value}</span>
              {m.note && <span className="mh-metric-note">{m.note[lang]}</span>}
            </div>
          ))}
        </div>

        <div className="mh-stage-footer">
          {syncedRepo && (
            <div className="mh-repo-row">
              <span className="mh-repo-label">{syncedRepo.fullName}</span>
              <span className="mh-repo-value mh-tabular">
                {syncedRepo.language || 'Open Source'}
                {syncedRepo.stars > 0 ? ` · ${syncedRepo.stars} ${lang === 'id' ? 'bintang' : 'stars'}` : ''}
              </span>
            </div>
          )}
          <div className="mh-cta-group">
            <button type="button" className="mh-btn-primary" onClick={() => onOpenWork(work.slug)}>
              {lang === 'id' ? 'Baca publikasi' : 'Read publication'} {icons.external}
            </button>
            {work.artifactSlug && onOpenArtifact && (
              <button type="button" className="mh-btn-secondary" onClick={() => onOpenArtifact(work.artifactSlug!)}>
                {lang === 'id' ? 'Buka laporan interaktif' : 'Open interactive report'} {icons.external}
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
