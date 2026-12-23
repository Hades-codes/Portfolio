import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { RotateCcw } from 'lucide-react';
import { CAPABILITY_GROUPS } from '../../data/profile';

interface ConstellationNode {
  id: string;
  name: string;
  shortLabel: string;
  groupId: string;
  category: string;
  evidence: string;
  color: string;
  isHub?: boolean;
  // Base 3D coordinates inside normalized sphere (radius ~1.15)
  bx: number;
  by: number;
  bz: number;
  orbitPhase: number;
  orbitAmp: number;
  orbitSpeed: number;
}

interface ConstellationEdge {
  from: number;
  to: number;
  kind: 'cluster' | 'cross';
}

const GROUP_COLORS: Record<string, string> = {
  languages: '#22D3EE',
  'ai-ml': '#A855F7',
  frontend: '#FF2952',
  'backend-data': '#34D399',
  'tools-soft': '#F59E0B',
};

const SHORT_GROUP_LABELS: Record<string, string> = {
  languages: 'Languages',
  'ai-ml': 'AI & ML',
  frontend: 'Frontend',
  'backend-data': 'Backend & Data',
  'tools-soft': 'Tooling',
};

// Carefully curated verified cross-technology links reflecting real project stacks
const CROSS_LINKS: Array<[string, string]> = [
  ['Python', 'FastAPI & Flask'],
  ['Python', 'RAG, ChromaDB & BGE Embeddings'],
  ['Python', 'Random Forest & Scikit-learn'],
  ['Python', 'MobileNetV2 & Hugging Face Transformers'],
  ['JavaScript & TypeScript', 'React & React Native'],
  ['JavaScript & TypeScript', 'Node.js & Express.js'],
  ['JavaScript & TypeScript', 'Three.js / WebGL & Framer Motion'],
  ['GLSL', 'Three.js / WebGL & Framer Motion'],
  ['SQL', 'PostgreSQL, Supabase (RLS), MongoDB & MySQL'],
  ['React & React Native', 'Node.js & Express.js'],
  ['React & React Native', 'Vite & Tailwind CSS v4'],
  ['Node.js & Express.js', 'PostgreSQL, Supabase (RLS), MongoDB & MySQL'],
  ['Node.js & Express.js', 'Auth, Payments & External APIs'],
  ['FastAPI & Flask', 'Real-Time Voice Agents & Cancellation'],
  ['FastAPI & Flask', 'MobileNetV2 & Hugging Face Transformers'],
  ['DevOps & Software Engineering', 'GitHub, VS Code & Postman / Thunder Client'],
];

function shortenName(name: string): string {
  const map: Record<string, string> = {
    'JavaScript & TypeScript': 'JS / TS',
    'C, Java, R & PHP': 'C / Java / R / PHP',
    'RAG, ChromaDB & BGE Embeddings': 'RAG & ChromaDB',
    'Real-Time Voice Agents & Cancellation': 'Voice Agents',
    'MobileNetV2 & Hugging Face Transformers': 'MobileNetV2 / HF',
    'Random Forest & Scikit-learn': 'Random Forest',
    'React & React Native': 'React / RN',
    'Vite & Tailwind CSS v4': 'Vite / Tailwind',
    'Three.js / WebGL & Framer Motion': 'Three.js / Motion',
    'Web Audio & HTML5 Canvas': 'Audio / Canvas',
    'Node.js & Express.js': 'Node / Express',
    'FastAPI & Flask': 'FastAPI / Flask',
    'PostgreSQL, Supabase (RLS), MongoDB & MySQL': 'SQL & NoSQL DBs',
    'Auth, Payments & External APIs': 'Auth / Razorpay',
    'GitHub, VS Code & Postman / Thunder Client': 'GitHub / Postman',
    'Jupyter Notebook, RStudio & MS Excel': 'Jupyter / RStudio',
    'DevOps & Software Engineering': 'DevOps / SE',
    'Leadership & Team Collaboration': 'Collaboration',
  };
  return map[name] ?? name;
}

function buildConstellation(): { nodes: ConstellationNode[]; edges: ConstellationEdge[] } {
  const nodes: ConstellationNode[] = [];
  const edges: ConstellationEdge[] = [];
  const groupCount = CAPABILITY_GROUPS.length;

  // Place 5 category hubs cleanly around a balanced tilted 3D ring
  const hubIndices = new Map<string, number>();
  const nameToIndex = new Map<string, number>();

  CAPABILITY_GROUPS.forEach((group, gi) => {
    const angle = (gi / groupCount) * Math.PI * 2 - Math.PI * 0.5;
    const hubRadius = 0.72;
    const hx = Math.cos(angle) * hubRadius;
    const hz = Math.sin(angle) * hubRadius;
    const hy = Math.sin(gi * 1.9) * 0.24;
    const color = GROUP_COLORS[group.id] ?? '#22D3EE';

    const hubIdx = nodes.length;
    hubIndices.set(group.id, hubIdx);
    nodes.push({
      id: `hub-${group.id}`,
      name: group.category,
      shortLabel: SHORT_GROUP_LABELS[group.id] ?? group.category,
      groupId: group.id,
      category: group.category,
      evidence: group.note,
      color,
      isHub: true,
      bx: hx,
      by: hy,
      bz: hz,
      orbitPhase: gi * 1.25,
      orbitAmp: 0.028,
      orbitSpeed: 0.65,
    });

    // Place verified skills orbiting around their category hub
    const itemCount = group.items.length;
    group.items.forEach((item, ii) => {
      const phi = (ii / itemCount) * Math.PI * 2 + gi * 0.7;
      const spread = itemCount >= 5 ? 0.54 : 0.48;
      const ix = hx + Math.cos(phi) * spread * 0.85;
      const iz = hz + Math.sin(phi) * spread * 0.85;
      const iy = hy + Math.sin(phi * 1.5 + gi) * 0.42;

      const idx = nodes.length;
      nameToIndex.set(item.name, idx);
      nodes.push({
        id: `${group.id}-${ii}`,
        name: item.name,
        shortLabel: shortenName(item.name),
        groupId: group.id,
        category: group.category,
        evidence: item.evidence,
        color,
        bx: ix,
        by: iy,
        bz: iz,
        orbitPhase: gi * 1.1 + ii * 1.6,
        orbitAmp: 0.042,
        orbitSpeed: 0.8 + (ii % 3) * 0.16,
      });

      edges.push({ from: hubIdx, to: idx, kind: 'cluster' });
    });
  });

  // Add subtle cross-stack connections between real technologies used together
  for (const [a, b] of CROSS_LINKS) {
    const ia = nameToIndex.get(a);
    const ib = nameToIndex.get(b);
    if (ia !== undefined && ib !== undefined) {
      edges.push({ from: ia, to: ib, kind: 'cross' });
    }
  }

  return { nodes, edges };
}

function normalizeAngleDiff(target: number, current: number): number {
  let d = (target - current) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function SkillsConstellation() {
  const { nodes, edges } = useMemo(() => buildConstellation(), []);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [activeGroup, setActiveGroup] = useState<string>('all');

  const hoveredRef = useRef<number | null>(null);
  const selectedRef = useRef<number | null>(null);
  const groupRef = useRef<string>('all');
  const camRef = useRef({
    yaw: 0.35,
    pitch: -0.22,
    zoom: 1.0,
    targetYaw: 0.35,
    targetPitch: -0.22,
    targetZoom: 1.0,
    autoOrbit: true,
    dragging: false,
    moved: false,
    lastX: 0,
    lastY: 0,
  });
  const projectedRef = useRef<Array<{ sx: number; sy: number; scale: number; z: number }>>(
    nodes.map(() => ({ sx: 0, sy: 0, scale: 1, z: 0 })),
  );

  useEffect(() => {
    hoveredRef.current = hoveredIdx;
  }, [hoveredIdx]);

  useEffect(() => {
    selectedRef.current = selectedIdx;
  }, [selectedIdx]);

  useEffect(() => {
    groupRef.current = activeGroup;
  }, [activeGroup]);

  // Precompute adjacency set for quick hover/selection connection highlighting
  const neighbors = useMemo(() => {
    const map = nodes.map(() => new Set<number>());
    edges.forEach((e) => {
      map[e.from].add(e.to);
      map[e.to].add(e.from);
    });
    return map;
  }, [edges, nodes]);

  const focusNode = (idx: number) => {
    const n = nodes[idx];
    if (!n) return;
    const cam = camRef.current;
    // Rotate camera yaw & pitch so node smoothly swings toward the viewer (+Z)
    const desiredYaw = Math.atan2(-n.bx, n.bz);
    const horiz = Math.hypot(n.bx, n.bz);
    const desiredPitch = Math.max(-0.55, Math.min(0.55, Math.atan2(n.by, Math.max(0.25, horiz)) * 0.65));
    cam.targetYaw = cam.yaw + normalizeAngleDiff(desiredYaw, cam.yaw);
    cam.targetPitch = desiredPitch;
    cam.targetZoom = 1.2;
    cam.autoOrbit = false;
  };

  const handleSelectGroup = (groupId: string) => {
    setActiveGroup(groupId);
    if (groupId === 'all') {
      setSelectedIdx(null);
      camRef.current.targetZoom = 1.0;
      camRef.current.targetPitch = -0.22;
      camRef.current.autoOrbit = true;
      return;
    }
    const hubIdx = nodes.findIndex((n) => n.isHub && n.groupId === groupId);
    if (hubIdx !== -1) {
      setSelectedIdx(hubIdx);
      focusNode(hubIdx);
    }
  };

  const handleResetView = () => {
    setActiveGroup('all');
    setSelectedIdx(null);
    setHoveredIdx(null);
    const cam = camRef.current;
    cam.targetPitch = -0.22;
    cam.targetZoom = 1.0;
    cam.autoOrbit = true;
  };

  // True 3D perspective-projected Canvas2D loop (zero extra WebGL context overhead)
  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = wrap.clientWidth || 640;
    let height = wrap.clientHeight || 390;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = Math.max(240, wrap.clientWidth || 640);
      height = Math.max(260, wrap.clientHeight || 390);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(wrap);

    // Subtle ambient starfield coordinates for spatial depth
    const stars = Array.from({ length: 42 }, (_, i) => ({
      x: ((i * 197.3) % 100) / 100,
      y: ((i * 89.7) % 100) / 100,
      r: 0.6 + (i % 3) * 0.45,
      a: 0.12 + (i % 4) * 0.06,
      phase: i * 0.85,
    }));

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const render = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      if (!prefersReduced) elapsed += dt;

      const cam = camRef.current;
      if (cam.autoOrbit && !cam.dragging && !prefersReduced && hoveredRef.current === null) {
        cam.targetYaw += dt * 0.16;
      }

      const damp = prefersReduced ? 1 : 1 - Math.exp(-5.8 * dt);
      cam.yaw += (cam.targetYaw - cam.yaw) * damp;
      cam.pitch += (cam.targetPitch - cam.pitch) * damp;
      cam.zoom += (cam.targetZoom - cam.zoom) * damp;

      const cosY = Math.cos(cam.yaw);
      const sinY = Math.sin(cam.yaw);
      const cosP = Math.cos(cam.pitch);
      const sinP = Math.sin(cam.pitch);

      const cx = width * 0.5;
      const cy = height * 0.5;
      const baseScale = Math.min(width, height) * 0.34 * cam.zoom;
      const focal = 3.1;

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      // Subtle deep space vignette
      const bg = ctx.createRadialGradient(cx, cy, 12, cx, cy, Math.max(width, height) * 0.62);
      bg.addColorStop(0, 'rgba(18, 12, 34, 0.88)');
      bg.addColorStop(0.6, 'rgba(7, 6, 16, 0.94)');
      bg.addColorStop(1, 'rgba(4, 3, 10, 0.98)');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      // Faint background stars
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const twinkle = prefersReduced ? 1 : 0.72 + 0.28 * Math.sin(elapsed * 1.4 + s.phase);
        ctx.fillStyle = `rgba(180, 220, 255, ${(s.a * twinkle).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Faint tilted orbital ring guides
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.11)';
      ctx.lineWidth = 0.9;
      for (const ringR of [0.72, 1.15]) {
        ctx.beginPath();
        for (let step = 0; step <= 64; step++) {
          const a = (step / 64) * Math.PI * 2;
          const rx = Math.cos(a) * ringR;
          const rz = Math.sin(a) * ringR;
          const ry = 0;
          const x1 = rx * cosY - rz * sinY;
          const z1 = rx * sinY + rz * cosY;
          const y2 = ry * cosP - z1 * sinP;
          const z2 = ry * sinP + z1 * cosP;
          const persp = focal / Math.max(0.8, focal - z2);
          const sx = cx + x1 * baseScale * persp;
          const sy = cy - y2 * baseScale * persp;
          if (step === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
      }

      // Project all nodes into 2D screen space
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const ox = n.bx + Math.sin(elapsed * n.orbitSpeed + n.orbitPhase) * n.orbitAmp;
        const oy = n.by + Math.cos(elapsed * n.orbitSpeed * 0.8 + n.orbitPhase) * n.orbitAmp * 0.8;
        const oz = n.bz + Math.sin(elapsed * n.orbitSpeed * 0.7 + n.orbitPhase + 1.2) * n.orbitAmp;

        const x1 = ox * cosY - oz * sinY;
        const z1 = ox * sinY + oz * cosY;
        const y2 = oy * cosP - z1 * sinP;
        const z2 = oy * sinP + z1 * cosP;
        const persp = focal / Math.max(0.8, focal - z2);

        projectedRef.current[i] = {
          sx: cx + x1 * baseScale * persp,
          sy: cy - y2 * baseScale * persp,
          scale: persp,
          z: z2,
        };
      }

      const focusIdx = hoveredRef.current ?? selectedRef.current;
      const activeGrp = groupRef.current;

      // Draw glowing connecting lines
      for (let i = 0; i < edges.length; i++) {
        const e = edges[i];
        const pa = projectedRef.current[e.from];
        const pb = projectedRef.current[e.to];
        const na = nodes[e.from];
        const nb = nodes[e.to];

        const connectedToFocus =
          focusIdx !== null && (e.from === focusIdx || e.to === focusIdx);
        const inActiveGroup =
          activeGrp === 'all' || na.groupId === activeGrp || nb.groupId === activeGrp;
        const avgDepth = Math.max(0.25, Math.min(1.0, ((pa.z + pb.z) * 0.5 + 1.35) / 2.6));

        let alpha = (e.kind === 'cluster' ? 0.34 : 0.16) * avgDepth;
        let lineW = e.kind === 'cluster' ? 1.1 : 0.85;
        let strokeColor = e.kind === 'cluster' ? na.color : '#67E8F9';

        if (focusIdx !== null) {
          if (connectedToFocus) {
            alpha = 0.88;
            lineW = 1.65;
            strokeColor = na.color;
          } else {
            alpha *= 0.22;
          }
        } else if (!inActiveGroup) {
          alpha *= 0.18;
        }

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = lineW;
        ctx.beginPath();
        ctx.moveTo(pa.sx, pa.sy);
        ctx.lineTo(pb.sx, pb.sy);
        ctx.stroke();

        // Subtle traveling signal pulse along highlighted connections
        if (connectedToFocus && !prefersReduced) {
          const t = (elapsed * 0.85 + i * 0.27) % 1;
          const px = pa.sx + (pb.sx - pa.sx) * t;
          const py = pa.sy + (pb.sy - pa.sy) * t;
          ctx.globalAlpha = 0.95;
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(px, py, 2.0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Painter-sort nodes back-to-front by z depth
      const order = nodes.map((_, i) => i).sort((a, b) => projectedRef.current[a].z - projectedRef.current[b].z);

      for (const i of order) {
        const n = nodes[i];
        const p = projectedRef.current[i];
        const depthAlpha = Math.max(0.38, Math.min(1.0, (p.z + 1.4) / 2.55));
        const isFocus = focusIdx === i;
        const isNeighbor = focusIdx !== null && neighbors[focusIdx].has(i);
        const inGroup = activeGrp === 'all' || n.groupId === activeGrp;

        let alpha = depthAlpha;
        if (focusIdx !== null) {
          alpha = isFocus ? 1 : isNeighbor ? 0.95 : 0.24;
        } else if (!inGroup) {
          alpha = 0.22;
        }

        const baseR = (n.isHub ? 7.2 : 4.2) * Math.min(1.35, Math.max(0.65, p.scale));
        const r = isFocus ? baseR * 1.42 : isNeighbor ? baseR * 1.15 : baseR;

        // Soft outer radial glow
        const halo = ctx.createRadialGradient(p.sx, p.sy, 0, p.sx, p.sy, r * 3.1);
        halo.addColorStop(0, n.color);
        halo.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.save();
        ctx.globalAlpha = alpha * (isFocus ? 0.72 : n.isHub ? 0.44 : 0.3);
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, r * 3.1, 0, Math.PI * 2);
        ctx.fill();

        // Crisp core orb
        ctx.globalAlpha = alpha;
        ctx.fillStyle = isFocus ? '#FFFFFF' : n.isHub ? n.color : '#E2E8F0';
        ctx.strokeStyle = n.color;
        ctx.lineWidth = n.isHub || isFocus ? 1.8 : 1.1;
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Focused targeting ring
        if (isFocus) {
          ctx.globalAlpha = 0.9;
          ctx.strokeStyle = '#22D3EE';
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.arc(p.sx, p.sy, r + 5.5, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Crisp label rendering for hubs, focused, neighbor, or front-hemisphere nodes
        const showLabel =
          n.isHub || isFocus || isNeighbor || (activeGrp !== 'all' && inGroup) || p.z > 0.25;
        if (showLabel) {
          const fontSize = n.isHub || isFocus ? 11 : 9.5;
          ctx.font = `${n.isHub || isFocus ? '700' : '500'} ${fontSize}px "JetBrains Mono", monospace`;
          ctx.textAlign = 'center';
          const textY = p.sy + r + (n.isHub ? 14 : 12);
          ctx.globalAlpha = alpha * (isFocus || n.isHub ? 1.0 : 0.86);

          // Subtle dark backing halo for legibility over connecting lines
          ctx.strokeStyle = 'rgba(6, 5, 14, 0.92)';
          ctx.lineWidth = 3.2;
          ctx.strokeText(n.shortLabel, p.sx, textY);
          ctx.fillStyle = isFocus ? '#FFFFFF' : n.isHub ? n.color : '#E2E8F0';
          ctx.fillText(n.shortLabel, p.sx, textY);
        }
        ctx.restore();
      }

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [edges, neighbors, nodes]);

  const hitTestNode = (clientX: number, clientY: number): number | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    let best: number | null = null;
    let bestDist = 20;
    let bestZ = -Infinity;

    for (let i = 0; i < projectedRef.current.length; i++) {
      const p = projectedRef.current[i];
      const d = Math.hypot(x - p.sx, y - p.sy);
      const hitR = nodes[i].isHub ? 24 : 18;
      if (d <= hitR && (d < bestDist || (Math.abs(d - bestDist) < 4 && p.z > bestZ))) {
        best = i;
        bestDist = d;
        bestZ = p.z;
      }
    }
    return best;
  };

  const inspectedNode = nodes[hoveredIdx ?? selectedIdx ?? -1] ?? null;

  return (
    <div className="space-y-4">
      {/* Category focus tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => handleSelectGroup('all')}
            className={`min-h-[32px] whitespace-nowrap border px-3 py-1 font-mono-tabular text-[10px] font-bold tracking-[0.1em] uppercase transition-colors ${
              activeGroup === 'all'
                ? 'border-[#22D3EE] bg-[#22D3EE]/18 text-[#22D3EE]'
                : 'border-white/15 text-[#A3AEC4] hover:border-[#22D3EE]/50 hover:text-white'
            }`}
          >
            All Clusters
          </button>
          {CAPABILITY_GROUPS.map((g) => {
            const color = GROUP_COLORS[g.id] ?? '#22D3EE';
            const isActive = activeGroup === g.id;
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => handleSelectGroup(g.id)}
                style={
                  isActive
                    ? { borderColor: color, color, backgroundColor: `${color}22` }
                    : undefined
                }
                className={`min-h-[32px] whitespace-nowrap border px-2.5 py-1 font-mono-tabular text-[10px] font-bold tracking-[0.08em] uppercase transition-colors ${
                  isActive
                    ? ''
                    : 'border-white/15 text-[#A3AEC4] hover:border-white/40 hover:text-white'
                }`}
              >
                {SHORT_GROUP_LABELS[g.id] ?? g.category}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleResetView}
          className="inline-flex min-h-[32px] items-center gap-1.5 border border-white/15 px-2.5 py-1 font-mono-tabular text-[10px] text-[#A3AEC4] transition-colors hover:border-[#22D3EE] hover:text-[#22D3EE]"
        >
          <RotateCcw className="h-3 w-3" />
          Reset View
        </button>
      </div>

      {/* Interactive 3D Constellation Viewport */}
      <div
        ref={wrapRef}
        className="relative h-[340px] w-full overflow-hidden border border-[#22D3EE]/40 bg-[#05040D] sm:h-[400px]"
      >
        <canvas
          ref={canvasRef}
          aria-label="Interactive 3D constellation of verified technical skills"
          className="block h-full w-full cursor-grab active:cursor-grabbing"
          onPointerDown={(e) => {
            const cam = camRef.current;
            cam.dragging = true;
            cam.moved = false;
            cam.autoOrbit = false;
            cam.lastX = e.clientX;
            cam.lastY = e.clientY;
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            const cam = camRef.current;
            if (cam.dragging) {
              const dx = e.clientX - cam.lastX;
              const dy = e.clientY - cam.lastY;
              if (Math.abs(dx) + Math.abs(dy) > 3) cam.moved = true;
              cam.lastX = e.clientX;
              cam.lastY = e.clientY;
              cam.targetYaw += dx * 0.0085;
              cam.targetPitch = Math.max(-0.95, Math.min(0.95, cam.targetPitch + dy * 0.0075));
              return;
            }
            const hit = hitTestNode(e.clientX, e.clientY);
            setHoveredIdx((prev) => (prev === hit ? prev : hit));
          }}
          onPointerUp={(e) => {
            const cam = camRef.current;
            const wasClick = !cam.moved;
            cam.dragging = false;
            if (wasClick) {
              const hit = hitTestNode(e.clientX, e.clientY);
              if (hit !== null) {
                setSelectedIdx(hit);
                setActiveGroup(nodes[hit].groupId);
                focusNode(hit);
              } else {
                setSelectedIdx(null);
              }
            }
          }}
          onPointerLeave={() => {
            camRef.current.dragging = false;
            setHoveredIdx(null);
          }}
        />

        {/* Quiet interaction hint */}
        <p className="pointer-events-none absolute top-3 left-3 font-mono-tabular text-[10px] tracking-[0.08em] text-[#A3AEC4]/80">
          Drag to orbit · Hover or click any node to inspect verified evidence
        </p>

        {/* Active Node Inspector Bar */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 border-t border-[#22D3EE]/30 bg-[#070612]/92 px-4 py-2.5">
          <AnimatePresence mode="wait">
            {inspectedNode ? (
              <motion.div
                key={inspectedNode.id}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16 }}
              >
                <p className="flex flex-wrap items-center gap-2 font-mono-tabular text-[10px] tracking-[0.08em] uppercase">
                  <span style={{ color: inspectedNode.color }} className="font-bold">
                    {inspectedNode.category}
                  </span>
                  <span className="text-white/30">·</span>
                  <span className="text-[#CBD5E1]">{inspectedNode.isHub ? 'Cluster Overview' : 'Verified Technology'}</span>
                </p>
                <p className="font-display mt-0.5 text-sm font-bold text-white">
                  {inspectedNode.name}
                </p>
                <p className="mt-0.5 text-xs leading-[1.45] text-[#CBD5E1]">
                  {inspectedNode.evidence}
                </p>
              </motion.div>
            ) : (
              <motion.p
                key="idle"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="font-mono-tabular text-[11px] text-[#94A3B8]"
              >
                Select any floating technology node to illuminate its connections and see where it was used across Vineet’s projects and internship.
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Compact accessible verified skills grid below the 3D view */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {CAPABILITY_GROUPS.map((group) => {
          const color = GROUP_COLORS[group.id] ?? '#22D3EE';
          return (
            <div key={group.id} className="border border-white/10 bg-[#0D0B1D] p-3.5">
              <p
                style={{ color }}
                className="font-mono-tabular text-[10px] font-bold tracking-[0.1em] uppercase"
              >
                {group.category}
              </p>
              <ul className="mt-2 flex flex-wrap gap-x-2 gap-y-1 text-[11px] leading-[1.5] text-[#E2E8F0]">
                {group.items.map((item) => (
                  <li key={item.name}>
                    <button
                      type="button"
                      onClick={() => {
                        const idx = nodes.findIndex((n) => n.name === item.name);
                        if (idx !== -1) {
                          setSelectedIdx(idx);
                          setActiveGroup(group.id);
                          focusNode(idx);
                        }
                      }}
                      className="text-left underline-offset-2 transition-colors hover:text-[#22D3EE] hover:underline"
                    >
                      {item.name}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </div>
  );
}
