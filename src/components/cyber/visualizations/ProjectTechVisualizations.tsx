import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Activity, Cpu, Database, FileText, Globe, Layers, Mic, Radio, Search, Server, Zap } from 'lucide-react';
import type { ProjectRecord } from '../../../data/projects';

interface VisualizationProps {
  project: ProjectRecord;
  accentHex: string;
}

/**
 * Dispatcher rendering a tailored, verified interactive technical visualization
 * matched strictly to each project's real documented architecture.
 */
export function ProjectTechVisualization({ project, accentHex }: VisualizationProps) {
  switch (project.slug) {
    case 'interrupt-ai':
      return <VoiceAgentVisualization accentHex={accentHex} />;
    case 'insureq':
      return <RagArchitectureVisualization accentHex={accentHex} />;
    case 'jobtrack':
      return <FullStackMernVisualization accentHex={accentHex} />;
    case 'leaf-disease-detection':
      return <VisionNeuralVisualization accentHex={accentHex} />;
    case 'seed-size-predictor':
      return <RandomForestVisualization accentHex={accentHex} />;
    default:
      return null;
  }
}

/* -------------------------------------------------------------------------- */
/* 1. INTERRUPT-AI: Simulated Waveform + Barge-In Generation-ID Demo          */
/* -------------------------------------------------------------------------- */

function VoiceAgentVisualization({ accentHex }: { accentHex: string }) {
  const reducedMotion = Boolean(useReducedMotion());
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [generation, setGeneration] = useState(1);
  const [state, setState] = useState<'speaking' | 'interrupted' | 'recovering'>('speaking');
  const [cancelledCount, setCancelledCount] = useState(0);
  const stateRef = useRef(state);
  stateRef.current = state;
  const bargeTimersRef = useRef<number[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let phase = 0;

    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Subtle dark calibration grid
      ctx.strokeStyle = 'rgba(255,255,255,0.05)';
      ctx.lineWidth = 1;
      for (let x = 0; x < w; x += 48) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      ctx.stroke();

      const cur = stateRef.current;

      // Track A: Assistant Rime TTS Output Waveform (cyan/accent)
      ctx.strokeStyle = cur === 'interrupted' ? 'rgba(255,0,51,0.35)' : accentHex;
      ctx.lineWidth = 2;
      ctx.beginPath();
      const ttsAmp = cur === 'interrupted' ? 4 : cur === 'recovering' ? 22 : 34;
      for (let x = 0; x < w; x++) {
        const env = Math.sin((x / w) * Math.PI);
        const y =
          h * 0.5 +
          Math.sin(x * 0.042 - phase * 1.4) * ttsAmp * env +
          Math.sin(x * 0.11 + phase * 2.1) * (ttsAmp * 0.35) * env;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Track B: User Barge-In STT Signal Waveform
      ctx.strokeStyle = cur === 'interrupted' ? '#FF2952' : 'rgba(148,163,184,0.4)';
      ctx.lineWidth = cur === 'interrupted' ? 2.4 : 1.3;
      ctx.beginPath();
      const userAmp = cur === 'interrupted' ? 38 : cur === 'recovering' ? 14 : 6;
      for (let x = 0; x < w; x++) {
        const env = Math.sin((x / w) * Math.PI);
        const y =
          h * 0.5 +
          Math.sin(x * 0.075 + phase * 2.6) * userAmp * env +
          Math.cos(x * 0.15 - phase * 1.8) * (userAmp * 0.25) * env;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      if (!reducedMotion) {
        phase += 0.065;
        rafId = requestAnimationFrame(draw);
      }
    };

    draw();
    return () => cancelAnimationFrame(rafId);
  }, [accentHex, reducedMotion]);

  useEffect(() => {
    return () => {
      bargeTimersRef.current.forEach((id) => window.clearTimeout(id));
      bargeTimersRef.current = [];
    };
  }, []);

  const simulateBargeIn = () => {
    bargeTimersRef.current.forEach((id) => window.clearTimeout(id));
    bargeTimersRef.current = [];
    setState('interrupted');
    setGeneration((g) => g + 1);
    setCancelledCount((c) => c + 1);
    const t1 = window.setTimeout(() => setState('recovering'), 650);
    const t2 = window.setTimeout(() => setState('speaking'), 1450);
    bargeTimersRef.current = [t1, t2];
  };

  return (
    <div className="border border-white/12 bg-[#06050D]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#0C0A18] px-4 py-3">
        <div className="flex items-center gap-2.5">
          <Mic className="h-3.5 w-3.5" style={{ color: accentHex }} />
          <span className="font-mono-tabular text-[11px] font-bold tracking-[0.12em] text-white uppercase">
            Signal Turn-Taking & Barge-In Demo
          </span>
        </div>
        <button
          type="button"
          onClick={simulateBargeIn}
          className="inline-flex min-h-[32px] items-center gap-1.5 border px-3 py-1 font-mono-tabular text-[11px] font-bold tracking-[0.08em] uppercase transition-colors hover:text-[#07060D]"
          style={{
            borderColor: accentHex,
            color: state === 'interrupted' ? '#07060D' : accentHex,
            backgroundColor: state === 'interrupted' ? accentHex : 'transparent',
          }}
        >
          <Zap className="h-3 w-3" />
          Simulate Barge-In
        </button>
      </div>

      <div className="p-4 sm:p-5">
        {/* Smooth animated simulated waveform canvas */}
        <div className="relative overflow-hidden border border-white/10 bg-[#040309]">
          <canvas
            ref={canvasRef}
            width={760}
            height={130}
            className="block h-[112px] w-full sm:h-[130px]"
            aria-label="Simulated dual-track voice interruption waveform"
          />
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#090714] px-3 py-2 font-mono-tabular text-[10px] text-[#94A3B8]">
            <span>Decorative simulated waveform (live mic not connected)</span>
            <span style={{ color: state === 'interrupted' ? '#FF2952' : accentHex }}>
              {state === 'interrupted'
                ? 'asyncio.CancelledError → stale task aborted'
                : state === 'recovering'
                  ? `Spawning fresh response (gen #${generation})`
                  : `Rime TTS streaming (gen #${generation})`}
            </span>
          </div>
        </div>

        {/* Generation-ID State Strip */}
        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <div className="border border-white/10 bg-[#0D0B1A] p-3">
            <p className="font-mono-tabular text-[10px] tracking-[0.1em] text-[#94A3B8] uppercase">
              Active Generation ID
            </p>
            <p className="font-cyber mt-1 text-base font-bold text-white">gen #{generation}</p>
          </div>
          <div className="border border-white/10 bg-[#0D0B1A] p-3">
            <p className="font-mono-tabular text-[10px] tracking-[0.1em] text-[#94A3B8] uppercase">
              Stale Tasks Discarded
            </p>
            <p className="font-cyber mt-1 text-base font-bold text-[#FF2952]">{cancelledCount}</p>
          </div>
          <div className="border border-white/10 bg-[#0D0B1A] p-3">
            <p className="font-mono-tabular text-[10px] tracking-[0.1em] text-[#94A3B8] uppercase">
              Pipeline State
            </p>
            <p className="font-display mt-1 text-sm font-bold text-[#22D3EE] uppercase">
              {state}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. INSUREQ: Animated RAG Pipeline (Offline Indexing + Online Query)        */
/* -------------------------------------------------------------------------- */

const RAG_STAGES = [
  { id: 'ingest', label: 'Policy Docs', sub: 'Ingestion & Chunking', icon: FileText, path: 'offline' },
  { id: 'embed', label: 'BGE Embeddings', sub: 'bge-base-en-v1.5', icon: Cpu, path: 'both' },
  { id: 'chroma', label: 'ChromaDB', sub: 'Vector + Metadata Store', icon: Database, path: 'both' },
  { id: 'query', label: 'User Query', sub: 'Policy Question', icon: Search, path: 'online' },
  { id: 'llama', label: 'Llama 3', sub: 'Grounded QA Answer', icon: Layers, path: 'online' },
] as const;

function RagArchitectureVisualization({ accentHex }: { accentHex: string }) {
  const reducedMotion = Boolean(useReducedMotion());
  const [activeId, setActiveId] = useState<string>('chroma');
  const [mode, setMode] = useState<'ingest' | 'query'>('query');

  const descriptions: Record<string, string> = {
    ingest: 'Splits insurance policy PDFs/text into searchable passages while retaining policy metadata.',
    embed: 'Encodes both document chunks and incoming questions into dense vectors using BGE (bge-base-en-v1.5).',
    chroma: 'Stores embeddings with metadata and runs semantic similarity retrieval for top policy excerpts.',
    query: 'Converts the policyholder question into a query vector so only relevant clauses are fetched.',
    llama: 'Synthesizes a context-aware answer anchored strictly in retrieved ChromaDB excerpts to reduce hallucinations.',
  };

  return (
    <div className="border border-white/12 bg-[#06050D]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#0C0A18] px-4 py-3">
        <div className="flex items-center gap-2.5">
          <Database className="h-3.5 w-3.5" style={{ color: accentHex }} />
          <span className="font-mono-tabular text-[11px] font-bold tracking-[0.12em] text-white uppercase">
            RAG Pipeline Flow · Verified Stack
          </span>
        </div>
        <div className="flex border border-white/15">
          <button
            type="button"
            onClick={() => setMode('ingest')}
            className="px-2.5 py-1 font-mono-tabular text-[10px] font-bold uppercase transition-colors"
            style={{
              backgroundColor: mode === 'ingest' ? accentHex : 'transparent',
              color: mode === 'ingest' ? '#07060D' : '#94A3B8',
            }}
          >
            Indexing Flow
          </button>
          <button
            type="button"
            onClick={() => setMode('query')}
            className="px-2.5 py-1 font-mono-tabular text-[10px] font-bold uppercase transition-colors"
            style={{
              backgroundColor: mode === 'query' ? accentHex : 'transparent',
              color: mode === 'query' ? '#07060D' : '#94A3B8',
            }}
          >
            Query Flow
          </button>
        </div>
      </div>

      <div className="p-4 sm:p-5">
        {/* Interactive SVG Flow Diagram */}
        <div className="relative grid grid-cols-2 gap-3 sm:grid-cols-5">
          {RAG_STAGES.map((stage) => {
            const Icon = stage.icon;
            const inActiveFlow =
              mode === 'ingest'
                ? stage.path === 'offline' || stage.path === 'both'
                : stage.path === 'online' || stage.path === 'both';
            const selected = activeId === stage.id;
            return (
              <button
                key={stage.id}
                type="button"
                onClick={() => setActiveId(stage.id)}
                onMouseEnter={() => setActiveId(stage.id)}
                className="relative flex flex-col items-start border p-3 text-left transition-all"
                style={{
                  borderColor: selected ? accentHex : inActiveFlow ? `${accentHex}55` : 'rgba(255,255,255,0.1)',
                  backgroundColor: selected ? '#131126' : '#0A0914',
                  opacity: inActiveFlow ? 1 : 0.45,
                }}
              >
                <Icon className="h-4 w-4" style={{ color: inActiveFlow ? accentHex : '#64748B' }} />
                <span className="font-display mt-2 text-xs font-bold text-white">{stage.label}</span>
                <span className="mt-0.5 font-mono-tabular text-[9px] text-[#94A3B8]">{stage.sub}</span>
              </button>
            );
          })}
        </div>

        {/* Animated Data Packet Bar */}
        <div className="relative mt-4 h-[2px] w-full overflow-hidden bg-white/10" aria-hidden="true">
          {!reducedMotion && (
            <motion.div
              key={mode}
              initial={{ x: '-30%' }}
              animate={{ x: '340%' }}
              transition={{ duration: 2.1, repeat: Infinity, ease: 'linear' }}
              className="h-full w-1/4"
              style={{
                background: `linear-gradient(90deg, transparent, ${accentHex}, transparent)`,
              }}
            />
          )}
        </div>

        <div className="mt-3 flex flex-col justify-between gap-2 border border-white/10 bg-[#0C0A18] p-3.5 sm:flex-row sm:items-center">
          <p className="text-xs leading-[1.6] text-[#CBD5E1]">{descriptions[activeId]}</p>
          <span className="shrink-0 font-mono-tabular text-[10px] tracking-[0.08em] text-[#94A3B8] uppercase">
            {mode === 'ingest' ? 'Offline Indexing' : 'Online Retrieval'}
          </span>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. JOBTRACK: Full-Stack MERN Request Path Visualizer                       */
/* -------------------------------------------------------------------------- */

const KANBAN_STAGES = ['Applied', 'Interview', 'Selected', 'Rejected', 'Offer Received'] as const;

function FullStackMernVisualization({ accentHex }: { accentHex: string }) {
  const reducedMotion = Boolean(useReducedMotion());
  const [reqKind, setReqKind] = useState<'GET' | 'POST' | 'PATCH'>('GET');
  const [pulseKey, setPulseKey] = useState(0);
  const [activeStageIdx, setActiveStageIdx] = useState(1);

  const reqMeta: Record<'GET' | 'POST' | 'PATCH', { path: string; note: string }> = {
    GET: {
      path: 'GET /api/applications',
      note: 'Fetches job records, filters, and analytics aggregations from MongoDB via Mongoose.',
    },
    POST: {
      path: 'POST /api/applications',
      note: 'Validates new application payload in Express and persists document with initial timestamp.',
    },
    PATCH: {
      path: 'PATCH /api/applications/:id',
      note: 'Updates Kanban stage transition and logs activity timeline entry.',
    },
  };

  const trigger = (kind: 'GET' | 'POST' | 'PATCH') => {
    setReqKind(kind);
    setPulseKey((k) => k + 1);
    if (kind === 'PATCH') setActiveStageIdx((i) => (i + 1) % KANBAN_STAGES.length);
  };

  const tiers = [
    { label: 'React Client UI', sub: 'Kanban & Insights', icon: Globe },
    { label: 'Axios REST', sub: reqKind, icon: Radio },
    { label: 'Express API', sub: 'Node.js Logic', icon: Server },
    { label: 'MongoDB', sub: 'Mongoose ODM', icon: Database },
  ];

  return (
    <div className="border border-white/12 bg-[#06050D]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#0C0A18] px-4 py-3">
        <div className="flex items-center gap-2.5">
          <Server className="h-3.5 w-3.5" style={{ color: accentHex }} />
          <span className="font-mono-tabular text-[11px] font-bold tracking-[0.12em] text-white uppercase">
            MERN Request Path Simulator
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(['GET', 'POST', 'PATCH'] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => trigger(k)}
              className="border px-2.5 py-1 font-mono-tabular text-[10px] font-bold uppercase transition-colors"
              style={{
                borderColor: reqKind === k ? accentHex : 'rgba(255,255,255,0.16)',
                color: reqKind === k ? '#07060D' : '#CBD5E1',
                backgroundColor: reqKind === k ? accentHex : 'transparent',
              }}
            >
              {k}
            </button>
          ))}
        </div>
      </div>

      <div className="p-4 sm:p-5">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {tiers.map((tier) => {
            const Icon = tier.icon;
            return (
              <div
                key={tier.label}
                className="border border-white/12 bg-[#0B0A17] p-3"
              >
                <Icon className="h-4 w-4" style={{ color: accentHex }} />
                <p className="font-display mt-2 text-xs font-bold text-white">{tier.label}</p>
                <p className="mt-0.5 font-mono-tabular text-[10px] text-[#94A3B8]">{tier.sub}</p>
              </div>
            );
          })}
        </div>

        {/* Animated Request / Response Lane */}
        <div className="relative mt-4 h-[3px] w-full overflow-hidden bg-white/10" aria-hidden="true">
          {!reducedMotion && (
            <motion.div
              key={`${reqKind}-${pulseKey}`}
              initial={{ x: '-20%' }}
              animate={{ x: '420%' }}
              transition={{ duration: 1.05, ease: 'easeInOut' }}
              className="h-full w-1/5"
              style={{ backgroundColor: accentHex }}
            />
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border border-white/10 bg-[#0C0A18] px-3.5 py-2.5">
          <span className="font-mono-tabular text-[11px] font-bold" style={{ color: accentHex }}>
            {reqMeta[reqKind].path}
          </span>
          <span className="text-[11px] text-[#94A3B8]">Illustrative flow · Live Vercel deployment verified</span>
        </div>
        <p className="mt-2.5 text-xs leading-[1.6] text-[#CBD5E1]">{reqMeta[reqKind].note}</p>

        {/* Documented 5-stage Kanban Strip */}
        <div className="mt-4 flex flex-wrap gap-2">
          {KANBAN_STAGES.map((stage, i) => (
            <button
              key={stage}
              type="button"
              onClick={() => setActiveStageIdx(i)}
              className="border px-2.5 py-1 font-mono-tabular text-[10px] uppercase transition-colors"
              style={{
                borderColor: activeStageIdx === i ? accentHex : 'rgba(255,255,255,0.12)',
                color: activeStageIdx === i ? accentHex : '#94A3B8',
                backgroundColor: activeStageIdx === i ? `${accentHex}16` : '#090814',
              }}
            >
              {stage}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. LEAF DISEASE DETECTION: Neural Network & Optical Scan Visualization     */
/* -------------------------------------------------------------------------- */

function VisionNeuralVisualization({ accentHex }: { accentHex: string }) {
  const reducedMotion = Boolean(useReducedMotion());
  const layers = [
    { name: 'Input', sub: '224×224 RGB', count: 3 },
    { name: 'DW Conv', sub: 'Features', count: 5 },
    { name: 'Bottleneck', sub: 'Embeddings', count: 4 },
    { name: 'Classifier', sub: '38 Classes', count: 3 },
  ];

  const coords = layers.map((layer, li) => {
    const x = 68 + li * 165;
    const step = 110 / (layer.count + 1);
    return Array.from({ length: layer.count }, (_, ni) => ({
      x,
      y: 22 + step * (ni + 1),
    }));
  });

  return (
    <div className="border border-white/12 bg-[#06050D]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#0C0A18] px-4 py-3">
        <div className="flex items-center gap-2.5">
          <Activity className="h-3.5 w-3.5" style={{ color: accentHex }} />
          <span className="font-mono-tabular text-[11px] font-bold tracking-[0.12em] text-white uppercase">
            MobileNetV2 Classification Topology
          </span>
        </div>
        <span className="font-mono-tabular text-[10px] text-[#94A3B8]">
          Illustrative topology · Hugging Face Transformers
        </span>
      </div>

      <div className="p-4 sm:p-5">
        <div className="relative overflow-hidden border border-white/10 bg-[#040309]">
          <svg viewBox="0 0 640 165" className="block h-[145px] w-full sm:h-[165px]">
            {/* Connection Lines */}
            {coords.slice(0, -1).map((fromLayer, li) =>
              fromLayer.map((a, ai) =>
                coords[li + 1].map((b, bi) => (
                  <line
                    key={`${li}-${ai}-${bi}`}
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke={accentHex}
                    strokeOpacity={0.22}
                    strokeWidth={1}
                  />
                )),
              ),
            )}

            {/* Animated Signal Dots */}
            {!reducedMotion &&
              [0, 1, 2].map((li) => (
                <motion.circle
                  key={li}
                  r={3.2}
                  fill={accentHex}
                  initial={{ cx: coords[li][0].x, cy: coords[li][li % coords[li].length].y, opacity: 0.9 }}
                  animate={{
                    cx: coords[li + 1][0].x,
                    cy: coords[li + 1][(li + 1) % coords[li + 1].length].y,
                    opacity: [0.2, 1, 0.2],
                  }}
                  transition={{
                    duration: 1.4,
                    delay: li * 0.42,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                />
              ))}

            {/* Nodes */}
            {coords.map((layerNodes, li) =>
              layerNodes.map((pt, ni) => (
                <circle
                  key={`n-${li}-${ni}`}
                  cx={pt.x}
                  cy={pt.y}
                  r={6.5}
                  fill="#0B0A17"
                  stroke={accentHex}
                  strokeWidth={1.6}
                />
              )),
            )}

            {/* Layer Labels */}
            {layers.map((l, li) => (
              <g key={l.name}>
                <text
                  x={68 + li * 165}
                  y={144}
                  textAnchor="middle"
                  fill="#F1F5F9"
                  fontSize="11"
                  fontWeight="700"
                >
                  {l.name}
                </text>
                <text
                  x={68 + li * 165}
                  y={158}
                  textAnchor="middle"
                  fill="#94A3B8"
                  fontSize="9"
                >
                  {l.sub}
                </text>
              </g>
            ))}
          </svg>

          {/* Subtle Optical Scan Sweep */}
          {!reducedMotion && (
            <motion.div
              aria-hidden="true"
              initial={{ x: '-20%' }}
              animate={{ x: '520%' }}
              transition={{ duration: 3.4, repeat: Infinity, ease: 'linear' }}
              className="pointer-events-none absolute inset-y-0 left-0 w-20"
              style={{
                background: `linear-gradient(90deg, transparent, ${accentHex}26, transparent)`,
              }}
            />
          )}
        </div>
        <p className="mt-3 text-xs leading-[1.6] text-[#CBD5E1]">
          Processes uploaded PNG/JPG/JPEG leaf photos (up to 16MB) with Pillow into 224×224 tensors for{' '}
          <span className="font-mono-tabular text-white">mobilenet_v2_1.0_224</span> classification across 38 PlantVillage classes.
        </p>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. SEED SIZE PREDICTOR: Random Forest & Maharashtra Region Explorer        */
/* -------------------------------------------------------------------------- */

const MAHARASHTRA_ZONES = [
  { name: 'Vidarbha', soil: 'Black (Regur)' },
  { name: 'Marathwada', soil: 'Medium Black' },
  { name: 'Western Maharashtra', soil: 'Black (Regur) / Alluvial' },
  { name: 'Konkan', soil: 'Laterite / Red' },
  { name: 'North Maharashtra', soil: 'Medium Black / Alluvial' },
] as const;

function RandomForestVisualization({ accentHex }: { accentHex: string }) {
  const reducedMotion = Boolean(useReducedMotion());
  const [zoneIdx, setZoneIdx] = useState(0);
  const zone = MAHARASHTRA_ZONES[zoneIdx];

  return (
    <div className="border border-white/12 bg-[#06050D]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#0C0A18] px-4 py-3">
        <div className="flex items-center gap-2.5">
          <Cpu className="h-3.5 w-3.5" style={{ color: accentHex }} />
          <span className="font-mono-tabular text-[11px] font-bold tracking-[0.12em] text-white uppercase">
            Random Forest Ensemble Flow
          </span>
        </div>
        <span className="font-mono-tabular text-[10px] text-[#94A3B8]">
          5 Maharashtra Zones · Documented Soil Profiles
        </span>
      </div>

      <div className="p-4 sm:p-5">
        {/* Region selector */}
        <div className="flex flex-wrap gap-2">
          {MAHARASHTRA_ZONES.map((z, i) => (
            <button
              key={z.name}
              type="button"
              onClick={() => setZoneIdx(i)}
              className="border px-2.5 py-1.5 font-mono-tabular text-[10px] font-bold uppercase transition-colors"
              style={{
                borderColor: zoneIdx === i ? accentHex : 'rgba(255,255,255,0.14)',
                backgroundColor: zoneIdx === i ? accentHex : '#0A0914',
                color: zoneIdx === i ? '#07060D' : '#CBD5E1',
              }}
            >
              {z.name}
            </button>
          ))}
        </div>

        {/* Inputs -> Forest Ensemble -> Outputs */}
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="border border-white/10 bg-[#0B0A17] p-3.5">
            <p className="font-mono-tabular text-[10px] uppercase text-[#94A3B8]">Input Context</p>
            <p className="font-display mt-1 text-sm font-bold text-white">{zone.name}</p>
            <p className="mt-1 text-xs text-[#CBD5E1]">Soil: {zone.soil}</p>
            <p className="mt-0.5 text-[11px] text-[#94A3B8]">+ OpenWeatherMap temp / moisture + pH</p>
          </div>
          <div className="relative overflow-hidden border border-white/10 bg-[#0B0A17] p-3.5">
            <p className="font-mono-tabular text-[10px] uppercase text-[#94A3B8]">Ensemble</p>
            <p className="font-display mt-1 text-sm font-bold" style={{ color: accentHex }}>
              Random Forest
            </p>
            <p className="mt-1 text-[11px] text-[#CBD5E1]">Scikit-learn + Pandas preprocessing</p>
            {!reducedMotion && (
              <motion.div
                aria-hidden="true"
                initial={{ x: '-100%' }}
                animate={{ x: '220%' }}
                transition={{ duration: 2.2, repeat: Infinity, ease: 'linear' }}
                className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] w-1/2"
                style={{ backgroundColor: accentHex }}
              />
            )}
          </div>
          <div className="border border-white/10 bg-[#0B0A17] p-3.5">
            <p className="font-mono-tabular text-[10px] uppercase text-[#94A3B8]">Predictions</p>
            <p className="font-display mt-1 text-sm font-bold text-white">
              Size · Depth · Spacing
            </p>
            <p className="mt-1 text-[11px] text-[#94A3B8]">
              97.5%* resume figure (notebook audit pending)
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
