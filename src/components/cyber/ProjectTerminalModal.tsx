import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, ExternalLink, Github, Lock, X } from 'lucide-react';
import { PROJECTS, type ProjectRecord } from '../../data/projects';
import { renderProjectPlateCanvas } from '../../scene/projectPlateCanvas';
import { ArchitectureDiagram } from '../ArchitectureDiagram';
import { ProjectTechVisualization } from './visualizations/ProjectTechVisualizations';

interface ProjectTerminalModalProps {
  project: ProjectRecord;
  onClose: () => void;
  onNavigate: (slug: string) => void;
}

const sectionReveal = {
  hidden: { opacity: 0, y: 12 },
  visible: (step: number) => ({
    opacity: 1,
    y: 0,
    transition: {
      delay: 0.08 + step * 0.055,
      duration: 0.34,
      ease: [0.16, 1, 0.3, 1] as [number, number, number, number],
    },
  }),
};

export function ProjectTerminalModal({
  project,
  onClose,
  onNavigate,
}: ProjectTerminalModalProps) {
  const plateUrl = useMemo(
    () => renderProjectPlateCanvas(project, { width: 1280, height: 720 }).toDataURL('image/webp', 0.88),
    [project],
  );
  const [isClosing, setIsClosing] = useState(false);

  const idx = PROJECTS.findIndex((p) => p.slug === project.slug);
  const prevProj = PROJECTS[(idx - 1 + PROJECTS.length) % PROJECTS.length];
  const nextProj = PROJECTS[(idx + 1) % PROJECTS.length];

  const handleClose = () => {
    if (isClosing) return;
    setIsClosing(true);
    window.setTimeout(() => {
      onClose();
    }, 150);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isClosing, onClose]);

  const accentPalette = ['#22D3EE', '#A855F7', '#FF0033', '#34D399', '#F59E0B'];
  const accent = accentPalette[idx % accentPalette.length];

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-labelledby="terminal-project-title"
      initial={{ opacity: 0 }}
      animate={{ opacity: isClosing ? 0 : 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.24 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#04030A]/86 p-3 sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <motion.div
        key={project.slug}
        initial={{ opacity: 0, y: 26, scale: 0.94, clipPath: 'inset(18% 0% 18% 0%)' }}
        animate={
          isClosing
            ? {
                opacity: [1, 0.85, 0],
                scaleY: [1, 0.08, 0.01],
                scaleX: [1, 1.04, 0.65],
                x: [0, -6, 6, 0],
              }
            : { opacity: 1, y: 0, scale: 1, clipPath: 'inset(0% 0% 0% 0%)' }
        }
        exit={{
          opacity: 0,
          scaleY: 0.04,
          scaleX: 0.72,
          transition: { duration: 0.2, ease: [0.4, 0, 1, 1] },
        }}
        transition={
          isClosing
            ? { duration: 0.22, ease: [0.4, 0, 1, 1] }
            : { duration: 0.38, ease: [0.16, 1, 0.3, 1] }
        }
        className="cyber-scroll relative flex max-h-[90dvh] w-full max-w-5xl flex-col overflow-hidden border bg-[#090814]"
        style={{
          borderColor: accent,
          boxShadow: `0 0 42px ${accent}38, inset 0 0 28px ${accent}14`,
        }}
      >
        {/* Materialize horizontal scanning laser bar */}
        <div
          aria-hidden="true"
          className="holo-scan-line pointer-events-none absolute inset-x-0 top-0 z-20 h-14"
          style={{
            background: `linear-gradient(to bottom, transparent, ${accent}22, ${accent}99, transparent)`,
          }}
        />

        {/* Animated holographic corner brackets */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 z-20 h-4 w-4 border-l-2 border-t-2"
          style={{ borderColor: accent }}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-0 top-0 z-20 h-4 w-4 border-r-2 border-t-2"
          style={{ borderColor: accent }}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-0 z-20 h-4 w-4 border-b-2 border-l-2"
          style={{ borderColor: accent }}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 right-0 z-20 h-4 w-4 border-b-2 border-r-2"
          style={{ borderColor: accent }}
        />

        {/* Top Terminal Bar */}
        <div
          className="flex shrink-0 items-center justify-between gap-4 border-b px-5 py-3.5"
          style={{ borderColor: `${accent}44`, backgroundColor: '#0D0B1B' }}
        >
          <div className="flex min-w-0 items-center gap-3">
            <motion.span
              initial={{ scale: 0.7, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.08, duration: 0.25 }}
              className="shrink-0 px-2.5 py-1 font-cyber text-xs font-extrabold text-[#07060D]"
              style={{ backgroundColor: accent }}
            >
              {project.sequence}
            </motion.span>
            <p className="truncate font-mono-tabular text-xs tracking-[0.12em] text-[#CBD5E1] uppercase">
              {project.content.category} · {project.content.year}
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close project terminal"
            className="flex h-9 w-9 shrink-0 items-center justify-center border border-[#FF0033]/50 text-[#FF0033] transition-colors hover:bg-[#FF0033] hover:text-[#07060D]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Case Study Content */}
        <div className="cyber-scroll flex-1 overflow-y-auto px-5 py-6 sm:px-8 sm:py-7">
          {/* Header Split: Title & Actions */}
          <motion.div
            custom={0}
            initial="hidden"
            animate="visible"
            variants={sectionReveal}
            className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between"
          >
            <div>
              <h2
                id="terminal-project-title"
                className="font-cyber text-[clamp(1.7rem,4vw,2.7rem)] leading-[1.02] font-bold tracking-[0.02em] text-white"
                style={{ textShadow: `0 0 22px ${accent}66` }}
              >
                {project.content.title}
              </h2>
              <p className="mt-2.5 max-w-2xl text-sm leading-[1.65] text-[#CBD5E1]">
                {project.content.tagline}
              </p>
            </div>

            {/* Verified External Action Links */}
            <div className="flex shrink-0 flex-wrap items-center gap-2.5">
              {project.links.liveUrl && (
                <a
                  href={project.links.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[40px] items-center gap-2 px-4 py-2 font-display text-xs font-bold tracking-[0.1em] text-[#07060D] uppercase transition-opacity hover:opacity-90"
                  style={{ backgroundColor: accent }}
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Live Demo
                </a>
              )}
              {project.links.repoUrl ? (
                <a
                  href={project.links.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[40px] items-center gap-2 border border-white/25 px-4 py-2 font-display text-xs font-bold tracking-[0.1em] text-white uppercase transition-colors hover:border-[#22D3EE] hover:text-[#22D3EE]"
                >
                  <Github className="h-3.5 w-3.5" />
                  GitHub Repo
                </a>
              ) : (
                <span className="inline-flex min-h-[40px] items-center gap-2 border border-white/15 px-4 py-2 font-mono-tabular text-xs text-[#94A3B8]">
                  <Lock className="h-3.5 w-3.5" />
                  Private Repository
                </span>
              )}
            </div>
          </motion.div>

          {/* High-Res Project Visual Plate */}
          <motion.div
            custom={1}
            initial="hidden"
            animate="visible"
            variants={sectionReveal}
            className="mt-6 overflow-hidden border bg-[#06050D]"
            style={{ borderColor: `${accent}44` }}
          >
            <img
              src={plateUrl}
              alt={`${project.content.title} architectural system plate`}
              className="aspect-video w-full object-cover"
            />
            <p className="border-t border-white/10 px-4 py-2 font-mono-tabular text-[11px] text-[#94A3B8]">
              {project.content.plateCaption}
            </p>
          </motion.div>

          {/* Interactive Live Technical Demonstration */}
          <motion.div
            custom={2}
            initial="hidden"
            animate="visible"
            variants={sectionReveal}
            className="mt-7"
          >
            <h3
              className="font-mono-tabular mb-3 text-xs font-bold tracking-[0.14em] uppercase"
              style={{ color: accent }}
            >
              Interactive Technical Demonstration
            </h3>
            <ProjectTechVisualization project={project} accentHex={accent} />
          </motion.div>

          {/* Key Verified Metrics Strip */}
          <motion.div
            custom={3}
            initial="hidden"
            animate="visible"
            variants={sectionReveal}
            className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3"
          >
            {project.caseStudy.keyMetrics.map((m) => (
              <div
                key={m.label}
                className="border border-white/10 bg-[#0F0D1D] p-3.5"
              >
                <p className="font-mono-tabular text-[10px] tracking-[0.1em] text-[#94A3B8] uppercase">
                  {m.label}
                </p>
                <p
                  className={`font-display mt-1 text-lg font-bold ${
                    m.pendingAudit ? 'text-[#FBBF24]' : 'text-white'
                  }`}
                >
                  {m.value}
                </p>
                {m.note && (
                  <p className="mt-1 text-[11px] leading-[1.4] text-[#94A3B8]">
                    {m.note}
                  </p>
                )}
              </div>
            ))}
          </motion.div>

          {/* Overview & Problem/Solution */}
          <motion.div
            custom={3}
            initial="hidden"
            animate="visible"
            variants={sectionReveal}
            className="mt-7 grid grid-cols-1 gap-6 md:grid-cols-2"
          >
            <div>
              <h3 className="font-mono-tabular text-xs font-bold tracking-[0.14em] uppercase" style={{ color: accent }}>
                System Overview
              </h3>
              <p className="mt-2 text-sm leading-[1.7] text-[#CBD5E1]">
                {project.caseStudy.overview}
              </p>
            </div>
            <div className="space-y-4">
              <div>
                <h3 className="font-mono-tabular text-xs font-bold tracking-[0.14em] text-[#FF2952] uppercase">
                  Problem
                </h3>
                <p className="mt-1.5 text-sm leading-[1.65] text-[#CBD5E1]">
                  {project.caseStudy.problemStatement}
                </p>
              </div>
              <div>
                <h3 className="font-mono-tabular text-xs font-bold tracking-[0.14em] text-[#22D3EE] uppercase">
                  Solution
                </h3>
                <p className="mt-1.5 text-sm leading-[1.65] text-[#CBD5E1]">
                  {project.caseStudy.solutionStatement}
                </p>
              </div>
            </div>
          </motion.div>

          {/* Technology Stack */}
          <motion.div
            custom={4}
            initial="hidden"
            animate="visible"
            variants={sectionReveal}
            className="mt-7 border-t border-white/10 pt-5"
          >
            <h3 className="font-mono-tabular text-xs font-bold tracking-[0.14em] text-[#94A3B8] uppercase">
              Verified Technology Stack
            </h3>
            <p className="mt-2 text-sm leading-[1.7] text-[#E2E8F0]">
              {project.tech.stack.join(' · ')}
            </p>
          </motion.div>

          {/* Interactive Architecture Flow Diagram */}
          <motion.div
            custom={5}
            initial="hidden"
            animate="visible"
            variants={sectionReveal}
            className="mt-7 border-t border-white/10 pt-5"
          >
            <h3 className="font-mono-tabular mb-3 text-xs font-bold tracking-[0.14em] uppercase" style={{ color: accent }}>
              Architecture Flow
            </h3>
            <ArchitectureDiagram
              nodes={project.caseStudy.architectureNodes}
              edges={project.caseStudy.architectureEdges}
              accentHex={accent}
              secondaryHex={project.media.secondaryHex}
              disclaimer={project.caseStudy.architectureDisclaimer}
              projectTitle={project.content.title}
            />
          </motion.div>

          {/* Engineering Challenges */}
          {project.caseStudy.challenges.length > 0 && (
            <motion.div
              custom={6}
              initial="hidden"
              animate="visible"
              variants={sectionReveal}
              className="mt-7 grid grid-cols-1 gap-4 border-t border-white/10 pt-5 md:grid-cols-2"
            >
              {project.caseStudy.challenges.map((ch) => (
                <div key={ch.title} className="border border-white/10 bg-[#0D0B1A] p-4">
                  <h4 className="font-display text-sm font-bold text-white">{ch.title}</h4>
                  <p className="mt-1.5 text-xs leading-[1.6] text-[#94A3B8]">{ch.context}</p>
                  <p className="mt-2 text-xs leading-[1.6] text-[#CBD5E1]">
                    <span className="font-mono-tabular mr-1.5 text-[#22D3EE]">Decision:</span>
                    {ch.decision}
                  </p>
                </div>
              ))}
            </motion.div>
          )}

          {/* Honest Verification & Limitations Note */}
          {project.caseStudy.limitations.length > 0 && (
            <motion.div
              custom={7}
              initial="hidden"
              animate="visible"
              variants={sectionReveal}
              className="mt-6 border border-[#FBBF24]/25 bg-[#191408]/40 p-4"
            >
              <p className="font-mono-tabular text-[10px] font-bold tracking-[0.14em] text-[#FBBF24] uppercase">
                Transparency & Limitations
              </p>
              <ul className="mt-2 space-y-1.5 text-xs leading-[1.55] text-[#E2E8F0]">
                {project.caseStudy.limitations.map((lim) => (
                  <li key={lim}>— {lim}</li>
                ))}
              </ul>
            </motion.div>
          )}
        </div>

        {/* Bottom Station Switcher Bar */}
        <div
          className="flex shrink-0 items-center justify-between border-t px-5 py-3"
          style={{ borderColor: `${accent}44`, backgroundColor: '#0D0B1B' }}
        >
          <button
            type="button"
            onClick={() => onNavigate(prevProj.slug)}
            className="inline-flex min-h-[38px] items-center gap-2 font-display text-xs font-bold tracking-[0.08em] text-[#CBD5E1] uppercase hover:text-[#22D3EE]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">{prevProj.sequence} {prevProj.content.shortTitle}</span>
            <span className="sm:hidden">Prev</span>
          </button>

          <span className="font-mono-tabular text-[11px] text-[#94A3B8]">
            Station {project.sequence} / 05 · ESC to return
          </span>

          <button
            type="button"
            onClick={() => onNavigate(nextProj.slug)}
            className="inline-flex min-h-[38px] items-center gap-2 font-display text-xs font-bold tracking-[0.08em] text-[#CBD5E1] uppercase hover:text-[#22D3EE]"
          >
            <span className="hidden sm:inline">{nextProj.sequence} {nextProj.content.shortTitle}</span>
            <span className="sm:hidden">Next</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
