import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { Download, ExternalLink, Github, Linkedin, Mail, Phone, X } from 'lucide-react';
import {
  ABOUT_CONTENT,
  CAPABILITY_GROUPS,
  CERTIFICATIONS,
  EDUCATION_INFO,
  EXPERIENCE_ENTRIES,
  EXTRACURRICULARS,
} from '../../data/profile';
import { DEVELOPER_PROFILE } from '../../data/projects';
import { ABOUT_PORTRAIT_URL } from '../../scene/cyberCity/cyberStations';

interface AboutHoloModalProps {
  onClose: () => void;
}

export function AboutHoloModal({ onClose }: AboutHoloModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-labelledby="about-holo-title"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#04030A]/86 p-3 sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 12, scale: 0.98 }}
        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        className="relative flex max-h-[90dvh] w-full max-w-5xl flex-col overflow-hidden border border-[#FF0033] bg-[#090814] hud-red-box-glow"
      >
        {/* Top bar */}
        <div className="flex shrink-0 items-center justify-between border-b border-[#FF0033]/40 bg-[#120612] px-5 py-3.5">
          <p className="font-mono-tabular text-xs font-bold tracking-[0.14em] text-[#FF0033] uppercase">
            06 · Profile Dossier · {DEVELOPER_PROFILE.location}
          </p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close About dossier"
            className="flex h-9 w-9 items-center justify-center border border-[#FF0033]/50 text-[#FF0033] transition-colors hover:bg-[#FF0033] hover:text-[#07060D]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Content */}
        <div className="cyber-scroll flex-1 overflow-y-auto px-5 py-6 sm:px-8 sm:py-7">
          {/* Portrait + Identity Split */}
          <div className="grid grid-cols-1 gap-7 md:grid-cols-12 md:items-start">
            <div className="overflow-hidden border border-[#22D3EE]/60 bg-[#0A0814] md:col-span-4">
              <img
                src={ABOUT_PORTRAIT_URL}
                alt="Vineet Vivekanand Wathurkar — personal monochrome portrait"
                width={1024}
                height={1535}
                className="aspect-[3/4] w-full object-cover object-[50%_40%]"
              />
            </div>

            <div className="md:col-span-8">
              <h2
                id="about-holo-title"
                className="font-cyber hud-red-glow text-[clamp(1.6rem,3.6vw,2.45rem)] leading-[1.08] font-bold text-[#FF0033]"
              >
                {DEVELOPER_PROFILE.name}
              </h2>
              <p className="mt-2 font-mono-tabular text-xs tracking-[0.1em] text-[#22D3EE] uppercase">
                {EDUCATION_INFO.degree} · {EDUCATION_INFO.institution} ({EDUCATION_INFO.dates}) · {EDUCATION_INFO.scoreLabel} {EDUCATION_INFO.scoreValue}
              </p>
              <p className="mt-4 text-sm leading-[1.7] text-[#CBD5E1]">
                {ABOUT_CONTENT.lead}
              </p>
              <p className="mt-3 text-sm leading-[1.7] text-[#94A3B8]">
                {ABOUT_CONTENT.paragraphs[0]}
              </p>

              {/* Verified Profile Actions */}
              <div className="mt-6 flex flex-wrap gap-2.5">
                <a
                  href={DEVELOPER_PROFILE.resumeUrl}
                  download="Vineet_Wathurkar_Resume.pdf"
                  className="hud-red-box-glow inline-flex min-h-[40px] items-center gap-2 bg-[#FF0033] px-4 py-2 font-display text-xs font-bold tracking-[0.1em] text-[#07060D] uppercase hover:bg-[#FF2952]"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download Resume
                </a>
                <a
                  href={DEVELOPER_PROFILE.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[40px] items-center gap-2 border border-white/25 px-4 py-2 font-display text-xs font-bold tracking-[0.08em] text-white uppercase hover:border-[#22D3EE] hover:text-[#22D3EE]"
                >
                  <Github className="h-3.5 w-3.5" />
                  GitHub
                </a>
                <a
                  href={DEVELOPER_PROFILE.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[40px] items-center gap-2 border border-white/25 px-4 py-2 font-display text-xs font-bold tracking-[0.08em] text-white uppercase hover:border-[#22D3EE] hover:text-[#22D3EE]"
                >
                  <Linkedin className="h-3.5 w-3.5" />
                  LinkedIn
                </a>
                <a
                  href={DEVELOPER_PROFILE.leetcodeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[40px] items-center gap-2 border border-white/25 px-4 py-2 font-display text-xs font-bold tracking-[0.08em] text-white uppercase hover:border-[#22D3EE] hover:text-[#22D3EE]"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  LeetCode
                </a>
              </div>

              <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-[#CBD5E1]">
                <a href="mailto:vineetwathurkar8483@gmail.com" className="inline-flex items-center gap-1.5 hover:text-[#22D3EE]">
                  <Mail className="h-3.5 w-3.5 text-[#FF0033]" />
                  vineetwathurkar8483@gmail.com
                </a>
                <a href={`tel:${DEVELOPER_PROFILE.phone}`} className="inline-flex items-center gap-1.5 font-mono-tabular hover:text-[#22D3EE]">
                  <Phone className="h-3.5 w-3.5 text-[#FF0033]" />
                  {DEVELOPER_PROFILE.phone}
                </a>
              </div>
            </div>
          </div>

          {/* Experience */}
          <div className="mt-8 border-t border-white/10 pt-6">
            <h3 className="font-mono-tabular text-xs font-bold tracking-[0.14em] text-[#22D3EE] uppercase">
              Experience
            </h3>
            <div className="mt-4 space-y-5">
              {EXPERIENCE_ENTRIES.filter((e) => e.type === 'verified-internship').map((entry) => (
                <div key={entry.id} className="border border-white/12 bg-[#0D0B1D] p-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h4 className="font-display text-lg font-bold text-white">
                      {entry.role} — {entry.organization}
                    </h4>
                    <span className="font-mono-tabular text-xs text-[#FF2952]">
                      {entry.dates}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-[#CBD5E1]">{entry.summary}</p>
                  <ul className="mt-3 space-y-1.5 text-xs leading-[1.6] text-[#94A3B8]">
                    {entry.responsibilities.map((r) => (
                      <li key={r}>— {r}</li>
                    ))}
                  </ul>
                  <p className="mt-3 font-mono-tabular text-[11px] text-[#22D3EE]">
                    {entry.technologies.join(' · ')}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Technical Skills */}
          <div className="mt-8 border-t border-white/10 pt-6">
            <h3 className="font-mono-tabular text-xs font-bold tracking-[0.14em] text-[#22D3EE] uppercase">
              Verified Technical Skills
            </h3>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {CAPABILITY_GROUPS.map((group) => (
                <div key={group.id} className="border border-white/10 bg-[#0D0B1D] p-4">
                  <p className="font-mono-tabular text-[10px] tracking-[0.12em] text-[#FF2952] uppercase">
                    {group.category}
                  </p>
                  <p className="mt-2 text-xs leading-[1.65] text-[#E2E8F0]">
                    {group.items.map((it) => it.name).join(' · ')}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Certifications & Leadership */}
          <div className="mt-8 grid grid-cols-1 gap-4 border-t border-white/10 pt-6 sm:grid-cols-2">
            <div>
              <h3 className="font-mono-tabular text-xs font-bold tracking-[0.14em] text-[#FF2952] uppercase">
                Certifications
              </h3>
              <ul className="mt-3 space-y-2 text-xs text-[#CBD5E1]">
                {CERTIFICATIONS.map((c) => (
                  <li key={c.id}>
                    <strong className="text-white">{c.title}</strong> — {c.issuer}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="font-mono-tabular text-xs font-bold tracking-[0.14em] text-[#FF2952] uppercase">
                Leadership
              </h3>
              <ul className="mt-3 space-y-2 text-xs text-[#CBD5E1]">
                {EXTRACURRICULARS.map((ex) => (
                  <li key={ex.id}>
                    <strong className="text-white">{ex.role}</strong> — {ex.detail}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
