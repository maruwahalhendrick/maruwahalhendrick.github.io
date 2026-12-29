import { useState } from 'react';
import type { Lang } from '../types/content';
import type {
  ProtocolArchitectureLayersViz,
  ProtocolBarComparisonViz,
  ProtocolCalloutCardsViz,
  ProtocolLineCurveViz,
  ProtocolMetricMatrixViz,
  ProtocolTone,
  ProtocolVisualization,
} from '../protocol/types';

const TONE_HEX: Record<ProtocolTone, string> = {
  emerald: '#086B3E',
  forest: '#0E2B1A',
  brass: '#8A6229',
  terracotta: '#A65032',
  slate: '#334155',
};

function BarComparisonPlate({
  viz,
  lang,
}: {
  viz: ProtocolBarComparisonViz;
  lang: Lang;
}) {
  const maxVal = Math.max(
    viz.ceiling?.value ?? 0,
    ...viz.items.map((i) => i.value),
    1
  );

  return (
    <div className="mh-proto-plate">
      <div className="mh-proto-head">
        <span className="mh-proto-kicker">BAR COMPARISON · {viz.unit || 'VALUE'}</span>
        <h3 className="mh-proto-title mh-serif">{viz.title[lang]}</h3>
        {viz.subtitle && <p className="mh-proto-sub">{viz.subtitle[lang]}</p>}
      </div>

      <div className="mh-proto-bars">
        {viz.items.map((item) => {
          const pct = Math.max(3, Math.min(100, (item.value / maxVal) * 100));
          const color = TONE_HEX[item.tone ?? 'emerald'];
          const overCeiling = viz.ceiling && item.value > viz.ceiling.value;
          return (
            <div key={item.label} className="mh-proto-bar-row">
              <div className="mh-proto-bar-meta">
                <strong>{item.label}</strong>
                {item.note && <span className="mh-proto-bar-note">{item.note}</span>}
                <span className="mh-proto-bar-val mh-tabular">
                  {item.value.toLocaleString('en-US')} {viz.unit}
                  {overCeiling ? ' (OVER CEILING)' : ''}
                </span>
              </div>
              <div className="mh-proto-bar-track">
                <div
                  className="mh-proto-bar-fill"
                  style={{ width: `${pct}%`, backgroundColor: color }}
                />
                {viz.ceiling && (
                  <div
                    className="mh-proto-ceiling-mark"
                    style={{ left: `${Math.min(100, (viz.ceiling.value / maxVal) * 100)}%` }}
                    title={viz.ceiling.label}
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>

      {viz.ceiling && (
        <div className="mh-proto-footnote">
          Ceiling reference: <strong>{viz.ceiling.label}</strong> ({viz.ceiling.value.toLocaleString('en-US')} {viz.unit})
        </div>
      )}
    </div>
  );
}

function MetricMatrixPlate({
  viz,
  lang,
}: {
  viz: ProtocolMetricMatrixViz;
  lang: Lang;
}) {
  const [sortKey, setSortKey] = useState<string | null>(null);

  const sortedRows = [...viz.rows].sort((a, b) => {
    if (!sortKey) return 0;
    const col = viz.columns.find((c) => c.key === sortKey);
    const va = a.values[sortKey];
    const vb = b.values[sortKey];
    if (typeof va === 'number' && typeof vb === 'number') {
      return col?.higherIsBetter === false ? va - vb : vb - va;
    }
    return String(va ?? '').localeCompare(String(vb ?? ''));
  });

  // Compute best numeric value per column for deterministic highlight
  const bestByCol = new Map<string, number>();
  for (const col of viz.columns) {
    const nums = viz.rows
      .map((r) => r.values[col.key])
      .filter((v): v is number => typeof v === 'number');
    if (nums.length > 0) {
      bestByCol.set(
        col.key,
        col.higherIsBetter === false ? Math.min(...nums) : Math.max(...nums)
      );
    }
  }

  return (
    <div className="mh-proto-plate">
      <div className="mh-proto-head">
        <span className="mh-proto-kicker">METRIC MATRIX · INTERACTIVE SORT</span>
        <h3 className="mh-proto-title mh-serif">{viz.title[lang]}</h3>
        {viz.subtitle && <p className="mh-proto-sub">{viz.subtitle[lang]}</p>}
      </div>

      <div className="mh-proto-table-wrap">
        <table className="mh-proto-table">
          <thead>
            <tr>
              <th>{lang === 'id' ? 'Entri' : 'Entry'}</th>
              {viz.columns.map((col) => (
                <th key={col.key}>
                  <button
                    type="button"
                    className={`mh-proto-sort-btn ${sortKey === col.key ? 'active' : ''}`}
                    onClick={() => setSortKey(col.key)}
                  >
                    {col.label[lang]} {col.unit ? `(${col.unit})` : ''}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sortedRows.map((row) => (
              <tr key={row.label}>
                <td>
                  <strong>{row.label}</strong>
                  {row.tag && <span className="mh-proto-row-tag">{row.tag}</span>}
                </td>
                {viz.columns.map((col) => {
                  const val = row.values[col.key];
                  const isBest =
                    typeof val === 'number' && bestByCol.get(col.key) === val;
                  return (
                    <td
                      key={col.key}
                      className={`mh-tabular ${isBest ? 'is-best' : ''}`}
                    >
                      {typeof val === 'number' ? val.toLocaleString('en-US') : val ?? '—'}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function LineCurvePlate({
  viz,
  lang,
}: {
  viz: ProtocolLineCurveViz;
  lang: Lang;
}) {
  const allY = viz.series.flatMap((s) => s.points.map((p) => p.y));
  if (viz.ceiling) allY.push(viz.ceiling.value);
  const minY = Math.min(0, ...allY);
  const maxY = Math.max(...allY, 1) * 1.1;

  const xLabels = viz.series[0]?.points.map((p) => String(p.x)) ?? [];
  const W = 580;
  const H = 220;
  const padL = 62;
  const padR = 24;
  const padT = 24;
  const padB = 42;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const toY = (y: number) => padT + plotH - ((y - minY) / Math.max(1e-5, maxY - minY)) * plotH;
  const toX = (idx: number, count: number) =>
    padL + (count <= 1 ? plotW / 2 : (idx / (count - 1)) * plotW);

  return (
    <div className="mh-proto-plate">
      <div className="mh-proto-head">
        <span className="mh-proto-kicker">
          LINE CURVE · {viz.xLabel} vs {viz.yLabel}
        </span>
        <h3 className="mh-proto-title mh-serif">{viz.title[lang]}</h3>
        {viz.subtitle && <p className="mh-proto-sub">{viz.subtitle[lang]}</p>}
      </div>

      <svg width="100%" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={viz.title[lang]}>
        <rect width={W} height={H} fill="#FFFFFF" rx="3" />
        {[0, 0.5, 1].map((frac) => {
          const yVal = minY + (maxY - minY) * frac;
          const py = toY(yVal);
          return (
            <g key={frac}>
              <line x1={padL} y1={py} x2={W - padR} y2={py} stroke="#E5E2D9" strokeWidth="1" />
              <text
                x={padL - 8}
                y={py + 4}
                fontFamily="JetBrains Mono, monospace"
                fontSize="10"
                fill="#475569"
                textAnchor="end"
              >
                {Math.round(yVal)}
                {viz.yUnit ? ` ${viz.yUnit}` : ''}
              </text>
            </g>
          );
        })}

        <line x1={padL} y1={padT} x2={padL} y2={H - padB} stroke="#0A180F" strokeWidth="1.3" />
        <line x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} stroke="#0A180F" strokeWidth="1.3" />

        {viz.ceiling && (
          <g>
            <line
              x1={padL}
              y1={toY(viz.ceiling.value)}
              x2={W - padR}
              y2={toY(viz.ceiling.value)}
              stroke="#A65032"
              strokeWidth="1.6"
              strokeDasharray="5 4"
            />
            <text
              x={W - padR}
              y={toY(viz.ceiling.value) - 6}
              fontFamily="JetBrains Mono, monospace"
              fontSize="10"
              fontWeight="700"
              fill="#A65032"
              textAnchor="end"
            >
              {viz.ceiling.label}
            </text>
          </g>
        )}

        {viz.series.map((s) => {
          const color = TONE_HEX[s.tone ?? 'emerald'];
          const d = s.points
            .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${toX(idx, s.points.length)} ${toY(p.y)}`)
            .join(' ');
          return (
            <g key={s.label}>
              <path d={d} fill="none" stroke={color} strokeWidth="2.6" />
              {s.points.map((p, idx) => (
                <circle
                  key={`${s.label}-${idx}`}
                  cx={toX(idx, s.points.length)}
                  cy={toY(p.y)}
                  r="4"
                  fill={color}
                />
              ))}
            </g>
          );
        })}

        {xLabels.map((lbl, idx) => (
          <text
            key={`${lbl}-${idx}`}
            x={toX(idx, xLabels.length)}
            y={H - padB + 18}
            fontFamily="JetBrains Mono, monospace"
            fontSize="10"
            fill="#475569"
            textAnchor="middle"
          >
            {lbl}
          </text>
        ))}
      </svg>

      <div className="mh-proto-legend">
        {viz.series.map((s) => (
          <span key={s.label} className="mh-proto-legend-item">
            <i style={{ backgroundColor: TONE_HEX[s.tone ?? 'emerald'] }} />
            {s.label}
          </span>
        ))}
      </div>
    </div>
  );
}

function ArchitectureLayersPlate({
  viz,
  lang,
}: {
  viz: ProtocolArchitectureLayersViz;
  lang: Lang;
}) {
  return (
    <div className="mh-proto-plate">
      <div className="mh-proto-head">
        <span className="mh-proto-kicker">SYSTEM ARCHITECTURE · {viz.layers.length} LAYERS</span>
        <h3 className="mh-proto-title mh-serif">{viz.title[lang]}</h3>
        {viz.subtitle && <p className="mh-proto-sub">{viz.subtitle[lang]}</p>}
      </div>

      <div className="mh-proto-layers">
        {viz.layers.map((layer) => {
          const tone = layer.tone ?? 'emerald';
          return (
            <div key={layer.tag} className={`mh-proto-layer-card tone-${tone}`}>
              <span className="mh-proto-layer-tag">{layer.tag}</span>
              <strong>{layer.title[lang]}</strong>
              <p>{layer.desc[lang]}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function CalloutCardsPlate({
  viz,
  lang,
}: {
  viz: ProtocolCalloutCardsViz;
  lang: Lang;
}) {
  const [mode, setMode] = useState<'eli5' | 'forensic'>('eli5');

  return (
    <div className="mh-proto-plate">
      <div className="mh-proto-head mh-proto-head-row">
        <div>
          <span className="mh-proto-kicker">TECHNICAL NOTES · DUAL DEPTH</span>
          <h3 className="mh-proto-title mh-serif">{viz.title[lang]}</h3>
        </div>
        <div className="mh-proto-depth-toggle">
          <button
            type="button"
            className={mode === 'eli5' ? 'active' : ''}
            onClick={() => setMode('eli5')}
          >
            ELI5
          </button>
          <button
            type="button"
            className={mode === 'forensic' ? 'active' : ''}
            onClick={() => setMode('forensic')}
          >
            {lang === 'id' ? 'Forensik' : 'Forensic'}
          </button>
        </div>
      </div>

      <div className="mh-proto-callouts">
        {viz.cards.map((c) => (
          <div key={c.heading.en} className="mh-proto-callout-card">
            <h4>{c.heading[lang]}</h4>
            <p>{mode === 'eli5' ? c.eli5[lang] : c.forensic[lang]}</p>
            {c.codeSnippet && (
              <pre className="mh-proto-code">
                <code>{c.codeSnippet.code}</code>
              </pre>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Generic zero-hallucination visualization renderer driven 100% by `atelier.json`.
 * Any repo declaring `visualizations[]` gets crisp interactive charts automatically!
 */
export default function ProtocolVisualizer({
  visualizations,
  lang,
}: {
  visualizations: ProtocolVisualization[];
  lang: Lang;
}) {
  if (!visualizations || visualizations.length === 0) return null;

  return (
    <div className="mh-proto-stack">
      {visualizations.map((viz, idx) => {
        const key = viz.id ?? `${viz.type}-${idx}`;
        if (viz.type === 'bar-comparison') {
          return <BarComparisonPlate key={key} viz={viz} lang={lang} />;
        }
        if (viz.type === 'metric-matrix') {
          return <MetricMatrixPlate key={key} viz={viz} lang={lang} />;
        }
        if (viz.type === 'line-curve') {
          return <LineCurvePlate key={key} viz={viz} lang={lang} />;
        }
        if (viz.type === 'architecture-layers') {
          return <ArchitectureLayersPlate key={key} viz={viz} lang={lang} />;
        }
        if (viz.type === 'callout-cards') {
          return <CalloutCardsPlate key={key} viz={viz} lang={lang} />;
        }
        return null;
      })}
    </div>
  );
}
