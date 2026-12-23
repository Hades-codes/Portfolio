import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Compass, Radar, X } from 'lucide-react';
import { buildStationMetas, type StationMeta } from '../../scene/cyberCity/cyberStations';

export interface RadarTelemetry {
  x: number;
  z: number;
  playerYaw: number;
  camYaw: number;
  nearbyId: string | null;
}

interface ProjectRadarProps {
  getRadarState: () => RadarTelemetry;
  visitedIds: ReadonlySet<string>;
  trackedStationId: string | null;
  onTrackStation: (stationId: string | null) => void;
  onFaceStation: (stationId: string) => void;
  reducedMotion?: boolean;
}

// Fixed plaza-anchored north-up radar centered on the open circular courtyard
const RADAR_CENTER_X = 0;
const RADAR_CENTER_Z = -2.0;
const RADAR_MAX_RANGE = 25.5;
const SWEEP_RAD_PER_SEC = 1.48; // calm ~4.2s full rotation

function worldToRadar(wx: number, wz: number): { nx: number; ny: number } {
  // Normalized [-1, 1] circle coords: +X right, -Z up (matching forward intro facing)
  const dx = wx - RADAR_CENTER_X;
  const dz = wz - RADAR_CENTER_Z;
  const nx = dx / RADAR_MAX_RANGE;
  const ny = dz / RADAR_MAX_RANGE;
  const mag = Math.hypot(nx, ny);
  if (mag > 0.92) {
    return { nx: (nx / mag) * 0.92, ny: (ny / mag) * 0.92 };
  }
  return { nx, ny };
}

function normalizeAngle(rad: number): number {
  let a = rad % (Math.PI * 2);
  if (a < 0) a += Math.PI * 2;
  return a;
}

function shortestPosAngleDiff(a: number, b: number): number {
  // Distance traveling clockwise from b to a (0..2PI)
  return normalizeAngle(a - b);
}

export function ProjectRadar({
  getRadarState,
  visitedIds,
  trackedStationId,
  onTrackStation,
  onFaceStation,
  reducedMotion = false,
}: ProjectRadarProps) {
  const stations = useMemo<StationMeta[]>(() => buildStationMetas(), []);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const visitedRef = useRef(visitedIds);
  const trackedRef = useRef(trackedStationId);
  const hoveredRef = useRef<string | null>(null);
  const distElRef = useRef<HTMLSpanElement | null>(null);
  const bearingElRef = useRef<SVGSVGElement | null>(null);

  const [collapsed, setCollapsed] = useState(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false,
  );

  useEffect(() => {
    visitedRef.current = visitedIds;
  }, [visitedIds]);

  useEffect(() => {
    trackedRef.current = trackedStationId;
  }, [trackedStationId]);

  useEffect(() => {
    hoveredRef.current = hoveredId;
  }, [hoveredId]);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const sync = () => setIsMobile(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  // Precompute station polar angles & normalized coords inside the fixed radar disc
  const radarNodes = useMemo(() => {
    return stations.map((st) => {
      const { nx, ny } = worldToRadar(st.position.x, st.position.z);
      // Angle 0 at north (-Y), increasing clockwise
      const angle = normalizeAngle(Math.atan2(nx, -ny));
      return { meta: st, nx, ny, angle };
    });
  }, [stations]);

  const size = isMobile ? 112 : 154;

  // High-DPI canvas renderer for smooth 60fps sweep, ping flashes & live player indicator
  // without triggering React state updates every animation frame.
  useEffect(() => {
    if (collapsed) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);

    const prefersReduced =
      reducedMotion ||
      (typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    const pingStrengths = new Float32Array(radarNodes.length);
    let sweepAngle = 0.25;
    let lastTime = performance.now();
    let rafId = 0;

    const draw = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafId = requestAnimationFrame(draw);
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const prevSweep = sweepAngle;
      if (!prefersReduced) {
        sweepAngle = normalizeAngle(sweepAngle + SWEEP_RAD_PER_SEC * dt);
      }

      const telemetry = getRadarState();
      const half = size * 0.5;
      const rOuter = half - 4;

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, size, size);

      // Circular radar clip
      ctx.beginPath();
      ctx.arc(half, half, rOuter, 0, Math.PI * 2);
      ctx.clip();

      // Subtle dark radial field backing
      const bgGrad = ctx.createRadialGradient(half, half, 4, half, half, rOuter);
      bgGrad.addColorStop(0, 'rgba(6, 18, 28, 0.90)');
      bgGrad.addColorStop(0.75, 'rgba(5, 9, 17, 0.92)');
      bgGrad.addColorStop(1, 'rgba(8, 5, 14, 0.96)');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, size, size);

      // Range grid rings
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.16)';
      ctx.lineWidth = 0.85;
      for (const frac of [0.33, 0.66, 0.94]) {
        ctx.beginPath();
        ctx.arc(half, half, rOuter * frac, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Crosshair axes
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.14)';
      ctx.beginPath();
      ctx.moveTo(half - rOuter, half);
      ctx.lineTo(half + rOuter, half);
      ctx.moveTo(half, half - rOuter);
      ctx.lineTo(half, half + rOuter);
      ctx.stroke();

      // Rotating red radar sweep wedge (canvas coords: 0 is +X, so subtract PI/2)
      const sweepCanvasAngle = sweepAngle - Math.PI * 0.5;
      const trailArc = 0.86;
      const slices = 16;
      for (let s = 0; s < slices; s++) {
        const t0 = s / slices;
        const t1 = (s + 1) / slices;
        const a0 = sweepCanvasAngle - trailArc * (1 - t0);
        const a1 = sweepCanvasAngle - trailArc * (1 - t1);
        ctx.beginPath();
        ctx.moveTo(half, half);
        ctx.arc(half, half, rOuter, a0, a1);
        ctx.closePath();
        ctx.fillStyle = `rgba(255, 0, 51, ${(t1 * t1 * 0.24).toFixed(3)})`;
        ctx.fill();
      }

      // Crisp leading red scanline
      ctx.beginPath();
      ctx.moveTo(half, half);
      ctx.lineTo(
        half + Math.cos(sweepCanvasAngle) * rOuter,
        half + Math.sin(sweepCanvasAngle) * rOuter,
      );
      ctx.strokeStyle = 'rgba(255, 41, 82, 0.85)';
      ctx.lineWidth = 1.25;
      ctx.stroke();

      // Player position on radar
      const pCoord = worldToRadar(telemetry.x, telemetry.z);
      const px = half + pCoord.nx * rOuter;
      const py = half + pCoord.ny * rOuter;

      // Subtle camera view-cone oriented with camYaw (camYaw=0 faces -Z => up)
      const camForwardAngle = -telemetry.camYaw - Math.PI * 0.5;
      const fovHalf = 0.36;
      const coneLen = isMobile ? 22 : 30;
      const coneGrad = ctx.createRadialGradient(px, py, 2, px, py, coneLen);
      coneGrad.addColorStop(0, 'rgba(34, 211, 238, 0.24)');
      coneGrad.addColorStop(1, 'rgba(34, 211, 238, 0.0)');
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.arc(px, py, coneLen, camForwardAngle - fovHalf, camForwardAngle + fovHalf);
      ctx.closePath();
      ctx.fillStyle = coneGrad;
      ctx.fill();

      // Dashed guide line from player to tracked target on the radar
      const curTracked = trackedRef.current;
      if (curTracked) {
        const targetNode = radarNodes.find((n) => n.meta.id === curTracked);
        if (targetNode) {
          const tx = half + targetNode.nx * rOuter;
          const ty = half + targetNode.ny * rOuter;
          ctx.save();
          ctx.setLineDash([3, 3]);
          ctx.lineDashOffset = prefersReduced ? 0 : -(now * 0.018);
          ctx.strokeStyle = 'rgba(34, 211, 238, 0.78)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(tx, ty);
          ctx.stroke();
          ctx.restore();

          // Live distance & bearing update via refs (zero React re-render overhead)
          const dx = targetNode.meta.position.x - telemetry.x;
          const dz = targetNode.meta.position.z - telemetry.z;
          const dist = Math.hypot(dx, dz);
          if (distElRef.current) {
            distElRef.current.textContent = `${Math.round(dist)}m`;
          }
          if (bearingElRef.current) {
            const worldDeg = (Math.atan2(dx, -dz) * 180) / Math.PI;
            bearingElRef.current.style.transform = `rotate(${worldDeg.toFixed(1)}deg)`;
          }
        }
      }

      // Project markers + sweep-triggered ping flashes
      const visited = visitedRef.current;
      for (let i = 0; i < radarNodes.length; i++) {
        const node = radarNodes[i];
        const mx = half + node.nx * rOuter;
        const my = half + node.ny * rOuter;
        const isVisited = visited.has(node.meta.id);
        const isNearby = telemetry.nearbyId === node.meta.id;
        const isTracked = curTracked === node.meta.id;
        const isHovered = hoveredRef.current === node.meta.id;

        // Detect when the sweeping beam passes over this station marker
        if (!prefersReduced) {
          const swept = shortestPosAngleDiff(node.angle, prevSweep);
          const sweepStep = shortestPosAngleDiff(sweepAngle, prevSweep);
          if (swept <= sweepStep + 0.01 && sweepStep > 0) {
            pingStrengths[i] = 1.0;
          } else {
            pingStrengths[i] = Math.max(0, pingStrengths[i] - dt * 0.85);
          }
        }

        const ping = pingStrengths[i];
        const markerColor = isVisited ? '#22D3EE' : '#FF2952';

        // Expanding radar signal ping wave when swept or nearby
        if (ping > 0.04) {
          const pRadius = 4 + (1 - ping) * 13;
          ctx.beginPath();
          ctx.arc(mx, my, pRadius, 0, Math.PI * 2);
          ctx.strokeStyle = isVisited
            ? `rgba(34, 211, 238, ${(ping * 0.72).toFixed(3)})`
            : `rgba(255, 0, 51, ${(ping * 0.78).toFixed(3)})`;
          ctx.lineWidth = 1.1;
          ctx.stroke();
        }

        // Nearby station pulsing halo
        if (isNearby) {
          const pulse = prefersReduced ? 0.8 : 0.6 + 0.4 * Math.sin(now * 0.008);
          ctx.beginPath();
          ctx.arc(mx, my, 8.5, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(255, 255, 255, ${(0.45 + pulse * 0.45).toFixed(3)})`;
          ctx.lineWidth = 1.25;
          ctx.stroke();
        }

        // Tracked / Selected targeting brackets
        if (isTracked || isHovered) {
          const b = 7;
          ctx.strokeStyle = isTracked ? '#22D3EE' : '#FFFFFF';
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.moveTo(mx - b, my - 3);
          ctx.lineTo(mx - b, my - b);
          ctx.lineTo(mx - 3, my - b);
          ctx.moveTo(mx + 3, my - b);
          ctx.lineTo(mx + b, my - b);
          ctx.lineTo(mx + b, my - 3);
          ctx.moveTo(mx - b, my + 3);
          ctx.lineTo(mx - b, my + b);
          ctx.lineTo(mx - 3, my + b);
          ctx.moveTo(mx + 3, my + b);
          ctx.lineTo(mx + b, my + b);
          ctx.lineTo(mx + b, my + 3);
          ctx.stroke();
        }

        // Marker shape: solid cyan circle (discovered) vs hollow red diamond (undiscovered)
        if (isVisited) {
          ctx.beginPath();
          ctx.arc(mx, my, isNearby || isTracked ? 4.1 : 3.2, 0, Math.PI * 2);
          ctx.fillStyle = ping > 0.35 || isHovered ? '#E0F2FE' : markerColor;
          ctx.fill();
        } else {
          ctx.save();
          ctx.translate(mx, my);
          ctx.rotate(Math.PI * 0.25);
          const d = isNearby || isTracked ? 3.8 : 3.0;
          ctx.fillStyle =
            ping > 0.35 || isHovered ? 'rgba(255, 220, 228, 0.92)' : 'rgba(255, 0, 51, 0.25)';
          ctx.strokeStyle = ping > 0.35 || isHovered ? '#FFFFFF' : markerColor;
          ctx.lineWidth = 1.2;
          ctx.fillRect(-d, -d, d * 2, d * 2);
          ctx.strokeRect(-d, -d, d * 2, d * 2);
          ctx.restore();
        }

        // Brief floating name reveal when sweep crosses a marker (desktop)
        if (!isMobile && !isHovered && !isTracked && ping > 0.38 && !isNearby) {
          const alpha = Math.min(1, (ping - 0.36) * 2.0);
          ctx.font = '600 8.5px "JetBrains Mono", monospace';
          ctx.textAlign = mx > half ? 'right' : 'left';
          ctx.fillStyle = `rgba(242, 243, 247, ${alpha.toFixed(2)})`;
          const label = node.meta.shortTitle.length > 10
            ? `${node.meta.shortTitle.slice(0, 9)}…`
            : node.meta.shortTitle;
          const labelY = Math.min(size - 16, Math.max(18, my + 3));
          ctx.fillText(label, mx + (mx > half ? -7 : 7), labelY);
        }
      }

      // Live character position arrow (points along playerYaw; playerYaw=PI faces -Z => up)
      const pHeading = Math.PI - telemetry.playerYaw - Math.PI * 0.5;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(pHeading + Math.PI * 0.5);
      ctx.beginPath();
      ctx.moveTo(0, -5.8);
      ctx.lineTo(4.2, 4.2);
      ctx.lineTo(0, 2.0);
      ctx.lineTo(-4.2, 4.2);
      ctx.closePath();
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = '#22D3EE';
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.restore();

      ctx.restore();

      // Outer thin cyan bezel ring
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.beginPath();
      ctx.arc(half, half, rOuter, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.55)';
      ctx.lineWidth = 1.15;
      ctx.stroke();
      ctx.restore();

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [collapsed, getRadarState, isMobile, radarNodes, reducedMotion, size]);

  const activeMeta = useMemo(() => {
    const id = hoveredId ?? trackedStationId;
    if (!id) return null;
    return stations.find((s) => s.id === id) ?? null;
  }, [hoveredId, stations, trackedStationId]);

  const trackedMeta = useMemo(() => {
    if (!trackedStationId) return null;
    return stations.find((s) => s.id === trackedStationId) ?? null;
  }, [stations, trackedStationId]);

  if (collapsed) {
    return (
      <div className="pointer-events-auto absolute top-[106px] right-3 z-30 sm:top-[94px] md:top-auto md:right-6 md:bottom-[68px]">
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          aria-label="Expand project radar"
          className="flex h-9 items-center gap-1.5 border border-[#22D3EE]/55 bg-[#060911]/90 px-2.5 font-mono-tabular text-[10px] font-bold tracking-[0.12em] text-[#22D3EE] uppercase transition-colors hover:border-[#FF0033] hover:text-[#FF2952]"
        >
          <Radar className="h-3.5 w-3.5" />
          <span>Radar</span>
        </button>
      </div>
    );
  }

  const rOuter = size * 0.5 - 4;

  return (
    <aside
      aria-label="Project radar navigation"
      className="pointer-events-auto absolute top-[106px] right-3 z-30 flex flex-col items-end gap-1.5 sm:top-[94px] md:top-auto md:right-6 md:bottom-[68px]"
    >
      {/* Compact tracked / hovered target readout above the radar on desktop, below on mobile */}
      {activeMeta && (
        <div className="order-2 w-[166px] border border-[#22D3EE]/55 bg-[#060911]/92 px-2.5 py-2 font-mono-tabular shadow-sm md:order-1 md:w-[192px]">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-[10px] tracking-[0.08em] text-[#22D3EE]">
                {activeMeta.sequence} · {visitedIds.has(activeMeta.id) ? 'Discovered' : 'Undiscovered'}
              </p>
              <p className="font-display truncate text-xs font-bold text-[#F2F3F7]">
                {activeMeta.shortTitle}
              </p>
            </div>
            {trackedMeta?.id === activeMeta.id && (
              <button
                type="button"
                onClick={() => onTrackStation(null)}
                aria-label="Clear radar target"
                className="flex h-5 w-5 shrink-0 items-center justify-center text-[#A3AEC4] transition-colors hover:text-[#FF2952]"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>

          {trackedMeta?.id === activeMeta.id && (
            <div className="mt-1.5 flex items-center justify-between gap-2 border-t border-[#22D3EE]/20 pt-1.5">
              <div className="flex items-center gap-1.5 text-[10px] text-[#F2F3F7]">
                <svg
                  ref={bearingElRef}
                  viewBox="0 0 12 12"
                  className="h-3 w-3 text-[#22D3EE]"
                  aria-hidden="true"
                >
                  <path d="M6 1L9.5 10L6 8L2.5 10Z" fill="currentColor" />
                </svg>
                <span ref={distElRef}>--m</span>
              </div>
              <button
                type="button"
                onClick={() => onFaceStation(activeMeta.id)}
                className="flex items-center gap-1 border border-[#22D3EE]/45 px-2 py-0.5 text-[10px] font-medium text-[#22D3EE] transition-colors hover:border-[#FF0033] hover:text-[#FF2952]"
              >
                <Compass className="h-2.5 w-2.5" />
                <span>Face</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Circular Radar Disc */}
      <div className="order-1 flex flex-col items-end gap-1 md:order-2">
        <div className="flex w-full items-center justify-between px-0.5 font-mono-tabular text-[9px] tracking-[0.12em] text-[#22D3EE]/85">
          <span>{RADAR_MAX_RANGE.toFixed(0)}m</span>
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            aria-label="Collapse project radar"
            className="flex h-4 w-4 items-center justify-center text-[#A3AEC4] transition-colors hover:text-[#22D3EE]"
          >
            <ChevronDown className="h-3 w-3" />
          </button>
        </div>

        <div
          className="relative rounded-full"
          style={{ width: size, height: size }}
        >
          <canvas
            ref={canvasRef}
            className="block rounded-full"
            style={{ width: size, height: size }}
            aria-hidden="true"
          />

          {/* Minimal cardinal edge labels */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1 left-1/2 -translate-x-1/2 font-mono-tabular text-[8px] font-bold text-[#22D3EE]/70"
          >
            N
          </span>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-1 left-1/2 -translate-x-1/2 font-mono-tabular text-[8px] text-[#22D3EE]/45"
          >
            S
          </span>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-1.5 -translate-y-1/2 font-mono-tabular text-[8px] text-[#22D3EE]/45"
          >
            W
          </span>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 right-1.5 -translate-y-1/2 font-mono-tabular text-[8px] text-[#22D3EE]/45"
          >
            E
          </span>

          {/* Accessible clickable marker hit-targets aligned with exact world coords */}
          {radarNodes.map((node) => {
            const left = size * 0.5 + node.nx * rOuter;
            const top = size * 0.5 + node.ny * rOuter;
            const isTracked = trackedStationId === node.meta.id;
            const isVisited = visitedIds.has(node.meta.id);
            return (
              <button
                key={node.meta.id}
                type="button"
                aria-label={`${isTracked ? 'Stop tracking' : 'Track'} ${node.meta.shortTitle} (${isVisited ? 'discovered' : 'undiscovered'})`}
                aria-pressed={isTracked}
                onMouseEnter={() => setHoveredId(node.meta.id)}
                onMouseLeave={() => setHoveredId((prev) => (prev === node.meta.id ? null : prev))}
                onFocus={() => setHoveredId(node.meta.id)}
                onBlur={() => setHoveredId((prev) => (prev === node.meta.id ? null : prev))}
                onClick={() => onTrackStation(isTracked ? null : node.meta.id)}
                className="absolute h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full bg-transparent focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[#22D3EE]"
                style={{ left, top }}
              />
            );
          })}
        </div>
      </div>
    </aside>
  );
}
