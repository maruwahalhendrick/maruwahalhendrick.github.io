import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { WORKS } from '../src/data/works.ts';
import { LAB_NOTES } from '../src/data/notes.ts';
import { ARTIFACTS } from '../src/data/artifacts.ts';
import { hydrateAtelierFromSync } from '../src/protocol/adapter.ts';

const PUBLIC_DIR = join(process.cwd(), 'public');
const OUT_PATH = join(PUBLIC_DIR, 'rss.xml');
const SYNC_PATH = join(process.cwd(), 'src/generated/atelier-sync.json');
const SITE_URL = 'https://maruwahalhendrick.github.io/maruwahal-open-rd';
const SITE_TITLE = 'Maruwahal Hendrick — Open R&D';
const SITE_DESC = 'Independent Open R&D: edge AI, offline language models, pure-C11 inference, and deterministic systems on legacy hardware.';
const AUTHOR = 'Maruwahal Hendrick';

function escapeXml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function rfc2822(dateStr) {
  const d = new Date(dateStr);
  return Number.isNaN(d.getTime()) ? new Date().toUTCString() : d.toUTCString();
}

function buildRss() {
  const syncPayload = existsSync(SYNC_PATH)
    ? JSON.parse(readFileSync(SYNC_PATH, 'utf8'))
    : { protocol: 'maruwahal-atelier/v1', syncedAt: new Date().toISOString(), username: 'maruwahalhendrick', source: 'fallback', entries: [] };

  const hydrated = hydrateAtelierFromSync({
    syncPayload,
    baseWorks: WORKS,
    baseNotes: LAB_NOTES,
    baseArtifacts: ARTIFACTS,
  });

  const items = [];

  for (const work of hydrated.works) {
    const link = `${SITE_URL}/#/work/${work.slug}`;
    const cats = work.tags.map((t) => `<category>${escapeXml(t)}</category>`).join('');
    items.push(`
  <item>
    <title>${escapeXml(work.title.en)}</title>
    <link>${escapeXml(link)}</link>
    <guid isPermaLink="false">${escapeXml(`work:${work.slug}`)}</guid>
    <pubDate>${rfc2822(work.date)}</pubDate>
    <description>${escapeXml(`${work.headlineStat} — ${work.summary.en}`)}</description>
    ${cats}
  </item>`);
  }

  for (const note of hydrated.notes) {
    const link = note.relatedSlug ? `${SITE_URL}/#/work/${note.relatedSlug}` : `${SITE_URL}/#/`;
    items.push(`
  <item>
    <title>${escapeXml(note.title.en)}</title>
    <link>${escapeXml(link)}</link>
    <guid isPermaLink="false">${escapeXml(`note:${note.id}`)}</guid>
    <pubDate>${rfc2822(note.date)}</pubDate>
    <description>${escapeXml(note.body.en)}</description>
    <category>lab-notes</category>
  </item>`);
  }

  return `<?xml version="1.0" encoding="UTF-8" ?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(SITE_TITLE)}</title>
    <link>${escapeXml(SITE_URL)}</link>
    <description>${escapeXml(SITE_DESC)}</description>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <managingEditor>${escapeXml(AUTHOR)}</managingEditor>
    <webMaster>${escapeXml(AUTHOR)}</webMaster>
    <atom:link href="${escapeXml(`${SITE_URL}/rss.xml`)}" rel="self" type="application/rss+xml" />${items.join('')}
  </channel>
</rss>\n`;
}

function main() {
  if (!existsSync(PUBLIC_DIR)) mkdirSync(PUBLIC_DIR, { recursive: true });
  const xml = buildRss();
  writeFileSync(OUT_PATH, xml);
  console.log(`generated RSS -> ${OUT_PATH} (${xml.length} bytes)`);
}

main();
