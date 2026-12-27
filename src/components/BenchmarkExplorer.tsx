import { useState, useCallback, useMemo } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { Flip } from 'gsap/Flip';
import {
  BenchmarkModelRow,
  Lang,
} from '../types/content';

gsap.registerPlugin(Flip);

const t = (lang: Lang, key: string) => {
  const dict: Record<string, { en: string; id: string }> = {
    default: { en: 'Default (-c 4096)', id: 'Default (-c 4096)' },
    optimal: { en: 'Optimal (-c 2048 -ctk q8_0 -ctv q8_0 -fa on --cache-ram 0)', id: 'Optimal (-c 2048 -ctk q8_0 -ctv q8_0 -fa on --cache-ram 0)' },
    ram: { en: 'Hardware RAM Ceiling', id: 'Batas RAM Hardware' },
    thinkpad: { en: '5.6 GiB (ThinkPad E430)', id: '5.6 GiB (ThinkPad E430)' },
    ram8: { en: '8 GiB', id: '8 GiB' },
    ram16: { en: '16 GiB', id: '16 GiB' },
    sort: { en: 'Sort', id: 'Urutkan' },
    speed: { en: 'Gen Speed (t/s)', id: 'Kecepatan Hasilkan (t/s)' },
    peakRam: { en: 'Peak RAM (MB)', id: 'RAM Puncak (MB)' },
    textScore: { en: 'Text Score (/190)', id: 'Skor Teks (/190)' },
    fits: { en: 'FITS IN RAM', id: 'MUAT DALAM RAM' },
    swap: { en: 'SWAP RISK', id: 'RISIKO SWAP' },
    copy: { en: 'Copy command', id: 'Salin perintah' },
    copied: { en: 'Copied!', id: 'Tersalin!' },
    cmdTitle: { en: 'Reproducible llama-server command', id: 'Perintah llama-server yang dapat direproduksi' },
  };
  return dict[key]?.[lang] || key;
};

import { icons } from './Icons';

type Props = {
  models: BenchmarkModelRow[];
  lang: Lang;
};

const CONFIG_DEFAULT = 'default';
const CONFIG_OPTIMAL = 'optimal';

const RAM_OPTIONS = [
  { id: '5.6', labelKey: 'thinkpad', value: 5.6 },
  { id: '8', labelKey: 'ram8', value: 8 },
  { id: '16', labelKey: 'ram16', value: 16 },
] as const;

const SORT_OPTIONS = [
  { id: 'speed', labelKey: 'speed' },
  { id: 'peakRam', labelKey: 'peakRam' },
  { id: 'textScore', labelKey: 'textScore' },
] as const;

const MODEL_CMDS: Record<string, { default: string; optimal: string }> = {
  'Gemma 4 E2B': {
    default: 'taskset -c 0,1 ./llama-server -m Gemma-4-E2B-Q4_0.gguf -c 4096 -t 2 -ngl 0',
    optimal: 'taskset -c 0,1 ./llama-server -m Gemma-4-E2B-Q4_0.gguf -c 1024 -ctk q8_0 -ctv q8_0 -fa on -t 2 -ngl 0',
  },
  'Qwen3.5-2B': {
    default: 'taskset -c 0,1 ./llama-server -m Qwen3.5-2B-Q4_K_M.gguf -c 4096 -t 2 -ngl 0',
    optimal: 'taskset -c 0,1 ./llama-server -m Qwen3.5-2B-Q4_K_M.gguf -c 2048 -ctk q8_0 -ctv q8_0 -fa on --cache-ram 0 -t 2 -ngl 0',
  },
  'Qwen3-1.7B': {
    default: 'taskset -c 0,1 ./llama-server -m Qwen3-1.7B-Q4_K_M.gguf -c 4096 -t 2 -ngl 0',
    optimal: 'taskset -c 0,1 ./llama-server -m Qwen3-1.7B-Q4_K_M.gguf -c 2048 -ctk q8_0 -ctv q8_0 -fa on --cache-ram 0 -t 2 -ngl 0',
  },
  'LFM3-1.7B': {
    default: 'taskset -c 0,1 ./llama-server -m LFM3-1.7B-QAD-Q4_0.gguf -c 4096 -t 2 -ngl 0',
    optimal: 'taskset -c 0,1 ./llama-server -m LFM3-1.7B-QAD-Q4_0.gguf -c 2048 -ctk q8_0 -ctv q8_0 -fa on --cache-ram 0 -t 2 -ngl 0',
  },
};

function getModelCmd(name: string, mode: 'default' | 'optimal'): string {
  const key = Object.keys(MODEL_CMDS).find((k) => name.toLowerCase().includes(k.toLowerCase()));
  if (!key) return `taskset -c 0,1 ./llama-server -m ${name}.gguf -c 2048 -ctk q8_0 -ctv q8_0 -fa on --cache-ram 0 -t 2 -ngl 0`;
  return MODEL_CMDS[key][mode];
}

export default function BenchmarkExplorer({ models, lang }: Props) {
  const [configMode, setConfigMode] = useState<typeof CONFIG_DEFAULT | typeof CONFIG_OPTIMAL>(CONFIG_DEFAULT);
  const [ramCeiling, setRamCeiling] = useState('5.6');
  const [sortBy, setSortBy] = useState<'speed' | 'peakRam' | 'textScore'>('speed');
  const [copyIcon, setCopyIcon] = useState<'copy' | 'check'>('copy');

  const sortedModels = useMemo(() => {
    const sorted = [...models].sort((a, b) => {
      if (sortBy === 'speed') {
        return b.genTokSecOptimal - a.genTokSecOptimal;
      }
      if (sortBy === 'peakRam') {
        return b.peakRamOptimalMb - a.peakRamOptimalMb;
      }
      if (sortBy === 'textScore') {
        return b.textScore190 - a.textScore190;
      }
      return 0;
    });
    return sorted;
  }, [models, sortBy]);

  const ramGiB = parseFloat(ramCeiling);
  const ramCeilingMb = ramGiB * 1024;

  useGSAP(
    () => {
      const ctx = gsap.context(() => {
        const state = Flip.getState(document.querySelectorAll<HTMLElement>('.mh-bench-bar'));
        // Trigger a flip on sort/config/ram changes so bars glide
        gsap.to({}, { duration: 0.01, onComplete: () => {
          Flip.from(state, {
            duration: 0.5,
            ease: 'power2.inOut',
            absolute: true,
          });
        }});
        // Animate bar widths on mount
        document.querySelectorAll<HTMLElement>('.mh-bench-bar').forEach((bar) => {
          const width = bar.dataset.width || '0';
          gsap.fromTo(
            bar,
            { width: '0%' },
            { width, duration: 0.6, ease: 'power2.out' },
          );
        });
      });
      return () => ctx.revert();
    },
    [configMode, ramCeiling, sortBy]
  );

  const handleConfigToggle = useCallback((next: typeof configMode) => {
    setConfigMode(next);
  }, []);

  const handleRamChange = useCallback((next: string) => {
    setRamCeiling(next);
  }, []);

  const handleSortChange = useCallback((next: typeof sortBy) => {
    setSortBy(next);
  }, []);

  const handleCopy = useCallback(() => {
    const selected = sortedModels[0];
    if (!selected) return;
    const cmd = MODEL_CMDS[selected.name]?.[configMode] || MODEL_CMDS[selected.name]?.default || '';
    if (!cmd) return;
    navigator.clipboard.writeText(cmd).then(() => {
      setCopyIcon('check');
      setTimeout(() => setCopyIcon('copy'), 1200);
    });
  }, [sortedModels, configMode]);

  const getPeakRam = (m: BenchmarkModelRow) =>
    configMode === CONFIG_OPTIMAL ? m.peakRamOptimalMb : m.peakRamDefaultMb;

  const getGenSpeed = (m: BenchmarkModelRow) =>
    configMode === CONFIG_OPTIMAL ? m.genTokSecOptimal : m.genTokSecDefault;

  const getMaxBarWidth = () => {
    const speeds = sortedModels.map((m) => getGenSpeed(m));
    const max = Math.max(...speeds, 1);
    return max;
  };

  const computeBarWidth = (m: BenchmarkModelRow) => {
    const max = getMaxBarWidth();
    const val = getGenSpeed(m);
    return Math.round((val / max) * 100);
  };

  const fitsInRam = (m: BenchmarkModelRow) => getPeakRam(m) <= ramCeilingMb;

  return (
    <section className="mh-bench-shell">
      <div className="mh-bench-header">
        <h1 className="mh-bench-title mh-serif">
          {lang === 'id' ? 'Penjelajah Benchmark Edge LLM' : 'Edge LLM Benchmark Explorer'}
        </h1>
        <p className="mh-bench-sub">
          {lang === 'id'
            ? 'ThinkPad E430 · Intel Core i5-2520M · 5.63 GiB RAM · llama.cpp b12606 · CPU-only'
            : 'ThinkPad E430 · Intel Core i5-2520M · 5.63 GiB RAM · llama.cpp b12606 · CPU-only'}
        </p>
      </div>

      <div className="mh-bench-controls">
        {/* Config mode */}
        <div className="mh-bench-control-group">
          <span className="mh-bench-control-label">{t(lang, 'default')}</span>
          <div className="mh-bench-toggle">
            <button
              type="button"
              className={`mh-bench-toggle-btn ${configMode === CONFIG_DEFAULT ? 'active' : ''}`}
              onClick={() => handleConfigToggle(CONFIG_DEFAULT)}
            >
              {t(lang, 'default')}
            </button>
            <button
              type="button"
              className={`mh-bench-toggle-btn ${configMode === CONFIG_OPTIMAL ? 'active' : ''}`}
              onClick={() => handleConfigToggle(CONFIG_OPTIMAL)}
            >
              {t(lang, 'optimal')}
            </button>
          </div>
        </div>

        {/* RAM ceiling */}
        <div className="mh-bench-control-group">
          <span className="mh-bench-control-label">{t(lang, 'ram')}</span>
          <select className="mh-bench-select" value={ramCeiling} onChange={(e) => handleRamChange(e.target.value)}>
            {RAM_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {t(lang, opt.labelKey)}
              </option>
            ))}
          </select>
        </div>

        {/* Sort */}
        <div className="mh-bench-control-group">
          <span className="mh-bench-control-label">{t(lang, 'sort')}</span>
          <div className="mh-bench-toggle">
            {SORT_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`mh-bench-toggle-btn ${sortBy === opt.id ? 'active' : ''}`}
                onClick={() => handleSortChange(opt.id)}
              >
                {t(lang, opt.labelKey)}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mh-bench-list">
        {sortedModels.map((m) => {
          const peakRam = getPeakRam(m);
          const genSpeed = getGenSpeed(m);
          const barWidth = computeBarWidth(m);
          const fits = fitsInRam(m);
          const cmd = MODEL_CMDS[m.name]?.[configMode] || MODEL_CMDS[m.name]?.default || '';
          return (
            <div key={m.id} className="mh-bench-row">
              <span className="mh-bench-name">{m.name} <span style={{ fontSize: '10px', color: 'var(--mh-ink-muted)', marginLeft: 6 }}>{m.quant}</span></span>
              <div className="mh-bench-bar-wrap">
                <div
                  className="mh-bench-bar"
                  style={{
                    width: `${barWidth}%`,
                    background: fits ? 'var(--mh-emerald)' : 'var(--mh-brass)',
                    transition: 'width 0.45s cubic-bezier(0.22, 1, 0.36, 1), background 0.25s ease',
                  }}
                  data-width={`${barWidth}%`}
                />
              </div>
              <span className="mh-bench-value">
                {sortBy === 'speed'
                  ? `${genSpeed.toFixed(2)} t/s`
                  : sortBy === 'peakRam'
                  ? `${Math.round(peakRam)} MB`
                  : `${m.textScore190.toFixed(1)}/190`}
              </span>
              <span className={`mh-bench-badge ${fits ? 'fits' : 'swap'}`}>
                {fits ? t(lang, 'fits') : t(lang, 'swap')}
              </span>
            </div>
          );
        })}
      </div>

      {/* Reproducible command + copy button */}
      <div className="mh-bench-copy" style={{ marginTop: 24, paddingTop: 20, borderTop: '1px solid var(--mh-ink-hairline)' }}>
        <p className="mh-bench-sub">{t(lang, 'cmdTitle')}</p>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginTop: 8 }}>
          <code className="mh-mono" style={{ fontSize: 11, color: 'var(--mh-ink)', flex: 1, whiteSpace: 'pre-wrap', wordBreak: 'break-all', background: 'var(--mh-paper-hi)', padding: 8, borderRadius: 2, border: '1px solid var(--mh-ink-hairline)' }}>
            {sortedModels[0] ? getModelCmd(sortedModels[0].name, configMode) : ''}
          </code>
          <button
            type="button"
            className="mh-copy-btn"
            onClick={handleCopy}
            aria-label={copyIcon === 'copy' ? t(lang, 'copy') : t(lang, 'copied')}
          >
            {copyIcon === 'copy' ? icons.copy : icons.check}
          </button>
        </div>
      </div>
    </section>
  );
}
