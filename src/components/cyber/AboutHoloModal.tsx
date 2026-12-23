import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Download, ExternalLink, Github, Linkedin, Mail, Phone, X } from 'lucide-react';
import {
  ABOUT_CONTENT,
  EDUCATION_INFO,
  PHILOSOPHY_PILLARS,
} from '../../data/profile';
import { DEVELOPER_PROFILE } from '../../data/projects';
import { ABOUT_PORTRAIT_URL } from '../../scene/cyberCity/cyberStations';
import { SkillsConstellation } from './SkillsConstellation';
import { ExperienceTimeline } from './ExperienceTimeline';

interface AboutHoloModalProps {
  onClose: () => void;
  onOpenContact?: () => void;
}

type DossierSection = 'profile' | 'skills' | 'timeline';

export function AboutHoloModal({ onClose, onOpenContact }: AboutHoloModalProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const profileRef = useRef<HTMLElement | null>(null);
  const skillsRef = useRef<HTMLElement | null>(null);
  const timelineRef = useRef<HTMLElement | null>(null);

  const [activeSection, setActiveSection] = useState<DossierSection>('profile');
  const [portraitTilt, setPortraitTilt] = useState({ rx: 0, ry: 0, glowX: 50, glowY: 40 });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const jumpTo = (sec: DossierSection) => {
    setActiveSection(sec);
    const map = { profile: profileRef, skills: skillsRef, timeline: timelineRef };
    map[sec].current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // Track active section while scrolling smoothly inside the dossier
  const handleScroll = () => {
    const scroller = scrollRef.current;
    if (!scroller) return;
    const top = scroller.scrollTop + 140;
    const timelineTop = timelineRef.current?.offsetTop ?? Infinity;
    const skillsTop = skillsRef.current?.offsetTop ?? Infinity;
    if (top >= timelineTop) setActiveSection('timeline');
    else if (top >= skillsTop) setActiveSection('skills');
    else setActiveSection('profile');
  };

  const handlePortraitMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    setPortraitTilt({
      rx: (0.5 - ny) * 10,
      ry: (nx - 0.5) * 10,
      glowX: nx * 100,
      glowY: ny * 100,
    });
  };

  const resetPortraitTilt = () => {
    setPortraitTilt({ rx: 0, ry: 0, glowX: 50, glowY: 40 });
  };

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-labelledby="about-holo-title"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#04030A]/86 p-2.5 sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.965 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 10, scale: 0.975 }}
        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
        className="relative flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden border border-[#FF0033]/85 bg-[#090814] hud-red-box-glow"
      >
        {/* Holographic materialize scanline sweep on open */}
        <div
          aria-hidden="true"
          className="holo-scan-line pointer-events-none absolute inset-x-0 top-0 z-30 h-16 bg-gradient-to-b from-transparent via-[#22D3EE]/35 to-transparent"
        />

        {/* Crisp corner reticles */}
        <span aria-hidden="true" className="pointer-events-none absolute top-0 left-0 z-20 h-3 w-3 border-t-2 border-l-2 border-[#22D3EE]" />
        <span aria-hidden="true" className="pointer-events-none absolute top-0 right-0 z-20 h-3 w-3 border-t-2 border-r-2 border-[#22D3EE]" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-0 left-0 z-20 h-3 w-3 border-b-2 border-l-2 border-[#22D3EE]" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-0 right-0 z-20 h-3 w-3 border-b-2 border-r-2 border-[#22D3EE]" />

        {/* Header bar + quick section jump tabs */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-[#FF0033]/40 bg-[#120612] px-4 py-3 sm:px-6">
          <div className="flex items-center gap-4">
            <p className="font-mono-tabular whitespace-nowrap text-xs font-bold tracking-[0.14em] text-[#FF0033] uppercase">
              06 · Profile Dossier
            </p>
            <nav aria-label="About sections" className="hidden items-center gap-1 sm:flex">
              {(
                [
                  { id: 'profile', label: 'Identity' },
                  { id: 'skills', label: 'Skills 3D' },
                  { id: 'timeline', label: 'Timeline' },
                ] as const
              ).map((tab) => {
                const active = activeSection === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => jumpTo(tab.id)}
                    className={`whitespace-nowrap px-3 py-1 font-mono-tabular text-[11px] font-medium transition-colors ${
                      active
                        ? 'bg-[#22D3EE]/18 text-[#22D3EE]'
                        : 'text-[#A3AEC4] hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </nav>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close About dossier"
            className="flex h-9 w-9 shrink-0 items-center justify-center border border-[#FF0033]/50 text-[#FF0033] transition-colors hover:bg-[#FF0033] hover:text-[#07060D]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div
          ref={scrollRef}
          onScroll={handleScroll}
          className="cyber-scroll relative flex-1 overflow-y-auto px-4 py-6 sm:px-8 sm:py-7"
        >
          {/* 01. HOLOGRAPHIC PROFILE & IDENTITY */}
          <section ref={profileRef} className="scroll-mt-6">
            <div className="grid grid-cols-1 gap-7 md:grid-cols-12 md:items-start">
              {/* Interactive holographic portrait frame */}
              <div className="md:col-span-4" style={{ perspective: '900px' }}>
                <motion.div
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                  onPointerMove={handlePortraitMove}
                  onPointerLeave={resetPortraitTilt}
                  style={{
                    transform: `rotateX(${portraitTilt.rx}deg) rotateY(${portraitTilt.ry}deg)`,
                    transition: 'transform 160ms cubic-bezier(0.16, 1, 0.3, 1)',
                  }}
                  className="group relative overflow-hidden border border-[#22D3EE]/60 bg-[#0A0814]"
                >
                  <img
                    src={ABOUT_PORTRAIT_URL}
                    alt="Vineet Vivekanand Wathurkar — personal monochrome portrait"
                    width={1024}
                    height={1535}
                    className="aspect-[3/4] w-full object-cover object-[50%_40%] transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  {/* Subtle pointer-reactive sheen */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-200 group-hover:opacity-100"
                    style={{
                      background: `radial-gradient(circle at ${portraitTilt.glowX}% ${portraitTilt.glowY}%, rgba(34,211,238,0.22), transparent 55%)`,
                    }}
                  />
                  <div
                    aria-hidden="true"
                    className="crt-scanlines pointer-events-none absolute inset-0 opacity-30"
                  />
                  <div className="border-t border-[#22D3EE]/35 bg-[#060912]/92 px-3 py-2 font-mono-tabular text-[10px] text-[#CBD5E1]">
                    <span className="text-[#22D3EE]">{DEVELOPER_PROFILE.location}</span>
                    <span aria-hidden="true" className="mx-1.5 text-white/30">·</span>
                    <span>{EDUCATION_INFO.dates}</span>
                  </div>
                </motion.div>
              </div>

              {/* Animated heading, bio & verified links */}
              <div className="md:col-span-8">
                <motion.p
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: 0.05 }}
                  className="font-mono-tabular text-[11px] tracking-[0.14em] text-[#22D3EE] uppercase"
                >
                  {ABOUT_CONTENT.kicker}
                </motion.p>

                <motion.h2
                  id="about-holo-title"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.38, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
                  className="font-cyber hud-red-glow mt-1.5 text-[clamp(1.55rem,3.4vw,2.45rem)] leading-[1.08] font-bold text-[#FF0033]"
                  style={{ textWrap: 'balance' }}
                >
                  {DEVELOPER_PROFILE.name}
                </motion.h2>

                <motion.p
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.34, delay: 0.16 }}
                  className="mt-2 font-mono-tabular text-xs leading-[1.5] text-[#22D3EE]"
                >
                  {EDUCATION_INFO.degree} · {EDUCATION_INFO.institution} ({EDUCATION_INFO.dates}) · {EDUCATION_INFO.scoreLabel} {EDUCATION_INFO.scoreValue}
                </motion.p>

                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.36, delay: 0.22 }}
                  className="mt-4 space-y-3"
                >
                  <p className="text-sm leading-[1.7] text-[#E2E8F0]">{ABOUT_CONTENT.lead}</p>
                  <p className="text-sm leading-[1.7] text-[#94A3B8]">{ABOUT_CONTENT.paragraphs[0]}</p>
                </motion.div>

                {/* Verified Actions */}
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.34, delay: 0.28 }}
                  className="mt-6 flex flex-wrap gap-2.5"
                >
                  <a
                    href={DEVELOPER_PROFILE.resumeUrl}
                    download="Vineet_Wathurkar_Resume.pdf"
                    className="hud-red-box-glow inline-flex min-h-[40px] items-center gap-2 bg-[#FF0033] px-4 py-2 font-display text-xs font-bold tracking-[0.1em] text-[#07060D] uppercase transition-colors hover:bg-[#FF2952]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download Resume
                  </a>
                  <a
                    href={DEVELOPER_PROFILE.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] items-center gap-2 border border-white/25 px-4 py-2 font-display text-xs font-bold tracking-[0.08em] text-white uppercase transition-colors hover:border-[#22D3EE] hover:text-[#22D3EE]"
                  >
                    <Github className="h-3.5 w-3.5" />
                    GitHub
                  </a>
                  <a
                    href={DEVELOPER_PROFILE.linkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] items-center gap-2 border border-white/25 px-4 py-2 font-display text-xs font-bold tracking-[0.08em] text-white uppercase transition-colors hover:border-[#22D3EE] hover:text-[#22D3EE]"
                  >
                    <Linkedin className="h-3.5 w-3.5" />
                    LinkedIn
                  </a>
                  <a
                    href={DEVELOPER_PROFILE.leetcodeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] items-center gap-2 border border-white/25 px-4 py-2 font-display text-xs font-bold tracking-[0.08em] text-white uppercase transition-colors hover:border-[#22D3EE] hover:text-[#22D3EE]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    LeetCode
                  </a>
                </motion.div>

                <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#CBD5E1]">
                  <a href="mailto:vineetwathurkar8483@gmail.com" className="inline-flex items-center gap-1.5 transition-colors hover:text-[#22D3EE]">
                    <Mail className="h-3.5 w-3.5 text-[#FF0033]" />
                    vineetwathurkar8483@gmail.com
                  </a>
                  <a href={`tel:${DEVELOPER_PROFILE.phone}`} className="inline-flex items-center gap-1.5 font-mono-tabular transition-colors hover:text-[#22D3EE]">
                    <Phone className="h-3.5 w-3.5 text-[#FF0033]" />
                    {DEVELOPER_PROFILE.phone}
                  </a>
                  {onOpenContact && (
                    <button
                      type="button"
                      onClick={onOpenContact}
                      className="font-mono-tabular text-[11px] font-bold text-[#22D3EE] underline underline-offset-4 transition-colors hover:text-[#FF2952]"
                    >
                      Open Contact Terminal
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Staggered Technical Identity Panels */}
            <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {ABOUT_CONTENT.narrativeMeta.map((meta, idx) => (
                <motion.div
                  key={meta.label}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: 0.24 + idx * 0.06 }}
                  className="border border-white/10 bg-[#0D0B1D] p-4"
                >
                  <p className="font-mono-tabular text-[10px] font-bold tracking-[0.1em] text-[#FF2952] uppercase">
                    {meta.label}
                  </p>
                  <p className="mt-1.5 text-xs leading-[1.6] text-[#CBD5E1]">{meta.value}</p>
                </motion.div>
              ))}
            </div>

            {/* Engineering Philosophy Principles */}
            <div className="mt-6 grid grid-cols-1 gap-4 border-t border-white/10 pt-5 md:grid-cols-3">
              {PHILOSOPHY_PILLARS.map((pillar) => (
                <div key={pillar.index}>
                  <p className="font-mono-tabular text-[10px] text-[#22D3EE]">{pillar.index}</p>
                  <h3 className="font-display mt-1 text-sm font-bold text-white">{pillar.title}</h3>
                  <p className="mt-1 text-xs leading-[1.55] text-[#94A3B8]">{pillar.description}</p>
                </div>
              ))}
            </div>
          </section>

          {/* 02. INTERACTIVE 3D SKILLS CONSTELLATION */}
          <section ref={skillsRef} className="mt-10 scroll-mt-6 border-t border-white/10 pt-7">
            <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h3 className="font-cyber text-base font-bold tracking-[0.06em] text-[#22D3EE] uppercase sm:text-lg">
                  Skills Constellation
                </h3>
                <p className="mt-1 text-xs text-[#94A3B8]">
                  Every node maps directly to technologies verified across Vineet’s resume, internship, and GitHub repositories.
                </p>
              </div>
            </div>
            <SkillsConstellation />
          </section>

          {/* 03. INTERACTIVE EXPERIENCE & MILESTONE TIMELINE */}
          <section ref={timelineRef} className="mt-10 scroll-mt-6 border-t border-white/10 pt-7 pb-2">
            <div className="mb-5">
              <h3 className="font-cyber text-base font-bold tracking-[0.06em] text-[#FF2952] uppercase sm:text-lg">
                Experience & Milestones
              </h3>
              <p className="mt-1 text-xs text-[#94A3B8]">
                Click any milestone node to expand verified responsibilities, technologies, and credentials.
              </p>
            </div>
            <ExperienceTimeline />
          </section>
        </div>
      </motion.div>
    </motion.div>
  );
}
