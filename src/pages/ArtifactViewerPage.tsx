import { Link, useParams } from 'react-router-dom';
import { Lang, ArtifactItem } from '../types/content';
import { icons } from '../components/Icons';

const t = (lang: Lang, key: string) => {
  const dict: Record<string, { en: string; id: string }> = {
    backToArchive: { en: 'Back to Archive', id: 'Kembali ke Arsip' },
    openStandalone: { en: 'Open Standalone Tab', id: 'Buka Tab Mandiri' },
    relatedWork: { en: 'Related work', id: 'Karya terkait' },
  };
  return dict[key]?.[lang] || key;
};

type Props = {
  lang: Lang;
  artifacts: ArtifactItem[];
};

export default function ArtifactViewerPage({ lang, artifacts }: Props) {
  const { slug } = useParams<{ slug: string }>();
  const artifact = artifacts.find((a) => a.slug === slug);

  if (!artifact) {
    return (
      <div className="mh-page-shell mh-artifact-shell">
        <div className="mh-artifact-bar">
          <Link to="/" className="mh-artifact-back">
            {icons.back} {t(lang, 'backToArchive')}
          </Link>
        </div>
        <div className="mh-artifact-frame-wrap">
          <p style={{ padding: 40, color: 'var(--mh-inv-muted)' }}>
            {lang === 'id' ? 'Artefak tidak ditemukan.' : 'Artifact not found.'}
          </p>
        </div>
      </div>
    );
  }

  const resolvedPath = artifact.filePathByLang?.[lang] ?? artifact.filePath;

  return (
    <div className="mh-page-shell mh-artifact-shell">
      <header className="mh-artifact-bar">
        <Link to="/" className="mh-artifact-back">
          {icons.back} {t(lang, 'backToArchive')}
        </Link>
        <div className="mh-artifact-title">
          <h1>{artifact.title[lang]}</h1>
          <div className="mh-artifact-meta">
            <span>{artifact.fileSizeLabel}</span>
            <span>{artifact.formatLabel}</span>
          </div>
        </div>
        <Link to={`/work/${artifact.relatedWorkSlug}`} className="mh-artifact-related">
          {t(lang, 'relatedWork')} {icons.external}
        </Link>
        <a
          href={resolvedPath}
          target="_blank"
          rel="noopener noreferrer"
          className="mh-artifact-standalone"
        >
          {t(lang, 'openStandalone')} {icons.external}
        </a>
      </header>

      <div className="mh-artifact-frame-wrap">
        <iframe
          key={resolvedPath}
          className="mh-artifact-iframe"
          src={resolvedPath}
          title={artifact.title[lang]}
          allowFullScreen
        />
      </div>
    </div>
  );
}
