import { useState } from 'react';
import type { Lang } from '../types/content';

type TabKey = 'specs' | 'coding' | 'reasoning' | 'multimodal';

interface CompareRow {
  metric: { en: string; id: string };
  ultra: string;
  superVl: string;
  flash: string;
  pro: string;
  winner?: 'ultra' | 'superVl' | 'flash' | 'pro' | 'nemotron' | 'gemini';
  winnerLabel?: { en: string; id: string };
}

const TABLES: Record<TabKey, CompareRow[]> = {
  specs: [
    {
      metric: { en: 'Vendor & Release', id: 'Vendor & Rilis' },
      ultra: 'NVIDIA (Jun 2026)',
      superVl: 'NVIDIA (Oct 2026)',
      flash: 'Google (Sep 2026)',
      pro: 'Google (Feb 2026)',
    },
    {
      metric: { en: 'Parameters (Total / Active)', id: 'Parameter (Total / Aktif)' },
      ultra: '550B / 55B MoE',
      superVl: '120B / 12B MoE',
      flash: '~1.2T / ~20B (est.)',
      pro: '~1.2T / ~20B (est.)',
    },
    {
      metric: { en: 'Weights License', id: 'Lisensi Weights' },
      ultra: 'Open (OpenMDW 1.1)',
      superVl: 'Open (OpenMDW 1.1)',
      flash: 'Closed',
      pro: 'Closed',
      winner: 'nemotron',
      winnerLabel: { en: 'Nemotron (Open)', id: 'Nemotron (Open)' },
    },
    {
      metric: { en: 'Multimodal Support', id: 'Dukungan Multimodal' },
      ultra: 'Text only',
      superVl: 'Text, Image, Video, Doc',
      flash: 'Text, Image, Video, Audio, PDF',
      pro: 'Text, Image, Audio, Video, PDF',
      winner: 'gemini',
      winnerLabel: { en: 'Gemini (Full)', id: 'Gemini (Penuh)' },
    },
    {
      metric: { en: 'Input / Output per 1M', id: 'Harga In / Out per 1M' },
      ultra: '$0.55 / $2.30',
      superVl: '$0.15 / $0.50',
      flash: '$0.75 / $3.75',
      pro: '$2.00 / $12.00',
      winner: 'superVl',
      winnerLabel: { en: 'Nemotron 3.5 (5× cheaper)', id: 'Nemotron 3.5 (5× murah)' },
    },
    {
      metric: { en: 'Inference Speed', id: 'Kecepatan Inferensi' },
      ultra: '164 tok/s',
      superVl: '375.5 tok/s',
      flash: '84 tok/s',
      pro: '~90 tok/s',
      winner: 'superVl',
      winnerLabel: { en: 'Nemotron 3.5 (4.5×)', id: 'Nemotron 3.5 (4,5×)' },
    },
  ],
  coding: [
    {
      metric: { en: 'SWE-bench Verified', id: 'SWE-bench Verified' },
      ultra: '70.7%',
      superVl: '71.10%',
      flash: '80.0% (Vals AI)',
      pro: '80.6%',
      winner: 'pro',
      winnerLabel: { en: 'Gemini 3.1 Pro', id: 'Gemini 3.1 Pro' },
    },
    {
      metric: { en: 'SWE-bench Pro', id: 'SWE-bench Pro' },
      ultra: '49.66%',
      superVl: '51.78%',
      flash: '—',
      pro: '54.2%',
      winner: 'pro',
      winnerLabel: { en: 'Gemini 3.1 Pro', id: 'Gemini 3.1 Pro' },
    },
    {
      metric: { en: 'Terminal-Bench 2.1', id: 'Terminal-Bench 2.1' },
      ultra: '56.4% / 50.94%',
      superVl: '60.67%',
      flash: '89.4%',
      pro: '68.5% (TB 2.0)',
      winner: 'flash',
      winnerLabel: { en: 'Gemini 3.8 Flash', id: 'Gemini 3.8 Flash' },
    },
    {
      metric: { en: 'DeepSWE v1.1', id: 'DeepSWE v1.1' },
      ultra: '—',
      superVl: '—',
      flash: '73.7%',
      pro: '—',
      winner: 'flash',
      winnerLabel: { en: 'Gemini 3.8 Flash', id: 'Gemini 3.8 Flash' },
    },
    {
      metric: { en: 'LiveCodeBench', id: 'LiveCodeBench' },
      ultra: '89.0% (v6)',
      superVl: '88.22% (v6)',
      flash: '89.5%',
      pro: '2887 Elo',
      winner: 'flash',
      winnerLabel: { en: 'Gemini 3.8 Flash', id: 'Gemini 3.8 Flash' },
    },
    {
      metric: { en: 'LiveBench Coding / 100', id: 'LiveBench Coding / 100' },
      ultra: '—',
      superVl: '33.7',
      flash: '73.3',
      pro: '—',
      winner: 'flash',
      winnerLabel: { en: 'Gemini 3.8 Flash', id: 'Gemini 3.8 Flash' },
    },
    {
      metric: { en: 'LiveBench Agents / 100', id: 'LiveBench Agents / 100' },
      ultra: '—',
      superVl: '12.0',
      flash: '16.5',
      pro: '—',
      winner: 'flash',
      winnerLabel: { en: 'Gemini 3.8 Flash', id: 'Gemini 3.8 Flash' },
    },
  ],
  reasoning: [
    {
      metric: { en: 'GPQA Diamond', id: 'GPQA Diamond' },
      ultra: '86.11% (Vals AI)',
      superVl: '89.52%',
      flash: '95.3%',
      pro: '94.3%',
      winner: 'flash',
      winnerLabel: { en: 'Gemini 3.8 Flash', id: 'Gemini 3.8 Flash' },
    },
    {
      metric: { en: "HLE (Humanity's Last Exam)", id: "HLE (Humanity's Last Exam)" },
      ultra: '—',
      superVl: '31.79%',
      flash: '54.9%',
      pro: '44.4%',
      winner: 'flash',
      winnerLabel: { en: 'Gemini 3.8 Flash', id: 'Gemini 3.8 Flash' },
    },
    {
      metric: { en: 'ARC-AGI-2', id: 'ARC-AGI-2' },
      ultra: '—',
      superVl: '—',
      flash: '—',
      pro: '77.1%',
      winner: 'pro',
      winnerLabel: { en: 'Gemini 3.1 Pro', id: 'Gemini 3.1 Pro' },
    },
    {
      metric: { en: 'MMLU-ProX', id: 'MMLU-ProX' },
      ultra: '83.0%',
      superVl: '76.91%',
      flash: '—',
      pro: '—',
      winner: 'ultra',
      winnerLabel: { en: 'Nemotron 3 Ultra', id: 'Nemotron 3 Ultra' },
    },
    {
      metric: { en: 'LiveBench Reasoning / 100', id: 'LiveBench Reasoning / 100' },
      ultra: '—',
      superVl: '74.6',
      flash: '89.3',
      pro: '—',
      winner: 'flash',
      winnerLabel: { en: 'Gemini 3.8 Flash', id: 'Gemini 3.8 Flash' },
    },
    {
      metric: { en: 'AA Intelligence Index', id: 'Indeks Kecerdasan (AA)' },
      ultra: '12 / 23',
      superVl: '14–26.5',
      flash: '31',
      pro: '29.7–30',
      winner: 'flash',
      winnerLabel: { en: 'Gemini 3.8 Flash', id: 'Gemini 3.8 Flash' },
    },
  ],
  multimodal: [
    {
      metric: { en: 'CharXiv Reasoning', id: 'CharXiv Reasoning' },
      ultra: '—',
      superVl: '80.8%',
      flash: '86.2%',
      pro: '—',
      winner: 'flash',
      winnerLabel: { en: 'Gemini 3.8 Flash', id: 'Gemini 3.8 Flash' },
    },
    {
      metric: { en: 'OSWorld-Verified', id: 'OSWorld-Verified' },
      ultra: '—',
      superVl: '51.14%',
      flash: '59.0%',
      pro: '—',
      winner: 'flash',
      winnerLabel: { en: 'Gemini 3.8 Flash', id: 'Gemini 3.8 Flash' },
    },
    {
      metric: { en: 'LMArena Vision', id: 'LMArena Vision' },
      ultra: '—',
      superVl: '1209',
      flash: '—',
      pro: '1280',
      winner: 'pro',
      winnerLabel: { en: 'Gemini 3.1 Pro', id: 'Gemini 3.1 Pro' },
    },
    {
      metric: { en: 'Video-MME v2', id: 'Video-MME v2' },
      ultra: '—',
      superVl: '32.85%',
      flash: '—',
      pro: '—',
      winner: 'superVl',
      winnerLabel: { en: 'Nemotron 3.5 (reported)', id: 'Nemotron 3.5 (dilaporkan)' },
    },
    {
      metric: { en: 'V* (Visual)', id: 'V* (Visual)' },
      ultra: '—',
      superVl: '85.60%',
      flash: '—',
      pro: '—',
      winner: 'superVl',
      winnerLabel: { en: 'Nemotron 3.5 (reported)', id: 'Nemotron 3.5 (dilaporkan)' },
    },
  ],
};

const TAB_LABELS: Record<TabKey, { en: string; id: string }> = {
  specs: { en: 'Specs & Pricing', id: 'Spek & Harga' },
  coding: { en: 'Coding & Agentic', id: 'Coding & Agentic' },
  reasoning: { en: 'Reasoning', id: 'Penalaran' },
  multimodal: { en: 'Multimodal', id: 'Multimodal' },
};

export default function NemotronCompareExplorer({ lang }: { lang: Lang }) {
  const [tab, setTab] = useState<TabKey>('coding');
  const rows = TABLES[tab];

  return (
    <section className="mh-compare-explorer" aria-label="Nemotron vs Gemini interactive benchmark table">
      <div className="mh-compare-head">
        <div>
          <span className="mh-compare-kicker">
            {lang === 'id' ? 'MATRIKS PERBANDINGAN LENGKAP · 20 DES 2026' : 'FULL 4-MODEL COMPARISON MATRIX · DEC 20, 2026'}
          </span>
          <h3 className="mh-compare-title mh-serif">
            {lang === 'id' ? 'Eksplorasi Data Benchmark' : 'Interactive Benchmark Matrix'}
          </h3>
        </div>
        <div className="mh-compare-tabs" role="tablist">
          {(Object.keys(TAB_LABELS) as TabKey[]).map((key) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              className={`mh-compare-tab ${tab === key ? 'active' : ''}`}
              onClick={() => setTab(key)}
            >
              {TAB_LABELS[key][lang]}
            </button>
          ))}
        </div>
      </div>

      <div className="mh-compare-table-wrap">
        <table className="mh-compare-table mh-tabular">
          <thead>
            <tr>
              <th>{lang === 'id' ? 'Metrik' : 'Benchmark'}</th>
              <th>Nemotron 3 Ultra</th>
              <th>Nemotron 3.5 Super VL</th>
              <th>Gemini 3.8 Flash</th>
              <th>Gemini 3.1 Pro</th>
              <th>{lang === 'id' ? 'Unggul' : 'Leader'}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.metric.en}>
                <td className="mh-compare-metric">{r.metric[lang]}</td>
                <td className={r.winner === 'ultra' || r.winner === 'nemotron' ? 'is-win' : ''}>{r.ultra}</td>
                <td className={r.winner === 'superVl' || r.winner === 'nemotron' ? 'is-win' : ''}>{r.superVl}</td>
                <td className={r.winner === 'flash' || r.winner === 'gemini' ? 'is-win' : ''}>{r.flash}</td>
                <td className={r.winner === 'pro' || r.winner === 'gemini' ? 'is-win' : ''}>{r.pro}</td>
                <td className="mh-compare-leader">{r.winnerLabel ? r.winnerLabel[lang] : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mh-compare-note">
        <strong>{lang === 'id' ? 'Catatan Metodologi:' : 'Methodology Note:'}</strong>{' '}
        {lang === 'id'
          ? 'Sebagian benchmark memakai harness evaluasi yang berbeda (mis. Terminal-Bench 2.1 vs 2.0, Vals AI vs harness NVIDIA), sehingga perbandingan 1:1 perlu memperhatikan konteks harness. Klaim bahwa Nemotron 4 Super (awal 2027) akan menyamai Gemini 3.8 / 3.1 Pro masih menunggu validasi rilis resmi.'
          : 'Some published scores use different evaluation harnesses (e.g., Terminal-Bench 2.1 vs 2.0, Vals AI vs NVIDIA harness), so 1:1 deltas require harness awareness. Claims that Nemotron 4 Super (early 2027) will match Gemini 3.8 / 3.1 Pro remain unvalidated until release.'}
      </div>
    </section>
  );
}
