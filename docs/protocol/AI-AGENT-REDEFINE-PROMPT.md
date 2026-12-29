# AI Agent Prompt — Onboard / Redefine Any Repo to `maruwahal-atelier/v1`

Copy & paste prompt di bawah ini ke AI agent mana pun (Hermes, Claude Code, Codex, Antigravity, Gemini CLI) saat berada di root repositori GitHub milik **Maruwahal Hendrick**. Agent akan membaca isi repo secara faktual dan menghasilkan 1 berkas `atelier.json` yang 100% deterministik, nol halusinasi, dan langsung terbaca otomatis oleh website Open R&D 3D Voxel Atelier.

---

```markdown
# TASK: Generate Strict Factual `atelier.json` (`maruwahal-atelier/v1`) for This Repository

You are onboarding/redefining this GitHub repository so that Maruwahal Hendrick's Open R&D Website (`maruwahal-open-rd`) can deterministically sync, categorize, and render this project's 3D bookshelf volume, desk telemetry, lab notes, and interactive charts WITHOUT requiring future AI edits on the website.

## NON-NEGOTIABLE ANTI-HALLUCINATION RULES
1. **READ THE REPO FIRST:** Inspect `README.md`, `package.json`, scripts, benchmark CSV/JSON/HTML reports, source files, and `git log -n 5` before writing a single field.
2. **ZERO FABRICATED NUMBERS:** Every metric, percentage, latency, RAM figure, date, URL, and chart data point MUST come directly from verified files inside this repository. If a metric does not exist in this repo, omit it — NEVER invent or estimate numbers.
3. **ZERO UNICODE EMOJIS:** Do not put any Unicode emojis anywhere inside `atelier.json`.
4. **BILINGUAL DISCIPLINE:** Every `{ "en": "...", "id": "..." }` text field MUST provide clear, concise English (`en`) and natural Indonesian (`id`) translations. Keep `en` crisp and technical; avoid vague buzzwords.
5. **VALID JSON ONLY:** Output the file strictly at `./atelier.json` (UTF-8, 2-space indent, no trailing commas, no comments).

## CLASSIFICATION RULES (`shelfTier` & `kind`)
Choose the exact `shelfTier` (integer `0..3`) based on what this repository actually is:
- `0` (`kind: "paper"` or `"project"`): Peer-reviewed studies, LLM/ML benchmarks, forensic evaluations, model comparisons.
- `1` (`kind: "project"`): Edge AI agents, harnesses, CLI systems, REST APIs, backend/full-stack engineering repos.
- `2` (`kind: "webapp"`): Client websites, coffee/brand storefronts, e-commerce apps, web reviews.
- `3` (`kind: "deck"` or `"interactive"`): Visual slide decks, client SOP briefings, zines, interactive storybooks, editorial prototypes.

Choose optional `station` (where live desk telemetry should also appear):
- `"thinkpad"` for benchmarks & model evaluations
- `"harness"` for agents, CLI harnesses, or systems tooling
- `"papers"` for studies, technical reports, or dated engineering logs
- `"archive"` (default) for general web apps, decks, and prototypes

## VISUALIZATION PRIMITIVES (`visualizations[]`)
Only include visualizations backed by REAL data in this repo. Supported `type` values:
1. `"bar-comparison"` — Ranked bars with optional `ceiling: { value, label }`.
   Fields: `{ type, title, subtitle?, unit, higherIsBetter?, ceiling?, items: [{ label, value (number!), tone: "emerald"|"forest"|"brass"|"terracotta"|"slate", note? }] }`
2. `"metric-matrix"` — Multi-column comparison table (models, versions, configs).
   Fields: `{ type, title, columns: [{ key, label, unit?, higherIsBetter? }], rows: [{ label, tag?, values: { [key]: number|string } }] }`
3. `"line-curve"` — Multi-series X/Y curve (RAM vs context, speed vs threads, loss vs steps).
   Fields: `{ type, title, xLabel, yLabel, yUnit?, ceiling?, series: [{ label, tone?, points: [{ x, y (number!) }] }] }`
4. `"architecture-layers"` — N-layer system architecture block diagram.
   Fields: `{ type, title, layers: [{ tag, title, desc, tone? }] }`
5. `"callout-cards"` — Paired plain-language (`eli5`) + technical (`forensic`) breakdown cards, with optional `codeSnippet: { label, code }`.

If this repo is a simple visual deck or static web site with no benchmark numbers, use 1 `"architecture-layers"` or `"callout-cards"` describing its real structure/pages, OR set `"visualizations": []`.

## REQUIRED JSON TEMPLATE (`./atelier.json`)
```json
{
  "protocol": "maruwahal-atelier/v1",
  "slug": "<kebab-case-repo-slug>",
  "kind": "paper | project | interactive | deck | webapp",
  "shelfTier": 0,
  "station": "archive | papers | thinkpad | harness",
  "date": "YYYY-MM-DD",
  "title": {
    "en": "<Concise English Title>",
    "id": "<Judul Bahasa Indonesia>"
  },
  "subtitle": {
    "en": "<1-line factual subtitle>",
    "id": "<Subjudul faktual 1 baris>"
  },
  "summary": {
    "en": "<2-3 sentences strictly grounded in repo contents>",
    "id": "<2-3 kalimat faktual berdasarkan isi repo>"
  },
  "headlineStat": "<Single strongest verified fact, e.g. '0 MB idle RAM' or 'Static HTML Deck'>",
  "hardwareTarget": "<Optional target environment, e.g. 'ThinkPad E430 (i5-2520M)' or 'Any modern browser'>",
  "installCmd": "<Optional real CLI command from README>",
  "liveUrl": "<Optional verified https:// live URL if deployed on GitHub Pages>",
  "tags": ["tag-1", "tag-2", "tag-3"],
  "metrics": [
    {
      "label": { "en": "<Metric Name>", "id": "<Nama Metrik>" },
      "value": "<Exact Verified Value>",
      "note": { "en": "<Optional context>", "id": "<Konteks opsional>" }
    }
  ],
  "visualizations": [],
  "notes": [
    {
      "id": "<slug>-note-1",
      "date": "YYYY-MM-DD",
      "tag": "finding | experiment | release | architecture",
      "title": { "en": "<Dated lab note title>", "id": "<Judul catatan lab>" },
      "body": { "en": "<Factual finding>", "id": "<Temuan faktual>" }
    }
  ],
  "telemetry": {
    "thinkpadLines": [
      "> KEY 1 : <max 48 chars>",
      "> KEY 2 : <max 48 chars>"
    ],
    "crtWaveform": {
      "label": "<MAX 24 CHARS>",
      "stat": "<MAX 32 CHARS>",
      "shape": "sine | spike | square | burst"
    }
  },
  "artifacts": [
    {
      "slug": "<artifact-slug>",
      "title": { "en": "<Artifact Title>", "id": "<Judul Artefak>" },
      "url": "https://maruwahalhendrick.github.io/<repo>/<file>.html",
      "format": "Standalone HTML"
    }
  ]
}
```

## FINAL VERIFICATION BEFORE FINISHING
1. Parse `./atelier.json` with `node -e "JSON.parse(require('fs').readFileSync('atelier.json','utf8'))"` to confirm valid JSON.
2. Verify every single `number` inside `visualizations` is a real JSON number (not a quoted string or NaN).
3. Verify `date` matches `YYYY-MM-DD`, `slug` matches `/^[a-z0-9][a-z0-9-_]{1,63}$/`, and zero emojis exist.
4. Report a short summary of the generated `atelier.json` and which files in the repo each metric came from.
```
