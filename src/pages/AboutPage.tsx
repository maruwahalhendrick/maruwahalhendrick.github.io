import type { Lang, SyncedRepo } from '../types/content';
import { icons } from '../components/Icons';

const t = (lang: Lang, key: string) => {
  const dict: Record<string, { en: string; id: string }> = {
    kicker: { en: 'Colophon & Index', id: 'Kolofon & Indeks' },
    title: { en: 'About the Atelier', id: 'Tentang Atelier' },
    subtitle: {
      en: 'Maruwahal Hendrick — independent Open R&D focused on local-first AI on legacy hardware, pure-C11 inference engines, offline language models, and deterministic systems. Static site, zero runtime backend, no tracking.',
      id: 'Maruwahal Hendrick — Open R&D independen yang berfokus pada AI local-first di perangkat keras lama, engine inferensi C11 murni, model bahasa offline, dan sistem deterministik. Situs statis, tanpa backend runtime, tanpa pelacakan.',
    },
    methodology: { en: 'Field Constraints & Method', id: 'Batasan & Metode Lapangan' },
    deployedOn: { en: 'Publication & Build Sync', id: 'Publikasi & Sinkronisasi Build' },
    reposTitle: { en: 'Verified Open R&D Repositories', id: 'Repositori Open R&D Terverifikasi' },
    protocolNote: {
      en: 'Opt-in registry (maruwahal-atelier/v1): only repositories declaring a validated root atelier.json with publish: true appear in this ledger. Client and unrelated repositories are excluded.',
      id: 'Registri opt-in (maruwahal-atelier/v1): hanya repositori dengan atelier.json tervalidasi dan publish: true yang tercatat di indeks ini. Repositori klien dan proyek lain otomatis dikecualikan.',
    },
    github: { en: 'GitHub Profile', id: 'Profil GitHub' },
    rss: { en: 'RSS 2.0 Feed', id: 'Feed RSS 2.0' },
  };
  return dict[key]?.[lang] || key;
};

export default function AboutPage({ lang, repos, syncedAt }: { lang: Lang; repos: SyncedRepo[]; syncedAt: string }) {
  const syncDate = syncedAt.includes('T') ? `${syncedAt.slice(0, 10)} UTC` : syncedAt;

  return (
    <div className="mh-page-shell mh-about-shell">
      <header className="mh-about-masthead">
        <span className="mh-proto-kicker">{t(lang, 'kicker')}</span>
        <h1 className="mh-about-title">{t(lang, 'title')}</h1>
        <p className="mh-about-subtitle">{t(lang, 'subtitle')}</p>
        <div className="mh-about-links">
          <a href="https://github.com/maruwahalhendrick" target="_blank" rel="noopener noreferrer" className="mh-about-link">
            {icons.external} {t(lang, 'github')}
          </a>
          <a href="./rss.xml" className="mh-about-link">
            {icons.rss} {t(lang, 'rss')}
          </a>
        </div>
      </header>

      <div className="mh-about-columns">
        <section className="mh-about-col">
          <h2 className="mh-about-section-title">01 · {t(lang, 'methodology')}</h2>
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

        <section className="mh-about-col">
          <h2 className="mh-about-section-title">02 · {t(lang, 'deployedOn')}</h2>
          <ul className="mh-about-list">
            {lang === 'id' ? (
              <>
                <li>Build statis GitHub Pages dari <code>github.com/maruwahalhendrick</code></li>
                <li>Sinkronisasi otomatis <code>atelier.json</code> dan feed RSS 2.0 saat build via GitHub Actions</li>
                <li>Terakhir disinkronkan: {syncDate}</li>
              </>
            ) : (
              <>
                <li>Static GitHub Pages build from <code>github.com/maruwahalhendrick</code></li>
                <li>Build-time GitHub Actions syncs verified <code>atelier.json</code> manifests and builds RSS 2.0 automatically</li>
                <li>Last synced: {syncDate}</li>
              </>
            )}
          </ul>
        </section>
      </div>

      <section className="mh-about-ledger-section">
        <div className="mh-about-ledger-head">
          <div>
            <h2 className="mh-about-section-title">03 · {t(lang, 'reposTitle')}</h2>
            <p className="mh-about-note">{t(lang, 'protocolNote')}</p>
          </div>
          <span className="mh-about-count mh-tabular">{String(repos.length).padStart(2, '0')} {lang === 'id' ? 'REPO' : 'REPOS'}</span>
        </div>

        <ol className="mh-repo-ledger">
          {repos.map((repo, idx) => {
            const desc =
              repo.description ||
              (repo.name === 'nemotron-gemini-compare'
                ? lang === 'id'
                  ? 'Sintesis perbandingan frontier terbuka (NVIDIA Nemotron 3.5 / Ultra) vs tertutup (Google Gemini 3.8 Flash / 3.1 Pro)'
                  : 'Open vs closed frontier market synthesis comparing NVIDIA Nemotron 3.5 / Ultra against Google Gemini 3.8 Flash / 3.1 Pro'
                : '');
            const metaBits = [
              repo.language || 'Mixed',
              repo.updatedAt.slice(0, 10),
              repo.stars > 0 ? `${repo.stars} ${lang === 'id' ? 'bintang' : 'stars'}` : null,
              repo.forks > 0 ? `${repo.forks} fork` : null,
            ].filter(Boolean);
            return (
              <li key={repo.fullName} className="mh-repo-ledger-item">
                <a href={repo.htmlUrl} target="_blank" rel="noopener noreferrer" className="mh-repo-ledger-link">
                  <span className="mh-repo-index mh-tabular">{String(idx + 1).padStart(2, '0')}</span>
                  <span className="mh-repo-main">
                    <strong className="mh-repo-name">{repo.name}</strong>
                    {desc && <span className="mh-repo-desc">{desc}</span>}
                  </span>
                  <span className="mh-repo-meta mh-tabular">{metaBits.join(' · ')}</span>
                  <span className="mh-repo-ext" aria-hidden="true">{icons.external}</span>
                </a>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
