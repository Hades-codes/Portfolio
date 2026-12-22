import { AnimatePresence, motion } from 'framer-motion';
import { Volume2, VolumeX } from 'lucide-react';
import type { NavMode, PhaseMode, VirtualInputState } from '../../scene/cyberCity/CyberCityEngine';
import type { StationMeta } from '../../scene/cyberCity/cyberStations';
import { PROJECTS } from '../../data/projects';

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
  totalStations: number;
  activeProjectId: string | null;
  audioEnabled: boolean;
  toast: ToastNotice | null;
  modalOpen: boolean;
  onSkipIntro: () => void;
  onChangeNav: (mode: NavMode) => void;
  onSelectProjectStation: (id: string, openModal?: boolean) => void;
  onInteractNearby: () => void;
  onToggleAudio: () => void;
  onVirtualInput: (partial: Partial<VirtualInputState>) => void;
  onJump: () => void;
  onDismissToast: () => void;
}

export function CyberHUD({
  loadProgress,
  isLoaded,
  phase,
  navMode,
  nearbyStation,
  visitedCount,
  totalStations,
  activeProjectId,
  audioEnabled,
  toast,
  modalOpen,
  onSkipIntro,
  onChangeNav,
  onSelectProjectStation,
  onInteractNearby,
  onToggleAudio,
  onVirtualInput,
  onJump,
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

      {/* INTRO SKIP PILL (matches SAMSY intro Screenshot 1) */}
      <AnimatePresence>
        {isLoaded && phase === 'intro' && (
          <motion.div
            key="intro-skip"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.35 }}
            className="pointer-events-auto absolute inset-x-0 bottom-5 z-30 flex flex-col items-center gap-3 px-4"
          >
            <p className="font-mono-tabular text-[11px] tracking-[0.16em] text-[#FF2952] uppercase hud-red-glow">
              Press any movement key or click skip to enter city
            </p>
            <button
              type="button"
              onClick={onSkipIntro}
              className="hud-red-box-glow min-h-[42px] rounded-full bg-[#FF0033] px-10 py-2 font-display text-sm font-bold tracking-[0.18em] text-[#07060D] uppercase transition-transform hover:scale-105 active:scale-95"
            >
              Skip
            </button>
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

          {/* Center: Minimal Floating Mode Nav — EXPLORE | WORKS | ABOUT */}
          <nav
            aria-label="World navigation"
            className="pointer-events-auto mx-auto flex items-center gap-2 sm:gap-5 md:mx-0 md:absolute md:left-1/2 md:top-5 md:-translate-x-1/2"
          >
            {(['explore', 'works', 'about'] as NavMode[]).map((mode) => {
              const active = navMode === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onChangeNav(mode)}
                  aria-current={active ? 'page' : undefined}
                  className={`min-h-[38px] whitespace-nowrap rounded-full px-5 py-1.5 font-display text-sm font-bold tracking-[0.14em] uppercase transition-all ${
                    active
                      ? 'hud-red-box-glow bg-[#FF0033] text-[#07060D]'
                      : 'text-[#FF0033] hud-red-glow hover:bg-[#FF0033]/15'
                  }`}
                >
                  {mode}
                </button>
              );
            })}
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

      {/* MID-LEFT INTERACTIVE RED CONTROL PAD (Desktop clickable + Mobile touch controls) */}
      {showPlayControls && (
        <div className="pointer-events-auto absolute bottom-20 left-4 z-30 flex flex-col gap-3 sm:bottom-auto sm:left-6 sm:top-[38%]">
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

      {/* PROXIMITY INTERACTION PROMPT (centered lower edge) */}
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
              className="hud-cyan-box-glow flex min-h-[44px] items-center gap-3 rounded-full border border-[#22D3EE] bg-[#07060D]/92 px-6 py-2 font-display text-sm font-bold tracking-[0.12em] text-[#22D3EE] uppercase transition-transform hover:scale-105 active:scale-95"
            >
              <span className="rounded bg-[#22D3EE] px-2 py-0.5 font-mono-tabular text-xs font-bold text-[#07060D]">
                E
              </span>
              <span>
                Open {nearbyStation.shortTitle}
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

      {/* BOTTOM-RIGHT AUDIO MUTE CORNER TAB (matches SAMSY corner button) */}
      {isLoaded && (
        <div className="pointer-events-auto absolute right-0 bottom-0 z-30">
          <button
            type="button"
            onClick={onToggleAudio}
            aria-label={audioEnabled ? 'Mute sound effects and ambient synth' : 'Enable sound effects and ambient synth'}
            aria-pressed={audioEnabled}
            className="flex h-12 w-12 items-center justify-center rounded-tl-xl bg-[#FF0033] text-[#07060D] transition-colors hover:bg-[#FF2952]"
          >
            {audioEnabled ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
          </button>
        </div>
      )}

      {/* Quiet bottom-left control hint on desktop */}
      {showPlayControls && (
        <p className="font-mono-tabular pointer-events-none absolute bottom-3 left-6 z-20 hidden text-[10px] tracking-[0.12em] text-[#FF2952]/80 uppercase md:block">
          Drag mouse to orbit · Scroll to zoom · Click any shrine or press E
        </p>
      )}
    </div>
  );
}
