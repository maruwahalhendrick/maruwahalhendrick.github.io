import { useCallback, useMemo, useState } from 'react';
import type { BenchmarkModelRow, Lang } from '../types/content';
import { icons } from './Icons';
import { RollingNumber } from './RollingNumber';
import { RoughAnnotation } from './RoughAnnotation';

const DICT: Record<string, { en: string; id: string }> = {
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

const RAM_OPTIONS = [
  { id: '5.6', labelKey: 'thinkpad' },
  { id: '8', labelKey: 'ram8' },
  { id: '16', labelKey: 'ram16' },
] as const;

const SORT_OPTIONS = ['speed', 'peakRam', 'textScore'] as const;

const MODEL_GGUF: Record<string, { file: string; ctxOpt: number; extraOpt: string }> = {
  'gemma 4 e2b': { file: 'Gemma-4-E2B-Q4_0.gguf', ctxOpt: 1024, extraOpt: '' },
  'qwen3.5-2b': { file: 'Qwen3.5-2B-Q4_K_M.gguf', ctxOpt: 2048, extraOpt: ' --cache-ram 0' },
  'qwen3-1.7b': { file: 'Qwen3-1.7B-Q4_K_M.gguf', ctxOpt: 2048, extraOpt: ' --cache-ram 0' },
  'lfm3-1.7b': { file: 'LFM3-1.7B-QAD-Q4_0.gguf', ctxOpt: 2048, extraOpt: ' --cache-ram 0' },
};

function getModelCmd(name: string, mode: 'default' | 'optimal'): string {
  const key = Object.keys(MODEL_GGUF).find((k) => name.toLowerCase().includes(k));
  const spec = key ? MODEL_GGUF[key] : { file: `${name}.gguf`, ctxOpt: 2048, extraOpt: ' --cache-ram 0' };
  return mode === 'default'
    ? `taskset -c 0,1 ./llama-server -m ${spec.file} -c 4096 -t 2 -ngl 0`
    : `taskset -c 0,1 ./llama-server -m ${spec.file} -c ${spec.ctxOpt} -ctk q8_0 -ctv q8_0 -fa on${spec.extraOpt} -t 2 -ngl 0`;
}

export default function BenchmarkExplorer({ models, lang }: { models: BenchmarkModelRow[]; lang: Lang }) {
  const [configMode, setConfigMode] = useState<'default' | 'optimal'>('default');
  const [ramCeiling, setRamCeiling] = useState('5.6');
  const [sortBy, setSortBy] = useState<(typeof SORT_OPTIONS)[number]>('speed');
  const [copied, setCopied] = useState(false);

  const t = (k: string) => DICT[k]?.[lang] || k;
  const ramCeilingMb = parseFloat(ramCeiling) * 1024;
  const getPeakRam = (m: BenchmarkModelRow) => (configMode === 'optimal' ? m.peakRamOptimalMb : m.peakRamDefaultMb);
  const getGenSpeed = (m: BenchmarkModelRow) => (configMode === 'optimal' ? m.genTokSecOptimal : m.genTokSecDefault);

  const sorted = useMemo(
    () =>
      [...models].sort((a, b) =>
        sortBy === 'speed' ? b.genTokSecOptimal - a.genTokSecOptimal : sortBy === 'peakRam' ? b.peakRamOptimalMb - a.peakRamOptimalMb : b.textScore190 - a.textScore190
      ),
    [models, sortBy]
  );

  const maxMetric = useMemo(() => {
    if (sortBy === 'textScore') return 190;
    return Math.max(...sorted.map((m) => (sortBy === 'peakRam' ? getPeakRam(m) : getGenSpeed(m))), 1);
  }, [sorted, sortBy, configMode]);

  const handleCopy = useCallback(() => {
    const cmd = sorted[0] ? getModelCmd(sorted[0].name, configMode) : '';
    if (!cmd) return;
    navigator.clipboard.writeText(cmd).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    });
  }, [sorted, configMode]);

  return (
    <section className="mh-bench-shell">
      <div className="mh-bench-header">
        <h2 className="mh-bench-title mh-serif">
          <RoughAnnotation color="var(--mh-brass)">
            {lang === 'id' ? 'Penjelajah Benchmark Edge LLM' : 'Edge LLM Benchmark Explorer'}
          </RoughAnnotation>
        </h2>
        <p className="mh-bench-sub">ThinkPad E430 · Intel Core i5-2520M · 5.63 GiB RAM · llama.cpp b12606 · CPU-only</p>
      </div>

      <div className="mh-bench-controls">
        <div className="mh-bench-control-group">
          <span className="mh-bench-control-label">{lang === 'id' ? 'Mode Konfigurasi' : 'Configuration Mode'}</span>
          <div className="mh-bench-toggle">
            {(['default', 'optimal'] as const).map((m) => (
              <button key={m} type="button" className={`mh-bench-toggle-btn ${configMode === m ? 'active' : ''}`} onClick={() => setConfigMode(m)}>
                {t(m)}
              </button>
            ))}
          </div>
        </div>
        <div className="mh-bench-control-group">
          <span className="mh-bench-control-label">{t('ram')}</span>
          <select className="mh-bench-select" value={ramCeiling} onChange={(e) => setRamCeiling(e.target.value)}>
            {RAM_OPTIONS.map((o) => <option key={o.id} value={o.id}>{t(o.labelKey)}</option>)}
          </select>
        </div>
        <div className="mh-bench-control-group">
          <span className="mh-bench-control-label">{t('sort')}</span>
          <div className="mh-bench-toggle">
            {SORT_OPTIONS.map((id) => (
              <button key={id} type="button" className={`mh-bench-toggle-btn ${sortBy === id ? 'active' : ''}`} onClick={() => setSortBy(id)}>
                {t(id)}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mh-bench-list">
        {sorted.map((m) => {
          const peakRam = getPeakRam(m);
          const genSpeed = getGenSpeed(m);
          const val = sortBy === 'peakRam' ? peakRam : sortBy === 'textScore' ? m.textScore190 : genSpeed;
          const pct = Math.max(12, Math.round((val / maxMetric) * 100));
          const fits = peakRam <= ramCeilingMb;
          return (
            <div key={m.id} className="mh-bench-row">
              <span className="mh-bench-name">
                {m.name}
                <span style={{ fontSize: '10px', color: 'var(--mh-ink-muted)', marginLeft: 8 }}>{m.ggufMb.toLocaleString('en-US')} MB GGUF</span>
              </span>
              <div className="mh-bench-bar-wrap">
                <div className="mh-bench-bar" style={{ transform: `scaleX(${pct / 100})`, backgroundColor: fits ? 'var(--mh-emerald)' : 'var(--mh-brass-text)' }} />
              </div>
              <span className="mh-bench-value mh-tabular">
                {sortBy === 'speed' ? <RollingNumber value={genSpeed} decimals={2} suffix=" t/s" /> : sortBy === 'peakRam' ? <RollingNumber value={Math.round(peakRam)} decimals={0} suffix=" MB" /> : <RollingNumber value={m.textScore190} decimals={1} suffix="/190" />}
              </span>
              <span className={`mh-bench-badge ${fits ? 'fits' : 'swap'}`}>{fits ? t('fits') : t('swap')}</span>
            </div>
          );
        })}
      </div>

      <div className="mh-bench-copy" style={{ marginTop: 24, paddingTop: 20, borderTop: '1px solid var(--mh-ink-hairline)' }}>
        <p className="mh-bench-sub">{t('cmdTitle')}</p>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginTop: 8 }}>
          <code className="mh-mono" style={{ fontSize: 11, color: 'var(--mh-ink)', flex: 1, whiteSpace: 'pre-wrap', wordBreak: 'break-all', background: 'var(--mh-paper-hi)', padding: 8, borderRadius: 2, border: '1px solid var(--mh-ink-hairline)' }}>
            {sorted[0] ? getModelCmd(sorted[0].name, configMode) : ''}
          </code>
          <button type="button" className="mh-copy-btn" onClick={handleCopy} aria-label={copied ? t('copied') : t('copy')}>
            {copied ? icons.check : icons.copy}
          </button>
        </div>
      </div>
    </section>
  );
}
