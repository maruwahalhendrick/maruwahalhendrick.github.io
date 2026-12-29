import { useState } from 'react';
import type { Lang } from '../types/content';
import type { ProtocolTone, ProtocolVisualization } from '../protocol/types';

const TONE_HEX: Record<ProtocolTone, string> = {
  emerald: '#086B3E',
  forest: '#0E2B1A',
  brass: '#8A6229',
  terracotta: '#9E472A',
  slate: '#3F4E44',
};

function fmtPlate(idx: number): string {
  return String(idx + 1).padStart(2, '0');
}

function MatrixPlate({ viz, lang, idx }: { viz: Extract<ProtocolVisualization, { type: 'metric-matrix' }>; lang: Lang; idx: number }) {
  const [sortKey, setSortKey] = useState<string | null>(null);
  const rows = [...viz.rows].sort((a, b) => {
    if (!sortKey) return 0;
    const col = viz.columns.find((c) => c.key === sortKey);
    const va = a.values[sortKey], vb = b.values[sortKey];
    return typeof va === 'number' && typeof vb === 'number'
      ? col?.higherIsBetter === false ? va - vb : vb - va
      : String(va ?? '').localeCompare(String(vb ?? ''));
  });
  const best = new Map<string, number>();
  for (const col of viz.columns) {
    const nums = viz.rows.map((r) => r.values[col.key]).filter((v): v is number => typeof v === 'number');
    if (nums.length) best.set(col.key, col.higherIsBetter === false ? Math.min(...nums) : Math.max(...nums));
  }
  return (
    <div className="mh-proto-plate">
      <div className="mh-plate-head">
        <span className="mh-proto-kicker">
          {lang === 'id' ? `Tabel ${fmtPlate(idx)} · Matriks Pengukuran` : `Table ${fmtPlate(idx)} · Measured Matrix`}
        </span>
        <h3 className="mh-proto-title mh-serif">{viz.title[lang]}</h3>
        {viz.subtitle && <p className="mh-proto-sub">{viz.subtitle[lang]}</p>}
      </div>
      <div className="mh-proto-table-wrap">
        <table className="mh-proto-table">
          <thead>
            <tr>
              <th>{lang === 'id' ? 'Entri' : 'Entry'}</th>
              {viz.columns.map((c) => (
                <th key={c.key}>
                  <button type="button" className={`mh-proto-sort-btn ${sortKey === c.key ? 'active' : ''}`} onClick={() => setSortKey(c.key)}>
                    {c.label[lang]} {c.unit ? `(${c.unit})` : ''}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.label}>
                <td><strong>{r.label}</strong>{r.tag && <span className="mh-proto-row-tag">{r.tag}</span>}</td>
                {viz.columns.map((c) => {
                  const v = r.values[c.key];
                  return <td key={c.key} className={`mh-tabular ${typeof v === 'number' && best.get(c.key) === v ? 'is-best' : ''}`}>{typeof v === 'number' ? v.toLocaleString('en-US') : v ?? '—'}</td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function CalloutPlate({ viz, lang, idx }: { viz: Extract<ProtocolVisualization, { type: 'callout-cards' }>; lang: Lang; idx: number }) {
  const [mode, setMode] = useState<'eli5' | 'forensic'>('eli5');
  return (
    <div className="mh-proto-plate">
      <div className="mh-proto-head-row">
        <div>
          <span className="mh-proto-kicker">
            {lang === 'id' ? `Catatan ${fmtPlate(idx)} · Dua Kedalaman` : `Notes ${fmtPlate(idx)} · Dual Depth`}
          </span>
          <h3 className="mh-proto-title mh-serif">{viz.title[lang]}</h3>
        </div>
        <div className="mh-proto-depth-toggle">
          <button type="button" className={mode === 'eli5' ? 'active' : ''} onClick={() => setMode('eli5')}>ELI5</button>
          <button type="button" className={mode === 'forensic' ? 'active' : ''} onClick={() => setMode('forensic')}>{lang === 'id' ? 'Forensik' : 'Forensic'}</button>
        </div>
      </div>
      <div className="mh-proto-callouts">
        {viz.cards.map((c) => (
          <div key={c.heading.en} className="mh-proto-callout-card">
            <h4>{c.heading[lang]}</h4>
            <p>{mode === 'eli5' ? c.eli5[lang] : c.forensic[lang]}</p>
            {c.codeSnippet && <pre className="mh-proto-code"><code>{c.codeSnippet.code}</code></pre>}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ProtocolVisualizer({ visualizations, lang }: { visualizations: ProtocolVisualization[]; lang: Lang }) {
  if (!visualizations?.length) return null;
  return (
    <div className="mh-proto-stack">
      {visualizations.map((viz, idx) => {
        const key = viz.id ?? `${viz.type}-${idx}`;
        if (viz.type === 'metric-matrix') return <MatrixPlate key={key} viz={viz} lang={lang} idx={idx} />;
        if (viz.type === 'callout-cards') return <CalloutPlate key={key} viz={viz} lang={lang} idx={idx} />;
        if (viz.type === 'bar-comparison') {
          const maxV = Math.max(viz.ceiling?.value ?? 0, ...viz.items.map((i) => i.value), 1);
          return (
            <div key={key} className="mh-proto-plate">
              <div className="mh-plate-head">
                <span className="mh-proto-kicker">
                  {lang === 'id' ? `Pelat ${fmtPlate(idx)} · Komparasi` : `Plate ${fmtPlate(idx)} · Comparative Telemetry`}
                  {viz.unit ? ` (${viz.unit})` : ''}
                </span>
                <h3 className="mh-proto-title mh-serif">{viz.title[lang]}</h3>
                {viz.subtitle && <p className="mh-proto-sub">{viz.subtitle[lang]}</p>}
              </div>
              <div className="mh-proto-bars">
                {viz.items.map((it) => (
                  <div key={it.label} className="mh-proto-bar-row">
                    <div className="mh-proto-bar-meta">
                      <strong>{it.label}</strong>{it.note && <span className="mh-proto-bar-note">{it.note}</span>}
                      <span className="mh-proto-bar-val mh-tabular">{it.value.toLocaleString('en-US')} {viz.unit}{viz.ceiling && it.value > viz.ceiling.value ? (lang === 'id' ? ' (MELEBIHI BATAS)' : ' (OVER CEILING)') : ''}</span>
                    </div>
                    <div className="mh-proto-bar-track">
                      <div className="mh-proto-bar-fill" style={{ width: `${Math.max(3, Math.min(100, (it.value / maxV) * 100))}%`, backgroundColor: TONE_HEX[it.tone ?? 'emerald'] }} />
                      {viz.ceiling && <div className="mh-proto-ceiling-mark" style={{ left: `${Math.min(100, (viz.ceiling.value / maxV) * 100)}%` }} title={viz.ceiling.label} />}
                    </div>
                  </div>
                ))}
              </div>
              {viz.ceiling && <div className="mh-proto-footnote">{lang === 'id' ? 'Batas:' : 'Ceiling:'} <strong>{viz.ceiling.label}</strong> ({viz.ceiling.value.toLocaleString('en-US')} {viz.unit})</div>}
            </div>
          );
        }
        if (viz.type === 'architecture-layers') {
          return (
            <div key={key} className="mh-proto-plate">
              <div className="mh-plate-head">
                <span className="mh-proto-kicker">
                  {lang === 'id' ? `Skema ${fmtPlate(idx)} · ${viz.layers.length} Lapisan` : `Schematic ${fmtPlate(idx)} · ${viz.layers.length}-Layer System`}
                </span>
                <h3 className="mh-proto-title mh-serif">{viz.title[lang]}</h3>
                {viz.subtitle && <p className="mh-proto-sub">{viz.subtitle[lang]}</p>}
              </div>
              <div className={`mh-proto-layers ${viz.layers.length === 4 ? 'is-even-4' : ''}`}>
                {viz.layers.map((l) => (
                  <div key={l.tag} className={`mh-proto-layer-card tone-${l.tone ?? 'emerald'}`}>
                    <span className="mh-proto-layer-tag">{l.tag}</span><strong>{l.title[lang]}</strong><p>{l.desc[lang]}</p>
                  </div>
                ))}
              </div>
            </div>
          );
        }
        if (viz.type === 'embed-html') {
          const nonFrameable =
            /^https?:\/\/(github\.com|colab\.research\.google\.com|www\.kaggle\.com|kaggle\.com)\//i.test(viz.url) ||
            /\.pdf(\?|$)/i.test(viz.url);
          return (
            <div key={key} className="mh-proto-plate">
              <div className="mh-proto-head-row">
                <div>
                  <span className="mh-proto-kicker">
                    {lang === 'id' ? `Pelat ${fmtPlate(idx)} · Dossier Interaktif` : `Plate ${fmtPlate(idx)} · Interactive Dossier`}
                  </span>
                  <h3 className="mh-proto-title mh-serif">{viz.title[lang]}</h3>
                  {viz.subtitle && <p className="mh-proto-sub">{viz.subtitle[lang]}</p>}
                </div>
                <a href={viz.url} target="_blank" rel="noopener noreferrer" className="mh-btn-secondary">
                  {lang === 'id' ? 'Buka Penuh' : 'Open Standalone'}
                </a>
              </div>
              {nonFrameable ? (
                <div className="mh-artifact-external-inline">
                  <p>
                    {lang === 'id'
                      ? 'Sumber eksternal ini (GitHub/Colab/PDF) melarang embed iframe demi keamanan browser. Buka langsung di tab baru.'
                      : 'This external source (GitHub/Colab/PDF) disallows iframe embedding. Open it directly in a new tab.'}
                  </p>
                  <a href={viz.url} target="_blank" rel="noopener noreferrer" className="mh-btn-primary">
                    {lang === 'id' ? 'Buka di Tab Baru' : 'Open in New Tab'}
                  </a>
                </div>
              ) : (
                <iframe
                  src={viz.url}
                  title={viz.title[lang]}
                  className="mh-proto-embed-frame"
                  style={{ height: `${viz.height ?? 480}px` }}
                  sandbox="allow-scripts"
                  loading="lazy"
                />
              )}
              {viz.caption && <div className="mh-proto-footnote">{viz.caption[lang]}</div>}
            </div>
          );
        }
        if (viz.type === 'figure-media') {
          return (
            <div key={key} className="mh-proto-plate">
              <div className="mh-plate-head">
                <span className="mh-proto-kicker">
                  {lang === 'id' ? `Gambar ${fmtPlate(idx)} · Arsip Visual` : `Figure ${fmtPlate(idx)} · Archival Plate`}
                </span>
                <h3 className="mh-proto-title mh-serif">{viz.title[lang]}</h3>
                {viz.subtitle && <p className="mh-proto-sub">{viz.subtitle[lang]}</p>}
              </div>
              <figure className="mh-proto-figure">
                <img src={viz.src} alt={viz.alt} decoding="async" referrerPolicy="no-referrer" />
                {viz.caption && <figcaption className="mh-proto-footnote">{viz.caption[lang]}</figcaption>}
              </figure>
            </div>
          );
        }
        // line-curve
        const allY = [...viz.series.flatMap((s) => s.points.map((p) => p.y)), ...(viz.ceiling ? [viz.ceiling.value] : [])];
        const minY = Math.min(0, ...allY), maxY = Math.max(...allY, 1) * 1.1;
        const W = 600, H = 224, padL = 64, padR = 52, padT = 24, padB = 42, pw = W - padL - padR, ph = H - padT - padB;
        const toY = (y: number) => padT + ph - ((y - minY) / Math.max(1e-5, maxY - minY)) * ph;
        const toX = (i: number, n: number) => padL + (n <= 1 ? pw / 2 : (i / (n - 1)) * pw);
        const xs = viz.series[0]?.points.map((p) => String(p.x)) ?? [];
        return (
          <div key={key} className="mh-proto-plate">
            <div className="mh-plate-head">
              <span className="mh-proto-kicker">
                {lang === 'id' ? `Grafik ${fmtPlate(idx)}` : `Figure ${fmtPlate(idx)}`} · {viz.xLabel} vs {viz.yLabel}
              </span>
              <h3 className="mh-proto-title mh-serif">{viz.title[lang]}</h3>
              {viz.subtitle && <p className="mh-proto-sub">{viz.subtitle[lang]}</p>}
            </div>
            <svg width="100%" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={viz.title[lang]}>
              <rect width={W} height={H} fill="#FCF9F2" />
              {[0, 0.5, 1].map((f) => { const v = minY + (maxY - minY) * f, py = toY(v); return <g key={f}><line x1={padL} y1={py} x2={W - padR} y2={py} stroke="#DFD8C6" /><text x={padL - 8} y={py + 4} fontFamily="JetBrains Mono, monospace" fontSize="10" fill="#4A5A4E" textAnchor="end">{Math.round(v)}{viz.yUnit ? ` ${viz.yUnit}` : ''}</text></g>; })}
              <line x1={padL} y1={padT} x2={padL} y2={H - padB} stroke="#0B1910" strokeWidth="1.3" />
              <line x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} stroke="#0B1910" strokeWidth="1.3" />
              {viz.ceiling && <g><line x1={padL} y1={toY(viz.ceiling.value)} x2={W - padR} y2={toY(viz.ceiling.value)} stroke="#9E472A" strokeWidth="1.6" strokeDasharray="5 4" /><text x={W - padR} y={toY(viz.ceiling.value) - 6} fontFamily="JetBrains Mono, monospace" fontSize="10" fontWeight="700" fill="#9E472A" textAnchor="end">{viz.ceiling.label}</text></g>}
              {viz.series.map((s) => { const col = TONE_HEX[s.tone ?? 'emerald']; return <g key={s.label}><path d={s.points.map((p, i) => `${i ? 'L' : 'M'} ${toX(i, s.points.length)} ${toY(p.y)}`).join(' ')} fill="none" stroke={col} strokeWidth="2.4" />{s.points.map((p, i) => <circle key={i} cx={toX(i, s.points.length)} cy={toY(p.y)} r="3.8" fill={col} />)}</g>; })}
              {xs.map((l, i) => <text key={`${l}-${i}`} x={toX(i, xs.length)} y={H - padB + 18} fontFamily="JetBrains Mono, monospace" fontSize="10" fill="#4A5A4E" textAnchor={xs.length >= 2 && i === 0 ? 'start' : xs.length >= 2 && i === xs.length - 1 ? 'end' : 'middle'}>{l}</text>)}
            </svg>
            <div className="mh-proto-legend">{viz.series.map((s) => <span key={s.label} className="mh-proto-legend-item"><i style={{ backgroundColor: TONE_HEX[s.tone ?? 'emerald'] }} />{s.label}</span>)}</div>
          </div>
        );
      })}
    </div>
  );
}
