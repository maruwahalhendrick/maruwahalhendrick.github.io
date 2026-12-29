import { useState } from 'react';
import type { Lang } from '../types/content';

type TabKey = 'specs' | 'coding' | 'reasoning' | 'multimodal';
type RowTuple = [en: string, id: string, ultra: string, superVl: string, flash: string, pro: string, win?: string, winEn?: string, winId?: string];

const TABLES: Record<TabKey, RowTuple[]> = {
  specs: [
    ['Vendor & Release', 'Vendor & Rilis', 'NVIDIA (Jun 2026)', 'NVIDIA (Oct 2026)', 'Google (Sep 2026)', 'Google (Feb 2026)'],
    ['Parameters (Total / Active)', 'Parameter (Total / Aktif)', '550B / 55B MoE', '120B / 12B MoE', '~1.2T / ~20B (est.)', '~1.2T / ~20B (est.)'],
    ['Weights License', 'Lisensi Weights', 'Open (OpenMDW 1.1)', 'Open (OpenMDW 1.1)', 'Closed', 'Closed', 'nemotron', 'Nemotron (Open)', 'Nemotron (Open)'],
    ['Multimodal Support', 'Dukungan Multimodal', 'Text only', 'Text, Image, Video, Doc', 'Text, Image, Video, Audio, PDF', 'Text, Image, Audio, Video, PDF', 'gemini', 'Gemini (Full)', 'Gemini (Penuh)'],
    ['Input / Output per 1M', 'Harga In / Out per 1M', '$0.55 / $2.30', '$0.15 / $0.50', '$0.75 / $3.75', '$2.00 / $12.00', 'superVl', 'Nemotron 3.5 (5× cheaper)', 'Nemotron 3.5 (5× murah)'],
    ['Inference Speed', 'Kecepatan Inferensi', '164 tok/s', '375.5 tok/s', '84 tok/s', '~90 tok/s', 'superVl', 'Nemotron 3.5 (4.5×)', 'Nemotron 3.5 (4,5×)'],
  ],
  coding: [
    ['SWE-bench Verified', 'SWE-bench Verified', '70.7%', '71.10%', '80.0% (Vals AI)', '80.6%', 'pro', 'Gemini 3.1 Pro', 'Gemini 3.1 Pro'],
    ['SWE-bench Pro', 'SWE-bench Pro', '49.66%', '51.78%', '—', '54.2%', 'pro', 'Gemini 3.1 Pro', 'Gemini 3.1 Pro'],
    ['Terminal-Bench 2.1', 'Terminal-Bench 2.1', '56.4% / 50.94%', '60.67%', '89.4%', '68.5% (TB 2.0)', 'flash', 'Gemini 3.8 Flash', 'Gemini 3.8 Flash'],
    ['DeepSWE v1.1', 'DeepSWE v1.1', '—', '—', '73.7%', '—', 'flash', 'Gemini 3.8 Flash', 'Gemini 3.8 Flash'],
    ['LiveCodeBench', 'LiveCodeBench', '89.0% (v6)', '88.22% (v6)', '89.5%', '2887 Elo', 'flash', 'Gemini 3.8 Flash', 'Gemini 3.8 Flash'],
    ['LiveBench Coding / 100', 'LiveBench Coding / 100', '—', '33.7', '73.3', '—', 'flash', 'Gemini 3.8 Flash', 'Gemini 3.8 Flash'],
    ['LiveBench Agents / 100', 'LiveBench Agents / 100', '—', '12.0', '16.5', '—', 'flash', 'Gemini 3.8 Flash', 'Gemini 3.8 Flash'],
  ],
  reasoning: [
    ['GPQA Diamond', 'GPQA Diamond', '86.11% (Vals AI)', '89.52%', '95.3%', '94.3%', 'flash', 'Gemini 3.8 Flash', 'Gemini 3.8 Flash'],
    ["HLE (Humanity's Last Exam)", "HLE (Humanity's Last Exam)", '—', '31.79%', '54.9%', '44.4%', 'flash', 'Gemini 3.8 Flash', 'Gemini 3.8 Flash'],
    ['ARC-AGI-2', 'ARC-AGI-2', '—', '—', '—', '77.1%', 'pro', 'Gemini 3.1 Pro', 'Gemini 3.1 Pro'],
    ['MMLU-ProX', 'MMLU-ProX', '83.0%', '76.91%', '—', '—', 'ultra', 'Nemotron 3 Ultra', 'Nemotron 3 Ultra'],
    ['LiveBench Reasoning / 100', 'LiveBench Reasoning / 100', '—', '74.6', '89.3', '—', 'flash', 'Gemini 3.8 Flash', 'Gemini 3.8 Flash'],
    ['AA Intelligence Index', 'Indeks Kecerdasan (AA)', '12 / 23', '14–26.5', '31', '29.7–30', 'flash', 'Gemini 3.8 Flash', 'Gemini 3.8 Flash'],
  ],
  multimodal: [
    ['CharXiv Reasoning', 'CharXiv Reasoning', '—', '80.8%', '86.2%', '—', 'flash', 'Gemini 3.8 Flash', 'Gemini 3.8 Flash'],
    ['OSWorld-Verified', 'OSWorld-Verified', '—', '51.14%', '59.0%', '—', 'flash', 'Gemini 3.8 Flash', 'Gemini 3.8 Flash'],
    ['LMArena Vision', 'LMArena Vision', '—', '1209', '—', '1280', 'pro', 'Gemini 3.1 Pro', 'Gemini 3.1 Pro'],
    ['Video-MME v2', 'Video-MME v2', '—', '32.85%', '—', '—', 'superVl', 'Nemotron 3.5 (reported)', 'Nemotron 3.5 (dilaporkan)'],
    ['V* (Visual)', 'V* (Visual)', '—', '85.60%', '—', '—', 'superVl', 'Nemotron 3.5 (reported)', 'Nemotron 3.5 (dilaporkan)'],
  ],
};

const TABS: [TabKey, string, string][] = [
  ['specs', 'Specs & Pricing', 'Spek & Harga'],
  ['coding', 'Coding & Agentic', 'Coding & Agentic'],
  ['reasoning', 'Reasoning', 'Penalaran'],
  ['multimodal', 'Multimodal', 'Multimodal'],
];

export default function NemotronCompareExplorer({ lang }: { lang: Lang }) {
  const [tab, setTab] = useState<TabKey>('coding');
  return (
    <section className="mh-compare-explorer" aria-label="Nemotron vs Gemini interactive benchmark table">
      <div className="mh-compare-head">
        <div>
          <span className="mh-compare-kicker">{lang === 'id' ? 'MATRIKS PERBANDINGAN LENGKAP · 20 DES 2026' : 'FULL 4-MODEL COMPARISON MATRIX · DEC 20, 2026'}</span>
          <h3 className="mh-compare-title mh-serif">{lang === 'id' ? 'Eksplorasi Data Benchmark' : 'Interactive Benchmark Matrix'}</h3>
        </div>
        <div className="mh-compare-tabs" role="tablist">
          {TABS.map(([key, en, id]) => (
            <button key={key} type="button" role="tab" aria-selected={tab === key} className={`mh-compare-tab ${tab === key ? 'active' : ''}`} onClick={() => setTab(key)}>
              {lang === 'id' ? id : en}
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
            {TABLES[tab].map(([en, id, ultra, superVl, flash, pro, win, winEn, winId]) => (
              <tr key={en}>
                <td className="mh-compare-metric">{lang === 'id' ? id : en}</td>
                <td className={win === 'ultra' || win === 'nemotron' ? 'is-win' : ''}>{ultra}</td>
                <td className={win === 'superVl' || win === 'nemotron' ? 'is-win' : ''}>{superVl}</td>
                <td className={win === 'flash' || win === 'gemini' ? 'is-win' : ''}>{flash}</td>
                <td className={win === 'pro' || win === 'gemini' ? 'is-win' : ''}>{pro}</td>
                <td className="mh-compare-leader">{win ? (lang === 'id' ? winId : winEn) : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mh-compare-note">
        <strong>{lang === 'id' ? 'Catatan Metodologi:' : 'Methodology Note:'}</strong>{' '}
        {lang === 'id'
          ? 'Sebagian benchmark memakai harness evaluasi berbeda (mis. Terminal-Bench 2.1 vs 2.0, Vals AI vs NVIDIA), sehingga perbandingan 1:1 perlu memperhatikan konteks harness.'
          : 'Some published scores use different evaluation harnesses (e.g., Terminal-Bench 2.1 vs 2.0, Vals AI vs NVIDIA), so 1:1 deltas require harness awareness.'}
      </div>
    </section>
  );
}
