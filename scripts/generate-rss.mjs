import { writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

import { WORKS } from '../src/data/works.ts';
import { LAB_NOTES } from '../src/data/notes.ts';

const PUBLIC_DIR = join(process.cwd(), 'public');
const OUT_PATH = join(PUBLIC_DIR, 'rss.xml');
const SITE_URL = 'https://maruwahalhendrick.github.io/maruwahal-open-rd';
const SITE_TITLE = 'Maruwahal Hendrick — Open R&D';
const SITE_DESC = 'Independent Open R&D: edge AI, offline language models, deterministic systems on legacy hardware.';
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
  return new Date(dateStr).toUTCString();
}

function buildRss() {
  const items = [];

  for (const work of WORKS) {
    const link = work.repoUrl || work.liveUrl || `${SITE_URL}/works/${work.slug}`;
    const title = escapeXml(work.title.en);
    const desc = escapeXml(work.summary.en);
    const pubDate = rfc2822(work.date);
    const guid = link;

    items.push(`
  <item>
    <title>${title}</title>
    <link>${escapeXml(link)}</link>
    <guid isPermaLink="true">${guid}</guid>
    <pubDate>${pubDate}</pubDate>
    <description>${desc}</description>
    <category>${work.tags.map(t => escapeXml(t)).join('</category><category>')}</category>
  </item>`);
  }

  for (const note of LAB_NOTES) {
    const link = note.relatedSlug ? `${SITE_URL}/works/${note.relatedSlug}` : `${SITE_URL}/notes`;
    const title = escapeXml(note.title.en);
    const desc = escapeXml(note.body.en);
    const pubDate = rfc2822(note.date);

    items.push(`
  <item>
    <title>${title}</title>
    <link>${escapeXml(link)}</link>
    <guid isPermaLink="true">${link}</guid>
    <pubDate>${pubDate}</pubDate>
    <description>${desc}</description>
    <category>lab-notes</category>
  </item>`);
  }

  const itemsXml = items.join('');

  return `<?xml version="1.0" encoding="UTF-8" ?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(SITE_TITLE)}</title>
    <link>${escapeXml(SITE_URL)}</link>
    <description>${escapeXml(SITE_DESC)}</description>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <managingEditor>${escapeXml(AUTHOR)}</managingEditor>
    <webMaster>${escapeXml(AUTHOR)}</webMaster>
    <atom:link href="${escapeXml(`${SITE_URL}/rss.xml`)}" rel="self" type="application/rss+xml" />
    ${itemsXml}
  </channel>
</rss>`;
}

async function main() {
  if (!existsSync(PUBLIC_DIR)) {
    mkdirSync(PUBLIC_DIR, { recursive: true });
  }

  const xml = buildRss();
  writeFileSync(OUT_PATH, xml);

  console.log(`generated RSS -> ${OUT_PATH} (${xml.length} bytes)`);
}

main().catch(err => {
  console.error(`fatal: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});
