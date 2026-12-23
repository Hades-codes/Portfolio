import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig } from 'framer-motion';
import { getProjectBySlug, type ProjectRecord } from './data/projects';
import { uiAudio } from './audio/uiAudio';
import {
  CyberCityEngine,
  type NavMode,
  type PhaseMode,
  type VirtualInputState,
} from './scene/cyberCity/CyberCityEngine';
import type { StationMeta } from './scene/cyberCity/cyberStations';
import { CyberHUD, type ToastNotice } from './components/cyber/CyberHUD';
import type { RadarTelemetry } from './components/cyber/ProjectRadar';
import { WebGLFallback } from './components/cyber/WebGLFallback';

const ProjectTerminalModal = lazy(() =>
  import('./components/cyber/ProjectTerminalModal').then((m) => ({
    default: m.ProjectTerminalModal,
  })),
);
const AboutHoloModal = lazy(() =>
  import('./components/cyber/AboutHoloModal').then((m) => ({ default: m.AboutHoloModal })),
);
const ContactTerminalModal = lazy(() =>
  import('./components/cyber/ContactTerminalModal').then((m) => ({
    default: m.ContactTerminalModal,
  })),
);
const HackerTerminal = lazy(() =>
  import('./components/cyber/HackerTerminal').then((m) => ({ default: m.HackerTerminal })),
);

const TOTAL_STATIONS = 6;

function parseRouteProject(pathname: string): string | null {
  const m = pathname.match(/^\/works\/([^/]+)\/?$/);
  return m ? decodeURIComponent(m[1]) : null;
}

export function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<CyberCityEngine | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const unlockTimerRef = useRef<number | null>(null);
  const readyTimerRef = useRef<number | null>(null);
  const toastSeqRef = useRef(0);
  const visitedRef = useRef<Set<string>>(new Set());

  const [loadProgress, setLoadProgress] = useState(8);
  const [isLoaded, setIsLoaded] = useState(false);
  const [phase, setPhase] = useState<PhaseMode>('intro');
  const [navMode, setNavMode] = useState<NavMode>('explore');
  const [nearbyStation, setNearbyStation] = useState<StationMeta | null>(null);
  const [activeProject, setActiveProject] = useState<ProjectRecord | null>(() => {
    if (typeof window === 'undefined') return null;
    const slug = parseRouteProject(window.location.pathname);
    return slug ? getProjectBySlug(slug) ?? null : null;
  });
  const [aboutOpen, setAboutOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [terminalOpen, setTerminalOpen] = useState(false);
  const [visitedCount, setVisitedCount] = useState(0);
  const [visitedIds, setVisitedIds] = useState<ReadonlySet<string>>(() => new Set());
  const [trackedStationId, setTrackedStationId] = useState<string | null>(null);
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [audioVolume, setAudioVolume] = useState(() => uiAudio.getVolume());
  const [ambientEnabled, setAmbientEnabled] = useState(() => uiAudio.isAmbientEnabled());
  const [toast, setToast] = useState<ToastNotice | null>(null);
  const [unlockBanner, setUnlockBanner] = useState<{
    id: number;
    sequence: string;
    title: string;
    isComplete?: boolean;
  } | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  const pushToast = useCallback((kicker: string, title: string) => {
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastSeqRef.current += 1;
    setToast({ id: toastSeqRef.current, kicker, title });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 4200);
  }, []);

  const recordDiscovery = useCallback(
    (id: string, title: string) => {
      if (visitedRef.current.has(id)) return;
      visitedRef.current.add(id);
      const count = visitedRef.current.size;
      setVisitedCount(count);
      setVisitedIds(new Set(visitedRef.current));
      uiAudio.playDiscovery();
      pushToast(`DISCOVERY ${count}/${TOTAL_STATIONS}`, title);

      const seq = id === 'about' ? '06' : getProjectBySlug(id)?.sequence ?? `0${count}`;
      if (unlockTimerRef.current !== null) window.clearTimeout(unlockTimerRef.current);
      setUnlockBanner({
        id: Date.now(),
        sequence: seq,
        title,
        isComplete: count >= TOTAL_STATIONS,
      });
      unlockTimerRef.current = window.setTimeout(() => {
        setUnlockBanner(null);
        unlockTimerRef.current = null;
      }, 2400);
    },
    [pushToast],
  );

  const openStationMeta = useCallback(
    (station: StationMeta) => {
      uiAudio.playTransition(1);
      recordDiscovery(station.id, station.shortTitle);
      if (station.kind === 'about') {
        setActiveProject(null);
        setAboutOpen(true);
        window.history.pushState({}, '', '/');
      } else if (station.project) {
        setAboutOpen(false);
        setActiveProject(station.project);
        window.history.pushState({}, '', `/works/${station.project.slug}`);
      }
    },
    [recordDiscovery],
  );

  const openProjectBySlug = useCallback(
    (slug: string) => {
      const proj = getProjectBySlug(slug);
      if (!proj) return;
      uiAudio.playTransition(1);
      recordDiscovery(proj.slug, proj.content.shortTitle);
      setAboutOpen(false);
      setActiveProject(proj);
      engineRef.current?.focusOnStation(proj.slug, false);
      engineRef.current?.enterFocusForStation(proj.slug);
      engineRef.current?.markVisited(proj.slug);
      window.history.pushState({}, '', `/works/${proj.slug}`);
    },
    [recordDiscovery],
  );

  const closeModals = useCallback(() => {
    uiAudio.playModalClose();
    setActiveProject(null);
    setAboutOpen(false);
    setContactOpen(false);
    setTerminalOpen(false);
    engineRef.current?.exitFocus();
    if (window.location.pathname !== '/') {
      window.history.pushState({}, '', '/');
    }
  }, []);

  // Mount full-viewport 3D cyberpunk city engine once
  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    let engine: CyberCityEngine | null = null;
    try {
      engine = new CyberCityEngine(el, {
        onLoadProgress: (pct) => setLoadProgress(pct),
        onReady: () => {
          if (readyTimerRef.current !== null) window.clearTimeout(readyTimerRef.current);
          readyTimerRef.current = window.setTimeout(() => {
            readyTimerRef.current = null;
            setIsLoaded(true);
            engineRef.current?.startIntro();
          }, 320);
        },
        onNearbyStation: (st) => {
          setNearbyStation((prev) => {
            if (st && prev?.id !== st.id) uiAudio.playHoloActivate();
            return st;
          });
        },
        onSelectStation: (st) => openStationMeta(st),
        onTutorialComplete: () => {
          setPhase('active');
          pushToast('SYSTEM READY', 'TUTORIAL COMPLETED!');
        },
        onTrackedStationChange: (id) => setTrackedStationId(id),
        onContextLost: () => setWebglFailed(true),
        onContextRestored: () => setWebglFailed(false),
      });
      engineRef.current = engine;

      // If opened directly via /works/:slug deep link, skip intro cleanly
      if (parseRouteProject(window.location.pathname)) {
        engine.skipIntro();
        setPhase('active');
      }
    } catch {
      setWebglFailed(true);
      setIsLoaded(true);
    }

    return () => {
      engine?.dispose();
      engineRef.current = null;
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
      if (unlockTimerRef.current !== null) window.clearTimeout(unlockTimerRef.current);
      if (readyTimerRef.current !== null) window.clearTimeout(readyTimerRef.current);
      uiAudio.dispose();
    };
    // Intentionally initialize once to keep WebGL context stable
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep engine informed when any modal or terminal blocks player movement
  useEffect(() => {
    engineRef.current?.setModalOpen(
      Boolean(activeProject) || aboutOpen || contactOpen || terminalOpen,
    );
  }, [activeProject, aboutOpen, contactOpen, terminalOpen]);

  // Global "/" shortcut to open the futuristic hacker terminal (never hijacks inputs)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      e.preventDefault();
      if (!terminalOpen) {
        uiAudio.playModalOpen();
        setActiveProject(null);
        setAboutOpen(false);
        setContactOpen(false);
        setPhase('active');
        engineRef.current?.skipIntro();
        setTerminalOpen(true);
        if (window.location.pathname !== '/') {
          window.history.pushState({}, '', '/');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [terminalOpen]);

  // Browser back/forward support for /works/:slug
  useEffect(() => {
    const onPop = () => {
      const slug = parseRouteProject(window.location.pathname);
      if (slug) {
        const proj = getProjectBySlug(slug);
        if (proj) {
          setAboutOpen(false);
          setContactOpen(false);
          setTerminalOpen(false);
          setActiveProject(proj);
          engineRef.current?.enterFocusForStation(proj.slug);
          return;
        }
      }
      setActiveProject(null);
      setContactOpen(false);
      engineRef.current?.exitFocus();
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const handleSkipIntro = useCallback(() => {
    uiAudio.playTick();
    engineRef.current?.skipIntro();
    setPhase('active');
  }, []);

  const handleChangeNav = useCallback(
    (mode: NavMode) => {
      uiAudio.playTick();
      setActiveProject(null);
      setAboutOpen(false);
      setContactOpen(false);
      setNavMode(mode);
      setPhase('active');
      engineRef.current?.setNavMode(mode);
      if (window.location.pathname !== '/') {
        window.history.pushState({}, '', '/');
      }
    },
    [],
  );

  const handleSelectStation = useCallback(
    (id: string, openModal = false) => {
      uiAudio.playTick();
      if (id === 'about') {
        engineRef.current?.focusOnStation('about', false);
        engineRef.current?.markVisited('about');
        recordDiscovery('about', 'About');
        if (openModal) {
          setActiveProject(null);
          setAboutOpen(true);
        }
      } else {
        openProjectBySlug(id);
      }
    },
    [openProjectBySlug, recordDiscovery],
  );

  const handleInteractNearby = useCallback(() => {
    uiAudio.playTick();
    engineRef.current?.interactWithNearby();
  }, []);

  const handleToggleAudio = useCallback(() => {
    const next = !audioEnabled;
    const ok = uiAudio.setEnabled(next);
    setAudioEnabled(ok);
  }, [audioEnabled]);

  const handleChangeVolume = useCallback((next: number) => {
    setAudioVolume(next);
    uiAudio.setVolume(next);
  }, []);

  const handleToggleAmbient = useCallback(() => {
    setAmbientEnabled((prev) => {
      const next = !prev;
      uiAudio.setAmbientEnabled(next);
      return next;
    });
  }, []);

  const handleVirtualInput = useCallback((partial: Partial<VirtualInputState>) => {
    engineRef.current?.setVirtualInput(partial);
  }, []);

  const handleJump = useCallback(() => {
    uiAudio.playJump();
    engineRef.current?.triggerJump();
  }, []);

  const handleOpenTerminal = useCallback(() => {
    uiAudio.playModalOpen();
    setActiveProject(null);
    setAboutOpen(false);
    setContactOpen(false);
    setPhase('active');
    engineRef.current?.skipIntro();
    setTerminalOpen(true);
  }, []);

  const handleOpenAboutFromTerminal = useCallback(() => {
    uiAudio.playModalOpen();
    setActiveProject(null);
    setAboutOpen(true);
    setPhase('active');
    engineRef.current?.focusOnStation('about', false);
    engineRef.current?.markVisited('about');
    recordDiscovery('about', 'About');
  }, [recordDiscovery]);

  const handleTriggerGlitch = useCallback((strength?: number) => {
    engineRef.current?.triggerGlitch(strength);
  }, []);

  const getRadarState = useCallback((): RadarTelemetry => {
    if (engineRef.current) return engineRef.current.getRadarState();
    return { x: 0, z: 10.6, playerYaw: Math.PI, camYaw: 0, nearbyId: null };
  }, []);

  const handleTrackStation = useCallback((stationId: string | null) => {
    uiAudio.playTick();
    setTrackedStationId(stationId);
    engineRef.current?.setTrackedStation(stationId);
  }, []);

  const handleFaceStation = useCallback((stationId: string) => {
    uiAudio.playTick();
    engineRef.current?.faceStation(stationId);
  }, []);

  const handleOpenContact = useCallback(() => {
    uiAudio.playModalOpen();
    setActiveProject(null);
    setAboutOpen(false);
    setTerminalOpen(false);
    setContactOpen(true);
    setPhase('active');
  }, []);

  const modalOpen = Boolean(activeProject) || aboutOpen || contactOpen || terminalOpen;

  return (
    <MotionConfig reducedMotion="user">
      <main className="relative h-dvh w-screen overflow-hidden bg-[#07060D]">
        {/* Full-Viewport Interactive 3D Cyberpunk World */}
        {webglFailed ? (
          <WebGLFallback
            onSelectProject={openProjectBySlug}
            onOpenAbout={() => setAboutOpen(true)}
            onOpenContact={handleOpenContact}
          />
        ) : (
          <div
            ref={mountRef}
            className="h-full w-full cursor-grab active:cursor-grabbing"
            aria-label="Interactive 3D cyberpunk digital city"
          />
        )}

        {/* Retro-Futuristic Bright Red Game HUD Overlay */}
        {!webglFailed && (
          <CyberHUD
            loadProgress={loadProgress}
            isLoaded={isLoaded}
            phase={phase}
            navMode={navMode}
            nearbyStation={nearbyStation}
            visitedCount={visitedCount}
            visitedIds={visitedIds}
            totalStations={TOTAL_STATIONS}
            activeProjectId={activeProject?.slug ?? null}
            trackedStationId={trackedStationId}
            getRadarState={getRadarState}
            audioEnabled={audioEnabled}
            audioVolume={audioVolume}
            ambientEnabled={ambientEnabled}
            toast={toast}
            unlockBanner={unlockBanner}
            modalOpen={modalOpen}
            onSkipIntro={handleSkipIntro}
            onChangeNav={handleChangeNav}
            contactOpen={contactOpen}
            onOpenContact={handleOpenContact}
            onSelectProjectStation={handleSelectStation}
            onTrackStation={handleTrackStation}
            onFaceStation={handleFaceStation}
            onInteractNearby={handleInteractNearby}
            onToggleAudio={handleToggleAudio}
            onChangeVolume={handleChangeVolume}
            onToggleAmbient={handleToggleAmbient}
            onVirtualInput={handleVirtualInput}
            onJump={handleJump}
            onOpenTerminal={handleOpenTerminal}
            onDismissToast={() => setToast(null)}
          />
        )}

        {/* Lazy-loaded interactive modals & terminals */}
        <Suspense fallback={null}>
          <AnimatePresence>
            {activeProject && (
              <ProjectTerminalModal
                project={activeProject}
                onClose={closeModals}
                onNavigate={openProjectBySlug}
              />
            )}
          </AnimatePresence>

          <AnimatePresence>
            {aboutOpen && (
              <AboutHoloModal onClose={closeModals} onOpenContact={handleOpenContact} />
            )}
          </AnimatePresence>

          <AnimatePresence>
            {contactOpen && <ContactTerminalModal onClose={closeModals} />}
          </AnimatePresence>

          <AnimatePresence>
            {terminalOpen && (
              <HackerTerminal
                onClose={(silent) => {
                  if (!silent) uiAudio.playModalClose();
                  setTerminalOpen(false);
                }}
                onOpenProject={(slug) => {
                  setPhase('active');
                  openProjectBySlug(slug);
                }}
                onOpenAbout={handleOpenAboutFromTerminal}
                onOpenContact={handleOpenContact}
                onNavigateMode={handleChangeNav}
                onTriggerGlitch={handleTriggerGlitch}
              />
            )}
          </AnimatePresence>
        </Suspense>
      </main>
    </MotionConfig>
  );
}
export default App;
