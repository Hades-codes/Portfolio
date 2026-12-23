import { ExternalLink } from 'lucide-react';
import { PROJECTS } from '../../data/projects';

interface WebGLFallbackProps {
  onSelectProject: (slug: string) => void;
  onOpenAbout: () => void;
  onOpenContact?: () => void;
}

export function WebGLFallback({ onSelectProject, onOpenAbout, onOpenContact }: WebGLFallbackProps) {
  return (
    <div className="cyber-scroll flex h-full w-full flex-col items-center justify-start overflow-y-auto bg-[#07060D] px-6 py-16 text-center">
      <p className="font-mono-tabular text-xs tracking-[0.2em] text-[#22D3EE] uppercase">
        WebGL Fallback Mode
      </p>
      <h1 className="font-cyber hud-red-glow mt-3 text-4xl font-bold text-[#FF0033]">
        VINEET © 26’
      </h1>
      <p className="mt-3 max-w-xl text-sm leading-[1.65] text-[#CBD5E1]">
        Hardware or browser WebGL rendering is unavailable on this device, so the 3D city is running in direct terminal access mode. Explore all five verified projects, profile dossier, and contact channels below.
      </p>

      <div className="mt-8 grid w-full max-w-3xl grid-cols-1 gap-3 text-left sm:grid-cols-2">
        {PROJECTS.map((proj) => (
          <button
            key={proj.slug}
            type="button"
            onClick={() => onSelectProject(proj.slug)}
            className="flex flex-col border border-[#FF0033]/40 bg-[#0D0B1B] p-4 text-left transition-colors hover:border-[#22D3EE]"
          >
            <span className="font-mono-tabular text-[11px] text-[#FF0033]">
              {proj.sequence} · {proj.content.category}
            </span>
            <span className="font-display mt-1 text-lg font-bold text-white">
              {proj.content.title}
            </span>
            <span className="mt-1.5 text-xs leading-[1.55] text-[#94A3B8]">
              {proj.content.tagline}
            </span>
            <span className="mt-3 inline-flex items-center gap-1 font-mono-tabular text-[11px] text-[#22D3EE]">
              Open Case Study <ExternalLink className="h-3 w-3" />
            </span>
          </button>
        ))}
        <button
          type="button"
          onClick={onOpenAbout}
          className="flex flex-col border border-[#22D3EE]/50 bg-[#0D0B1B] p-4 text-left transition-colors hover:bg-[#22D3EE]/10"
        >
          <span className="font-mono-tabular text-[11px] text-[#22D3EE]">06 · Dossier</span>
          <span className="font-display mt-1 text-lg font-bold text-white">
            About Vineet & Resume
          </span>
          <span className="mt-1.5 text-xs leading-[1.55] text-[#94A3B8]">
            VIT Pune (CGPA 8.41), MAA Meditation & Wellness Internship, skills constellation, timeline & PDF resume.
          </span>
        </button>
      </div>

      {onOpenContact && (
        <button
          type="button"
          onClick={onOpenContact}
          className="mt-6 min-h-[42px] border border-[#22D3EE]/60 bg-[#22D3EE]/12 px-6 py-2 font-mono-tabular text-xs font-bold tracking-[0.1em] text-[#22D3EE] uppercase transition-colors hover:bg-[#22D3EE] hover:text-[#07060D]"
        >
          Open Contact Terminal
        </button>
      )}
    </div>
  );
}
