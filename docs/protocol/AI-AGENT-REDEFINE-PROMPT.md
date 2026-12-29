# AI Agent Prompt — Onboard / Redefine an Open R&D Repo to `maruwahal-atelier/v1`

Copy & paste prompt di bawah ini ke AI agent mana pun (Hermes, Claude Code, Codex, Antigravity, Gemini CLI) **HANYA** di repositori Open R&D milik **Maruwahal Hendrick** yang ingin dipublikasikan ke website `maruwahal-open-rd`.

> **STRICT OPT-IN GATE:** Website Open R&D sekarang **hanya menampilkan repositori yang memiliki identitas protokol valid** (`"portal": "maruwahal-open-rd"`, `"publish": true`, `"shelfTier": 0 | 1`). Repositori klien, toko/kafe, atau proyek luar **TIDAK BOLEH** diberi `atelier.json` sehingga otomatis terfilter keluar dari website.

---

```markdown
# TASK: Generate Strict Factual `atelier.json` (`maruwahal-atelier/v1`) for This Open R&D Repository

You are onboarding/redefining this GitHub repository so that Maruwahal Hendrick's Open R&D Website (`maruwahal-open-rd`) deterministically admits, categorizes, and renders this project's 3D bookshelf volume, desk telemetry, lab notes, and interactive charts WITHOUT requiring future AI edits on the website.

## STRICT OPT-IN IDENTITY GATE (DO NOT SKIP!)
1. **VERIFY THIS IS AN OPEN R&D REPOSITORY:** Only proceed if this repo is Maruwahal Hendrick's genuine Open R&D work (research study, LLM/ML benchmark, inference engine, edge AI agent, harness, systems/CLI research tool, or interactive R&D explainer).
   - If this repo is a client commercial site, brand/cafe website, coursework, or external project (e.g., e-commerce, client slide deck), **STOP IMMEDIATELY** and tell the user this repo should NOT be given an `atelier.json` so it stays excluded from the Open R&D portal.
2. **MANDATORY IDENTITY FIELDS:** Every published Open R&D repo MUST include:
   - `"protocol": "maruwahal-atelier/v1"`
   - `"portal": "maruwahal-open-rd"` (mandatory identity token!)
   - `"publish": true` (set `false` only if the user explicitly asks for an unpublished draft)
   - `"shelfTier": 0` or `1` ONLY (Tiers 2 & 3 do not exist and are rejected by the validator!)

## NON-NEGOTIABLE ANTI-HALLUCINATION RULES
1. **READ THE REPO FIRST:** Inspect `README.md`, source files, scripts, benchmark CSV/JSON/HTML reports, and `git log -n 5` before writing a single field.
2. **ZERO FABRICATED NUMBERS:** Every metric, percentage, latency, RAM figure, date, URL, and chart data point MUST come directly from verified files inside this repository. If a metric does not exist in this repo, omit it — NEVER invent or estimate numbers.
3. **ZERO UNICODE EMOJIS:** Do not put any Unicode emojis anywhere inside `atelier.json`.
4. **BILINGUAL DISCIPLINE:** Every `{ "en": "...", "id": "..." }` text field MUST provide clear, native English (`en`) and natural Indonesian (`id`). Never leave Indonesian text inside `"en"`.
5. **VALID JSON ONLY:** Write strictly to `./atelier.json` (UTF-8, 2-space indent, no trailing commas, no comments).

## CLASSIFICATION RULES (`shelfTier` & `kind` — 2 TIERS ONLY)
- `shelfTier: 0` (**T1 — Open R&D Studies & Benchmarks**):
  - Use `kind: "paper"` or `"interactive"` for peer-reviewed studies, model benchmarks, forensic evaluations, model comparisons, or interactive technical explainers.
- `shelfTier: 1` (**T2 — Edge Systems, Harnesses & Engines**):
  - Use `kind: "project"` for inference engines (e.g., C/Rust/Python GGUF engines), offline AI agents, harnesses, voice/edge pipelines, and research tooling.

Choose optional `station` (where live desk telemetry should also appear):
- `"thinkpad"` for benchmarks & model evaluations
- `"harness"` for agents, inference engines, CLI harnesses, or systems tooling
- `"papers"` for studies, technical reports, or dated research notes
- `"notebooks"` for Colab/Kaggle self-hosted model endpoint notebook repos
- `"archive"` (default) for general Open R&D volumes

## VISUALIZATION PRIMITIVES (`visualizations[]`)
Only include visualizations backed by REAL data or REAL assets in this repo. Supported `type` values:
1. `"bar-comparison"` — Ranked bars with optional `ceiling: { value, label }`.
   Fields: `{ type, title, subtitle?, unit, higherIsBetter?, ceiling?, items: [{ label, value (number!), tone: "emerald"|"forest"|"brass"|"terracotta"|"slate", note? }] }`
2. `"metric-matrix"` — Multi-column comparison table (models, versions, configs).
   Fields: `{ type, title, columns: [{ key, label, unit?, higherIsBetter? }], rows: [{ label, tag?, values: { [key]: number|string } }] }`
3. `"line-curve"` — Multi-series X/Y curve (RAM vs context, speed vs threads, throughput vs batch).
   Fields: `{ type, title, xLabel, yLabel, yUnit?, ceiling?, series: [{ label, tone?, points: [{ x, y (number!) }] }] }`
4. `"architecture-layers"` — N-layer system architecture block diagram.
   Fields: `{ type, title, layers: [{ tag, title, desc, tone? }] }`
5. `"callout-cards"` — Paired plain-language (`eli5`) + technical (`forensic`) breakdown cards, with optional `codeSnippet: { label, code }`.
6. `"embed-html"` — Repo-owned bespoke interactive HTML visualization (rendered inline in a sandboxed iframe with 0 manual website updates!).
   Fields: `{ type, title, subtitle?, url: "https://...", height?: 480, caption? }`
7. `"figure-media"` — Repo-owned static `.svg` / `.webp` / `.png` architecture or benchmark diagram.
   Fields: `{ type, title, subtitle?, src: "https://raw.githubusercontent.com/.../diagram.svg", alt, caption? }`

## OPTIONAL OPEN R&D BLOCKS (INCLUDE WHEN PRESENT IN REPO)
- **`notebooks[]`** — If this repo contains runnable `.ipynb` files (e.g. Colab/Kaggle model hosting + tunnel to local harness):
  `[{ title: { en, id }, description?: { en, id }, path: "notebooks/serve.ipynb", runtime: "colab"|"kaggle"|"both", gpu?: "T4 16GB", tunnel?: "cloudflared", connectCmd?: "..." }]`
- **`futureWork[]`** — Real open research directions / unsolved bottlenecks discovered during this study (NOT a marketing roadmap):
  `[{ title: { en, id }, detail: { en, id }, scope: "exploratory"|"optimization"|"open-problem", openForContributors: true }]`
- **`contributors[]`** — Named collaborators (GitHub committers are also auto-detected at sync time, so declare non-commit collaborators or explicit roles here, e.g., Wopal, Axel):
  `[{ name: "Maruwahal Hendrick", github: "maruwahalhendrick", role: { en: "Lead Researcher", id: "Peneliti Utama" } }]`

## REQUIRED JSON TEMPLATE (`./atelier.json`)
```json
{
  "protocol": "maruwahal-atelier/v1",
  "portal": "maruwahal-open-rd",
  "publish": true,
  "slug": "<kebab-case-repo-slug>",
  "kind": "paper | project | interactive",
  "shelfTier": 0,
  "station": "archive | papers | thinkpad | harness",
  "date": "YYYY-MM-DD",
  "title": {
    "en": "<Concise Native English Title>",
    "id": "<Judul Bahasa Indonesia>"
  },
  "subtitle": {
    "en": "<1-line factual English subtitle>",
    "id": "<Subjudul faktual 1 baris>"
  },
  "summary": {
    "en": "<2-3 crisp factual English sentences grounded in repo contents>",
    "id": "<2-3 kalimat faktual berdasarkan isi repo>"
  },
  "headlineStat": "<Single strongest verified fact, e.g. '189 KB pure-C11 engine' or '0 MB idle RAM'>",
  "hardwareTarget": "<Optional real hardware target, e.g. 'ThinkPad E430 (i5-2520M, CPU-only)'>",
  "installCmd": "<Optional real build/install CLI command from README>",
  "liveUrl": "<Optional verified https:// live URL if deployed>",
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
2. Verify `"protocol": "maruwahal-atelier/v1"`, `"portal": "maruwahal-open-rd"`, `"publish": true`, and `"shelfTier"` is `0` or `1`.
3. Verify every `number` inside `visualizations` is a real JSON number (not a quoted string), `date` matches `YYYY-MM-DD`, `"en"` has zero Indonesian text, and zero emojis exist.
4. Report a short summary of the generated `atelier.json` and cite which file in the repo each metric came from.
```
