import { useCallback, useEffect, useRef, useState } from 'react';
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
import { ProjectTerminalModal } from './components/cyber/ProjectTerminalModal';
import { AboutHoloModal } from './components/cyber/AboutHoloModal';
import { WebGLFallback } from './components/cyber/WebGLFallback';

const TOTAL_STATIONS = 6;

function parseRouteProject(pathname: string): string | null {
  const m = pathname.match(/^\/works\/([^/]+)\/?$/);
  return m ? decodeURIComponent(m[1]) : null;
}

export function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<CyberCityEngine | null>(null);
  const toastTimerRef = useRef<number | null>(null);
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
  const [visitedCount, setVisitedCount] = useState(0);
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [toast, setToast] = useState<ToastNotice | null>(null);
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
      uiAudio.playDiscovery();
      pushToast(`DISCOVERY ${count}/${TOTAL_STATIONS}`, title);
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
    uiAudio.playTransition(-1);
    setActiveProject(null);
    setAboutOpen(false);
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
          window.setTimeout(() => setIsLoaded(true), 320);
        },
        onNearbyStation: (st) => setNearbyStation(st),
        onSelectStation: (st) => openStationMeta(st),
        onTutorialComplete: () => {
          setPhase('active');
          pushToast('SYSTEM READY', 'TUTORIAL COMPLETED!');
        },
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
      uiAudio.dispose();
    };
    // Intentionally initialize once to keep WebGL context stable
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep engine informed when any modal blocks player movement
  useEffect(() => {
    engineRef.current?.setModalOpen(Boolean(activeProject) || aboutOpen);
  }, [activeProject, aboutOpen]);

  // Browser back/forward support for /works/:slug
  useEffect(() => {
    const onPop = () => {
      const slug = parseRouteProject(window.location.pathname);
      if (slug) {
        const proj = getProjectBySlug(slug);
        if (proj) {
          setAboutOpen(false);
          setActiveProject(proj);
          return;
        }
      }
      setActiveProject(null);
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

  const handleVirtualInput = useCallback((partial: Partial<VirtualInputState>) => {
    engineRef.current?.setVirtualInput(partial);
  }, []);

  const handleJump = useCallback(() => {
    uiAudio.playJump();
    engineRef.current?.triggerJump();
  }, []);

  const modalOpen = Boolean(activeProject) || aboutOpen;

  return (
    <MotionConfig reducedMotion="user">
      <main className="relative h-dvh w-screen overflow-hidden bg-[#07060D]">
        {/* Full-Viewport Interactive 3D Cyberpunk World */}
        {webglFailed ? (
          <WebGLFallback
            onSelectProject={openProjectBySlug}
            onOpenAbout={() => setAboutOpen(true)}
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
            totalStations={TOTAL_STATIONS}
            activeProjectId={activeProject?.slug ?? null}
            audioEnabled={audioEnabled}
            toast={toast}
            modalOpen={modalOpen}
            onSkipIntro={handleSkipIntro}
            onChangeNav={handleChangeNav}
            onSelectProjectStation={handleSelectStation}
            onInteractNearby={handleInteractNearby}
            onToggleAudio={handleToggleAudio}
            onVirtualInput={handleVirtualInput}
            onJump={handleJump}
            onDismissToast={() => setToast(null)}
          />
        )}

        {/* Holographic Project Case Study Modal */}
        <AnimatePresence>
          {activeProject && (
            <ProjectTerminalModal
              project={activeProject}
              onClose={closeModals}
              onNavigate={openProjectBySlug}
            />
          )}
        </AnimatePresence>

        {/* Holographic About & Experience Exhibition Modal */}
        <AnimatePresence>
          {aboutOpen && <AboutHoloModal onClose={closeModals} />}
        </AnimatePresence>
      </main>
    </MotionConfig>
  );
}
export default App;
