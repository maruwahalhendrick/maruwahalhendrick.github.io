import { Lang, SyncedRepo } from '../types/content';
import { icons } from '../components/Icons';

const t = (lang: Lang, key: string) => {
  const dict: Record<string, { en: string; id: string }> = {
    title: { en: 'About', id: 'Tentang' },
    subtitle: {
      en: 'Maruwahal Hendrick — independent Open R&D focused on local-first AI on legacy hardware, pure-C11 inference engines, offline language models, and deterministic systems. Static site, zero runtime backend, no tracking.',
      id: 'Maruwahal Hendrick — Open R&D independen yang berfokus pada AI local-first di perangkat keras lama, engine inferensi C11 murni, model bahasa offline, dan sistem deterministik. Situs statis, tanpa backend runtime, tanpa pelacakan.',
    },
    methodology: { en: 'Open Methodology', id: 'Metodologi Terbuka' },
    deployedOn: { en: 'Deployment & Sync', id: 'Deploy & Sinkronisasi' },
    reposTitle: { en: 'Protocol-Verified Open R&D Repositories', id: 'Repositori Open R&D Terverifikasi Protokol' },
    protocolNote: {
      en: 'Strict opt-in filter (maruwahal-atelier/v1): only repositories with a valid root atelier.json carrying portal: "maruwahal-open-rd" and publish: true (or verified Open R&D dossiers) appear here. Client and unrelated repositories are excluded.',
      id: 'Filter opt-in ketat (maruwahal-atelier/v1): hanya repositori dengan atelier.json valid berisi portal: "maruwahal-open-rd" dan publish: true (atau dossier R&D terverifikasi) yang tampil di sini. Repositori klien dan proyek lain otomatis dikecualikan.',
    },
    github: { en: 'GitHub', id: 'GitHub' },
    rss: { en: 'RSS Feed', id: 'Feed RSS' },
  };
  return dict[key]?.[lang] || key;
};

export default function AboutPage({ lang, repos, syncedAt }: { lang: Lang; repos: SyncedRepo[]; syncedAt: string }) {
  return (
    <div className="mh-page-shell mh-about-shell">
      <h1 className="mh-about-title">{t(lang, 'title')}</h1>
      <p className="mh-about-subtitle">{t(lang, 'subtitle')}</p>

      <section className="mh-about-section">
        <h2 className="mh-about-section-title">{t(lang, 'methodology')}</h2>
        <ul className="mh-about-list">
          {lang === 'id' ? (
            <>
              <li>Batasan perangkat keras nyata: ThinkPad E430 (Intel Core i5-2520M Sandy Bridge 2011, 5,63 GiB RAM, CPU-only) &amp; perangkat Android</li>
              <li>Setiap klaim didukung telemetri kernel mentah, flag CLI yang dapat direproduksi, dan repositori publik</li>
              <li>Publikasi dua kedalaman: panduan visual bahasa sederhana dipasangkan dengan dossier teknis forensik lengkap</li>
            </>
          ) : (
            <>
              <li>Real hardware constraints: ThinkPad E430 (2011 Intel Core i5-2520M Sandy Bridge, 5.63 GiB RAM, CPU-only) &amp; Android devices</li>
              <li>Every claim backed by raw kernel telemetry, reproducible CLI flags, and public repositories</li>
              <li>Dual-depth publications: plain-language visual explainers paired with full forensic technical dossiers</li>
            </>
          )}
        </ul>
      </section>

      <section className="mh-about-section">
        <h2 className="mh-about-section-title">{t(lang, 'deployedOn')}</h2>
        <ul className="mh-about-list">
          {lang === 'id' ? (
            <>
              <li>Build statis GitHub Pages dari <code>github.com/maruwahalhendrick</code></li>
              <li>Sinkronisasi otomatis <code>atelier.json</code> dan feed RSS 2.0 saat build via GitHub Actions</li>
              <li>Terakhir disinkronkan: {syncedAt.includes('T') ? `${syncedAt.slice(0, 10)} UTC` : syncedAt}</li>
            </>
          ) : (
            <>
              <li>Static GitHub Pages build from <code>github.com/maruwahalhendrick</code></li>
              <li>Build-time GitHub Actions syncs verified <code>atelier.json</code> manifests and builds RSS 2.0 automatically</li>
              <li>Last synced: {syncedAt.includes('T') ? `${syncedAt.slice(0, 10)} UTC` : syncedAt}</li>
            </>
          )}
        </ul>
      </section>

      <section className="mh-about-section mh-about-repos">
        <h2 className="mh-about-section-title">{t(lang, 'reposTitle')}</h2>
        <p className="mh-about-subtitle" style={{ marginBottom: 14, fontSize: 12.5 }}>{t(lang, 'protocolNote')}</p>
        <ul className="mh-repo-list">
          {repos.map((repo) => {
            const counts = [
              repo.stars > 0 ? `${repo.stars} ${lang === 'id' ? 'bintang' : 'stars'}` : null,
              repo.forks > 0 ? `${repo.forks} fork` : null,
            ].filter(Boolean);
            return (
              <li key={repo.fullName}>
                <a href={repo.htmlUrl} target="_blank" rel="noopener noreferrer" className="mh-repo-item mh-repo-card-link">
                  <span className="mh-repo-name">{repo.name} {icons.external}</span>
                  {repo.description && <span className="mh-repo-desc">{repo.description}</span>}
                  <span className="mh-repo-meta">
                    {[repo.language || 'Mixed', repo.updatedAt.slice(0, 10), ...counts].join(' · ')}
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="mh-about-links">
        <a href="https://github.com/maruwahalhendrick" target="_blank" rel="noopener noreferrer" className="mh-about-link">
          {icons.external} {t(lang, 'github')}
        </a>
        <a href="./rss.xml" className="mh-about-link">
          {icons.rss} {t(lang, 'rss')}
        </a>
      </section>
    </div>
  );
}
