import { Link, useParams } from 'react-router-dom';
import type { Lang, ArtifactItem } from '../types/content';
import { icons } from '../components/Icons';

const t = (lang: Lang, key: string) => {
  const dict: Record<string, { en: string; id: string }> = {
    backToArchive: { en: 'Back to Studio', id: 'Kembali ke Studio' },
    openStandalone: { en: 'Open Standalone Tab', id: 'Buka Tab Mandiri' },
    relatedWork: { en: 'Related Study', id: 'Studi Terkait' },
    externalNote: {
      en: 'This research artifact is hosted directly on GitHub or Google Colab, which restricts iframe embedding for browser security. Open it directly in a new tab to read or execute.',
      id: 'Artefak riset ini di-host langsung di GitHub atau Google Colab, yang membatasi penyematan iframe demi keamanan browser. Buka langsung di tab baru untuk membaca atau menjalankannya.',
    },
    openDirect: { en: 'Open Resource Directly', id: 'Buka Sumber Langsung' },
  };
  return dict[key]?.[lang] || key;
};

function isNonFrameableUrl(url: string): boolean {
  return (
    /^https?:\/\/(github\.com|colab\.research\.google\.com|www\.kaggle\.com|kaggle\.com)\//i.test(url) ||
    /\.pdf(\?|$)/i.test(url)
  );
}

function isLocalArtifact(url: string): boolean {
  return /^\.\/artifacts\//.test(url);
}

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
          <p style={{ padding: 40, color: 'var(--mh-ink-soft)' }}>
            {lang === 'id' ? 'Artefak tidak ditemukan.' : 'Artifact not found.'}
          </p>
        </div>
      </div>
    );
  }

  const resolvedPath = artifact.filePathByLang?.[lang] ?? artifact.filePath;
  const nonFrameable = isNonFrameableUrl(resolvedPath);
  const sandboxPolicy = isLocalArtifact(resolvedPath)
    ? 'allow-scripts allow-same-origin allow-downloads'
    : 'allow-scripts';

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
            <span>·</span>
            <span>{artifact.formatLabel}</span>
          </div>
        </div>
        <div className="mh-artifact-bar-actions">
          <Link to={`/work/${artifact.relatedWorkSlug}`} className="mh-artifact-related">
            {t(lang, 'relatedWork')} {icons.jump}
          </Link>
          <a
            href={resolvedPath}
            target="_blank"
            rel="noopener noreferrer"
            className="mh-artifact-standalone"
          >
            {t(lang, 'openStandalone')} {icons.external}
          </a>
        </div>
      </header>

      <div className="mh-artifact-frame-wrap">
        {nonFrameable ? (
          <div className="mh-artifact-external-card">
            <span className="mh-proto-kicker">
              {lang === 'id' ? 'ARTEFAK REPOSITORI EKSTERNAL' : 'EXTERNAL REPOSITORY ARTIFACT'} · {artifact.formatLabel}
            </span>
            <h2 className="mh-serif">{artifact.title[lang]}</h2>
            <p>{artifact.description[lang]}</p>
            <p className="mh-artifact-external-note">{t(lang, 'externalNote')}</p>
            <div className="mh-editorial-actions">
              <a
                href={resolvedPath}
                target="_blank"
                rel="noopener noreferrer"
                className="mh-btn-primary"
              >
                {t(lang, 'openDirect')} {icons.external}
              </a>
              <Link to={`/work/${artifact.relatedWorkSlug}`} className="mh-btn-secondary">
                {t(lang, 'relatedWork')}
              </Link>
            </div>
          </div>
        ) : (
          <iframe
            key={resolvedPath}
            className="mh-artifact-iframe"
            src={resolvedPath}
            title={artifact.title[lang]}
            sandbox={sandboxPolicy}
            allowFullScreen
          />
        )}
      </div>
    </div>
  );
}
