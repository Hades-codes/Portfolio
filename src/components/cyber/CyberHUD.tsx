import { AnimatePresence, motion } from 'framer-motion';
import { Terminal } from 'lucide-react';
import type { NavMode, PhaseMode, VirtualInputState } from '../../scene/cyberCity/CyberCityEngine';
import type { StationMeta } from '../../scene/cyberCity/cyberStations';
import { PROJECTS } from '../../data/projects';
import { ProjectRadar, type RadarTelemetry } from './ProjectRadar';
import { AudioControl } from './AudioControl';

export interface ToastNotice {
  id: number;
  kicker: string;
  title: string;
  subtitle?: string;
}

interface CyberHUDProps {
  loadProgress: number;
  isLoaded: boolean;
  phase: PhaseMode;
  navMode: NavMode;
  nearbyStation: StationMeta | null;
  visitedCount: number;
  visitedIds: ReadonlySet<string>;
  totalStations: number;
  activeProjectId: string | null;
  trackedStationId: string | null;
  getRadarState: () => RadarTelemetry;
  audioEnabled: boolean;
  audioVolume: number;
  ambientEnabled: boolean;
  toast: ToastNotice | null;
  unlockBanner?: { id: number; sequence: string; title: string; isComplete?: boolean } | null;
  modalOpen: boolean;
  onSkipIntro: () => void;
  onChangeNav: (mode: NavMode) => void;
  contactOpen: boolean;
  onOpenContact: () => void;
  onSelectProjectStation: (id: string, openModal?: boolean) => void;
  onTrackStation: (stationId: string | null) => void;
  onFaceStation: (stationId: string) => void;
  onInteractNearby: () => void;
  onToggleAudio: () => void;
  onChangeVolume: (next: number) => void;
  onToggleAmbient: () => void;
  onVirtualInput: (partial: Partial<VirtualInputState>) => void;
  onJump: () => void;
  onOpenTerminal: () => void;
  onDismissToast: () => void;
}

export function CyberHUD({
  loadProgress,
  isLoaded,
  phase,
  navMode,
  nearbyStation,
  visitedCount,
  visitedIds,
  totalStations,
  activeProjectId,
  trackedStationId,
  getRadarState,
  audioEnabled,
  audioVolume,
  ambientEnabled,
  toast,
  unlockBanner,
  modalOpen,
  onSkipIntro,
  onChangeNav,
  contactOpen,
  onOpenContact,
  onSelectProjectStation,
  onTrackStation,
  onFaceStation,
  onInteractNearby,
  onToggleAudio,
  onChangeVolume,
  onToggleAmbient,
  onVirtualInput,
  onJump,
  onOpenTerminal,
  onDismissToast,
}: CyberHUDProps) {
  const showPlayControls = isLoaded && phase === 'active' && !modalOpen;

  const bindHold = (key: keyof Omit<VirtualInputState, 'jump'>) => ({
    onPointerDown: () => onVirtualInput({ [key]: true }),
    onPointerUp: () => onVirtualInput({ [key]: false }),
    onPointerLeave: () => onVirtualInput({ [key]: false }),
    onPointerCancel: () => onVirtualInput({ [key]: false }),
  });

  return (
    <div className="pointer-events-none fixed inset-0 z-20 select-none overflow-hidden">
      {/* Subtle full-viewport CRT horizontal scanline layer */}
      <div className="crt-scanlines pointer-events-none absolute inset-0 z-10" aria-hidden="true" />

      {/* LOADING SCREEN (atmospheric neon intro sequence with percentage & skip) */}
      <AnimatePresence>
        {!isLoaded && (
          <motion.div
            key="cyber-loader"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-auto absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#07060D] px-6"
          >
            <div className="w-full max-w-md text-center">
              <p className="font-mono-tabular text-[11px] tracking-[0.28em] text-[#FF0033] uppercase">
                Booting Digital City
              </p>
              <h1 className="font-cyber hud-red-glow mt-3 text-[clamp(2.4rem,8vw,4.2rem)] leading-none font-extrabold tracking-[0.06em] text-[#FF0033]">
                VINEET © 26’
              </h1>
              <p className="font-mono-tabular mt-3 text-xs tracking-[0.18em] text-[#22D3EE] uppercase">
                Full-Stack · Real-Time AI · ML Systems
              </p>

              {/* Percentage counter & progress bar */}
              <div className="mt-10 flex items-baseline justify-between font-mono-tabular text-xs text-[#FF0033]">
                <span>LOADING WORLD</span>
                <span className="text-lg font-bold">{Math.min(100, Math.round(loadProgress))}%</span>
              </div>
              <div className="relative mt-2 h-[6px] w-full overflow-hidden border border-[#FF0033]/50 bg-[#14050B]">
                <div
                  className="h-full bg-[#FF0033] transition-[width] duration-200"
                  style={{ width: `${Math.min(100, loadProgress)}%` }}
                />
                <div className="cyber-sweep pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/50 to-transparent" />
              </div>

              <p className="font-mono-tabular mt-5 text-[11px] text-[#A3AEC4]">
                Use WASD / Arrows to walk · Mouse drag to look · E to inspect
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* CINEMATIC GAME OPENING (letterbox bars, delayed title reveal & Skip / Enter City) */}
      <AnimatePresence>
        {isLoaded && phase === 'intro' && (
          <motion.div
            key="intro-cinema-frame"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-none absolute inset-0 z-30 flex flex-col justify-between"
          >
            {/* Top cinema letterbox bar */}
            <motion.div
              initial={{ y: '-100%' }}
              animate={{ y: '0%' }}
              exit={{ y: '-100%' }}
              transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
              className="flex h-[clamp(30px,5.5vh,50px)] w-full items-center justify-between border-b border-[#FF0033]/25 bg-[#04030A]/92 px-5 md:px-7"
            >
              <span className="font-mono-tabular text-[10px] tracking-[0.26em] text-[#FF0033]/85 uppercase">
                Sector 01 · Awakening
              </span>
              <span className="font-mono-tabular hidden text-[10px] tracking-[0.24em] text-[#22D3EE]/80 uppercase sm:inline">
                Interactive 3D Portfolio
              </span>
            </motion.div>

            {/* Bottom reveal title + action pill + bottom letterbox bar */}
            <div className="flex flex-col items-center">
              {/* Delayed title lockup rises gently as camera pulls back to reveal the city */}
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                transition={{ delay: 2.35, duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
                className="mb-4 text-center"
              >
                <p className="font-mono-tabular text-[10px] tracking-[0.34em] text-[#22D3EE] uppercase">
                  Full-Stack · Real-Time AI · ML Systems
                </p>
                <h2 className="font-cyber hud-red-glow mt-1 text-[clamp(1.75rem,5.4vw,3.15rem)] leading-none font-extrabold tracking-[0.08em] text-[#FF0033]">
                  VINEET © 26’
                </h2>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                transition={{ delay: 0.45, duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className="pointer-events-auto mb-3 flex flex-col items-center gap-2 px-4"
              >
                <button
                  type="button"
                  onClick={onSkipIntro}
                  className="hud-red-box-glow min-h-[40px] rounded-full bg-[#FF0033] px-9 py-2 font-display text-xs font-bold tracking-[0.2em] text-[#07060D] uppercase transition-transform hover:scale-105 active:scale-95 sm:text-sm"
                >
                  Enter City
                </button>
                <p className="font-mono-tabular text-[10px] tracking-[0.18em] text-[#E2E8F0]/75 uppercase">
                  WASD / Arrows to walk · Skip anytime
                </p>
              </motion.div>

              <motion.div
                initial={{ y: '100%' }}
                animate={{ y: '0%' }}
                exit={{ y: '100%' }}
                transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                className="h-[clamp(22px,4.2vh,38px)] w-full border-t border-[#FF0033]/25 bg-[#04030A]/92"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* TOP-LEFT BRAND LOCKUP (bright red SAMSY-inspired typography) */}
      {isLoaded && phase === 'active' && (
        <header className="pointer-events-none absolute inset-x-0 top-0 z-30 flex flex-wrap items-start justify-between gap-4 px-5 pt-4 md:px-7 md:pt-5">
          {/* Left: Wordmark + role */}
          <div className="pointer-events-auto">
            <button
              type="button"
              onClick={() => onChangeNav('explore')}
              className="group text-left"
              aria-label="Return to Explore mode"
            >
              <span className="font-display hud-red-glow block text-[clamp(1.6rem,3.4vw,2.65rem)] leading-[0.9] font-bold tracking-[-0.02em] text-[#FF0033]">
                VINEET <sup className="text-[0.42em] align-super">©</sup> 26’
              </span>
            </button>
            <p className="font-display mt-1.5 hidden text-[11px] leading-[1.35] font-semibold tracking-[0.06em] text-[#FF0033] uppercase sm:block">
              Full-Stack & AI Engineer
              <br />
              VIT Pune · B.Tech IT
            </p>
            <p className="font-mono-tabular mt-1.5 hidden text-[10px] tracking-[0.12em] text-[#22D3EE] uppercase sm:block">
              Discovered {visitedCount}/{totalStations}
            </p>
          </div>

          {/* Center: Minimal Floating Mode Nav — EXPLORE | WORKS | ABOUT | CONTACT */}
          <nav
            aria-label="World navigation"
            className="pointer-events-auto mx-auto flex items-center gap-1.5 sm:gap-4 md:mx-0 md:absolute md:left-1/2 md:top-5 md:-translate-x-1/2"
          >
            {(['explore', 'works', 'about'] as NavMode[]).map((mode) => {
              const active = navMode === mode && !contactOpen;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onChangeNav(mode)}
                  aria-current={active ? 'page' : undefined}
                  className={`min-h-[36px] whitespace-nowrap rounded-full px-3 py-1.5 font-display text-[11px] font-bold tracking-[0.12em] uppercase transition-all sm:min-h-[38px] sm:px-5 sm:text-sm sm:tracking-[0.14em] ${
                    active
                      ? 'hud-red-box-glow bg-[#FF0033] text-[#07060D]'
                      : 'text-[#FF0033] hud-red-glow hover:bg-[#FF0033]/15'
                  }`}
                >
                  {mode}
                </button>
              );
            })}
            <button
              type="button"
              onClick={onOpenContact}
              aria-current={contactOpen ? 'page' : undefined}
              className={`min-h-[36px] whitespace-nowrap rounded-full px-3 py-1.5 font-display text-[11px] font-bold tracking-[0.12em] uppercase transition-all sm:min-h-[38px] sm:px-5 sm:text-sm sm:tracking-[0.14em] ${
                contactOpen
                  ? 'hud-cyan-box-glow bg-[#22D3EE] text-[#07060D]'
                  : 'text-[#22D3EE] hover:bg-[#22D3EE]/15'
              }`}
            >
              Contact
            </button>
          </nav>

          {/* Right slot reserved for Quest / Discovery Toast */}
          <div className="hidden w-[250px] justify-end lg:flex" />
        </header>
      )}

      {/* TOP-RIGHT QUEST / DISCOVERY TOAST (matches SAMSY Screenshot 2) */}
      <AnimatePresence>
        {toast && isLoaded && (
          <motion.button
            key={toast.id}
            type="button"
            onClick={onDismissToast}
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 24 }}
            transition={{ duration: 0.28 }}
            className="pointer-events-auto absolute top-20 right-5 z-40 flex items-center gap-3 rounded-lg border border-[#FF0033] bg-[#0B0409]/92 px-3 py-2.5 text-left hud-red-box-glow md:top-5 md:right-7"
            aria-label="Dismiss notification"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-[#FF0033] font-cyber text-lg font-extrabold text-[#07060D]">
              ▲
            </span>
            <span className="pr-1">
              <span className="font-mono-tabular block bg-[#FF0033] px-1.5 py-0.5 text-[10px] font-bold tracking-[0.08em] text-[#07060D] uppercase">
                {toast.kicker}
              </span>
              <span className="font-display mt-1 block text-sm font-bold tracking-[0.06em] text-[#FF0033] uppercase">
                {toast.title}
              </span>
            </span>
          </motion.button>
        )}
      </AnimatePresence>

      {/* BRIEF ACCESS-GRANTED ARTIFACT UNLOCK OVERLAY (non-blocking) */}
      <AnimatePresence>
        {unlockBanner && isLoaded && (
          <motion.div
            key={`unlock-${unlockBanner.id}`}
            initial={{ opacity: 0, y: -18, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.96 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-none absolute inset-x-0 top-20 z-50 flex justify-center px-4 md:top-20"
            aria-live="polite"
          >
            <div className="hud-cyan-box-glow border border-[#22D3EE] bg-[#06111B]/92 px-5 py-2.5 text-center font-mono-tabular">
              <p className="text-[10px] font-bold tracking-[0.26em] text-[#22D3EE] uppercase">
                {unlockBanner.isComplete ? 'All Artifacts Unlocked · Access Granted' : `Access Granted · Node ${unlockBanner.sequence}`}
              </p>
              <p className="font-display mt-0.5 text-sm font-bold tracking-[0.08em] text-white uppercase">
                {unlockBanner.title}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* MID-LEFT INTERACTIVE RED CONTROL PAD (Desktop clickable + Mobile touch controls) */}
      {showPlayControls && (
        <div className="pointer-events-auto absolute bottom-20 left-4 z-30 flex touch-none select-none flex-col gap-3 sm:bottom-auto sm:left-6 sm:top-[38%]">
          <div className="flex items-center gap-3">
            <div className="grid grid-cols-3 gap-1">
              <div />
              <button
                type="button"
                aria-label="Move forward"
                {...bindHold('forward')}
                className="flex h-9 w-9 items-center justify-center rounded-md bg-[#FF0033] text-xs font-bold text-[#07060D] transition-transform active:scale-90 sm:h-7 sm:w-7"
              >
                ▲
              </button>
              <div />
              <button
                type="button"
                aria-label="Move left"
                {...bindHold('left')}
                className="flex h-9 w-9 items-center justify-center rounded-md bg-[#FF0033] text-xs font-bold text-[#07060D] transition-transform active:scale-90 sm:h-7 sm:w-7"
              >
                ◄
              </button>
              <button
                type="button"
                aria-label="Move backward"
                {...bindHold('backward')}
                className="flex h-9 w-9 items-center justify-center rounded-md bg-[#FF0033] text-xs font-bold text-[#07060D] transition-transform active:scale-90 sm:h-7 sm:w-7"
              >
                ▼
              </button>
              <button
                type="button"
                aria-label="Move right"
                {...bindHold('right')}
                className="flex h-9 w-9 items-center justify-center rounded-md bg-[#FF0033] text-xs font-bold text-[#07060D] transition-transform active:scale-90 sm:h-7 sm:w-7"
              >
                ►
              </button>
            </div>
            <span className="font-display hidden text-[11px] font-bold tracking-[0.14em] text-[#FF0033] uppercase sm:inline hud-red-glow">
              Control
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onJump}
              onPointerDown={() => onVirtualInput({ jump: true })}
              onPointerUp={() => onVirtualInput({ jump: false })}
              onPointerLeave={() => onVirtualInput({ jump: false })}
              className="min-h-[36px] rounded-md bg-[#FF0033] px-5 py-1 font-display text-xs font-bold tracking-[0.14em] text-[#07060D] uppercase transition-transform active:scale-95 sm:min-h-[28px]"
            >
              Space
            </button>
            <span className="font-display hidden text-[11px] font-bold tracking-[0.14em] text-[#FF0033] uppercase sm:inline hud-red-glow">
              Jump
            </span>
          </div>
        </div>
      )}

      {/* PROXIMITY INTERACTION PROMPT — reveals project info when approaching portal */}
      <AnimatePresence>
        {showPlayControls && nearbyStation && navMode === 'explore' && (
          <motion.div
            key={nearbyStation.id}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.22 }}
            className="pointer-events-auto absolute inset-x-0 bottom-7 z-30 flex justify-center px-4"
          >
            <button
              type="button"
              onClick={onInteractNearby}
              className="hud-cyan-box-glow flex min-h-[48px] items-center gap-3.5 rounded-full border border-[#22D3EE] bg-[#07060D]/92 px-5 py-2 text-left transition-transform hover:scale-105 active:scale-95"
            >
              <span className="shrink-0 rounded bg-[#22D3EE] px-2.5 py-1 font-mono-tabular text-xs font-bold text-[#07060D]">
                E
              </span>
              <span className="flex flex-col leading-tight">
                <span className="font-mono-tabular text-[10px] tracking-[0.14em] text-[#22D3EE]/90 uppercase">
                  {nearbyStation.sequence} · {nearbyStation.category}
                </span>
                <span className="font-display text-sm font-bold tracking-[0.08em] text-white uppercase">
                  Open {nearbyStation.shortTitle}
                </span>
              </span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* WORKS QUICK-FLY BAR (shown cleanly at bottom only when WORKS mode is active) */}
      <AnimatePresence>
        {showPlayControls && navMode === 'works' && (
          <motion.div
            key="works-bar"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.24 }}
            className="pointer-events-auto absolute inset-x-0 bottom-5 z-30 flex justify-center px-4"
          >
            <div className="flex max-w-full items-center gap-1.5 overflow-x-auto rounded-full border border-[#FF0033]/60 bg-[#09060E]/92 p-1.5 hud-red-box-glow">
              {PROJECTS.map((proj) => {
                const selected = activeProjectId === proj.slug;
                return (
                  <button
                    key={proj.slug}
                    type="button"
                    onClick={() => onSelectProjectStation(proj.slug, true)}
                    className={`min-h-[38px] whitespace-nowrap rounded-full px-3.5 py-1.5 font-display text-xs font-bold tracking-[0.08em] uppercase transition-colors ${
                      selected
                        ? 'bg-[#FF0033] text-[#07060D]'
                        : 'text-[#F2F3F7] hover:bg-[#FF0033]/20 hover:text-[#FF2952]'
                    }`}
                  >
                    <span className="font-mono-tabular mr-1.5 opacity-80">{proj.sequence}</span>
                    {proj.content.shortTitle}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ABOUT QUICK-OPEN BUTTON (shown cleanly when framing About Shrine) */}
      <AnimatePresence>
        {showPlayControls && navMode === 'about' && (
          <motion.div
            key="about-bar"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            className="pointer-events-auto absolute inset-x-0 bottom-6 z-30 flex justify-center px-4"
          >
            <button
              type="button"
              onClick={() => onSelectProjectStation('about', true)}
              className="hud-red-box-glow min-h-[44px] rounded-full bg-[#FF0033] px-7 py-2 font-display text-sm font-bold tracking-[0.12em] text-[#07060D] uppercase transition-transform hover:scale-105"
            >
              Open Dossier & Resume
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* BOTTOM-RIGHT TERMINAL + AUDIO MUTE CORNER CONTROLS */}
      {isLoaded && (
        <div className="pointer-events-auto absolute right-0 bottom-0 z-30 flex items-end gap-2">
          {!modalOpen && (
            <button
              type="button"
              onClick={onOpenTerminal}
              aria-label="Open interactive terminal (press slash key)"
              className="mb-2 flex h-9 items-center gap-1.5 border border-[#22D3EE]/55 bg-[#07060D]/90 px-2.5 font-mono-tabular text-[10px] font-bold tracking-[0.12em] text-[#22D3EE] uppercase transition-colors hover:border-[#FF0033] hover:text-[#FF2952]"
            >
              <Terminal className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Shell</span>
              <span className="border border-[#22D3EE]/40 px-1 text-[9px]">/</span>
            </button>
          )}
          <AudioControl
            audioEnabled={audioEnabled}
            volume={audioVolume}
            ambientEnabled={ambientEnabled}
            onToggleAudio={onToggleAudio}
            onChangeVolume={onChangeVolume}
            onToggleAmbient={onToggleAmbient}
          />
        </div>
      )}

      {/* Interactive circular project radar HUD (bottom-right desktop, top-right mobile) */}
      {showPlayControls && (
        <ProjectRadar
          getRadarState={getRadarState}
          visitedIds={visitedIds}
          trackedStationId={trackedStationId}
          onTrackStation={onTrackStation}
          onFaceStation={onFaceStation}
        />
      )}

      {/* Quiet bottom-left control hint on desktop */}
      {showPlayControls && (
        <p className="font-mono-tabular pointer-events-none absolute bottom-3 left-6 z-20 hidden text-[10px] tracking-[0.12em] text-[#FF2952]/80 uppercase md:block">
          Drag mouse to orbit · Scroll to zoom · Press E to inspect · Press / for terminal
        </p>
      )}
    </div>
  );
}
