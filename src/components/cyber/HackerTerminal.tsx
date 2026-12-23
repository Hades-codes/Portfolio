import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, Terminal, X } from 'lucide-react';
import {
  CAPABILITY_GROUPS,
  CERTIFICATIONS,
  EDUCATION_INFO,
  EXPERIENCE_ENTRIES,
} from '../../data/profile';
import { DEVELOPER_PROFILE, PROJECTS } from '../../data/projects';
import { uiAudio } from '../../audio/uiAudio';
import type { NavMode } from '../../scene/cyberCity/CyberCityEngine';

interface HackerTerminalProps {
  onClose: (silent?: boolean) => void;
  onOpenProject: (slug: string) => void;
  onOpenAbout: () => void;
  onOpenContact?: () => void;
  onNavigateMode: (mode: NavMode) => void;
  onTriggerGlitch: (strength?: number) => void;
}

interface TermLine {
  id: number;
  kind: 'cmd' | 'primary' | 'secondary' | 'muted' | 'error' | 'granted' | 'link' | 'project' | 'skill';
  text: string;
  meta?: string;
  code?: string;
  skills?: string[];
  href?: string;
  external?: boolean;
  action?: () => void;
  actionLabel?: string;
}

type PendingLine = Omit<TermLine, 'id'>;

const SUGGESTED_COMMANDS = ['help', 'projects', 'about', 'skills', 'contact', 'clear'] as const;
const ALL_AUTOCOMPLETE = [
  'help',
  'projects',
  'about',
  'skills',
  'contact',
  'clear',
  'explore',
  'works',
  'open ',
  'open about',
  'open contact',
  'exit',
] as const;

const WELCOME_LINES: PendingLine[] = [
  { kind: 'primary', text: 'VINEET // NEXUS OS v2.6 — INTERACTIVE SHELL' },
  { kind: 'secondary', text: 'Node linked · Pune, India · Portfolio telemetry online' },
  {
    kind: 'muted',
    text: "Type 'help' for commands, 'Tab' to autocomplete, 'Up/Down' for history, 'ESC' to exit.",
  },
];

export function HackerTerminal({
  onClose,
  onOpenProject,
  onOpenAbout,
  onOpenContact,
  onNavigateMode,
  onTriggerGlitch,
}: HackerTerminalProps) {
  const reducedMotion = Boolean(useReducedMotion());
  const inputRef = useRef<HTMLInputElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const seqRef = useRef(1);
  const typingTimerRef = useRef<number | null>(null);
  const glitchTimerRef = useRef<number | null>(null);
  const accessTimerRef = useRef<number | null>(null);

  const [input, setInput] = useState('');
  const [lines, setLines] = useState<TermLine[]>(() =>
    reducedMotion ? WELCOME_LINES.map((l) => ({ ...l, id: seqRef.current++ })) : [],
  );
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number>(-1);
  const [isTyping, setIsTyping] = useState(false);
  const [accessBanner, setAccessBanner] = useState(false);
  const [glitchFlash, setGlitchFlash] = useState(false);

  const nextId = () => {
    seqRef.current += 1;
    return seqRef.current;
  };

  const stopTyping = () => {
    if (typingTimerRef.current !== null) {
      window.clearInterval(typingTimerRef.current);
      typingTimerRef.current = null;
    }
    setIsTyping(false);
  };

  // Character-by-character typewriter stream for crisp futuristic output cadence
  const streamLines = (batch: PendingLine[], charsPerTick = 3, tickMs = 16) => {
    stopTyping();
    if (batch.length === 0) return;

    if (reducedMotion) {
      setLines((prev) => [...prev, ...batch.map((item) => ({ ...item, id: nextId() }))]);
      return;
    }

    let lineIdx = 0;
    let charIdx = 0;
    const first = batch[0];
    const firstId = nextId();
    const firstIsInstant = first.kind === 'project' || first.kind === 'skill';

    setIsTyping(true);
    setLines((prev) => [
      ...prev,
      {
        ...first,
        id: firstId,
        text: firstIsInstant ? first.text : first.text.slice(0, charsPerTick),
      },
    ]);

    if (firstIsInstant || first.text.length <= charsPerTick) {
      lineIdx = 1;
      charIdx = 0;
    } else {
      charIdx = charsPerTick;
    }

    let activeLineId = firstId;

    typingTimerRef.current = window.setInterval(() => {
      if (lineIdx >= batch.length) {
        stopTyping();
        return;
      }

      const spec = batch[lineIdx];
      const instant = spec.kind === 'project' || spec.kind === 'skill';

      if (charIdx === 0) {
        const newId = nextId();
        activeLineId = newId;
        if (instant || spec.text.length <= charsPerTick) {
          setLines((prev) => [...prev, { ...spec, id: newId }]);
          lineIdx += 1;
          charIdx = 0;
        } else {
          setLines((prev) => [
            ...prev,
            { ...spec, id: newId, text: spec.text.slice(0, charsPerTick) },
          ]);
          charIdx = charsPerTick;
        }
        return;
      }

      charIdx += charsPerTick;
      const doneLine = charIdx >= spec.text.length;
      const nextText = doneLine ? spec.text : spec.text.slice(0, charIdx);
      const targetId = activeLineId;

      setLines((prev) =>
        prev.map((item) => (item.id === targetId ? { ...item, text: nextText } : item)),
      );

      if (doneLine) {
        lineIdx += 1;
        charIdx = 0;
      }
    }, tickMs);
  };

  // Focus input on mount, stream boot sequence, trap ESC & slash refocus, restore focus on unmount
  useEffect(() => {
    previousFocusRef.current = document.activeElement as HTMLElement | null;

    if (!reducedMotion) {
      setLines([]);
      streamLines(WELCOME_LINES, 4, 15);
    }

    const focusTimer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 60);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
        return;
      }
      // Pressing "/" while terminal is already open refocuses the prompt instead of closing
      if (
        e.key === '/' &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        document.activeElement !== inputRef.current
      ) {
        e.preventDefault();
        e.stopPropagation();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);

    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKeyDown, true);
      stopTyping();
      if (glitchTimerRef.current !== null) window.clearTimeout(glitchTimerRef.current);
      if (accessTimerRef.current !== null) window.clearTimeout(accessTimerRef.current);
      previousFocusRef.current?.focus?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onClose, reducedMotion]);

  // Auto-scroll output feed to newest line
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lines, accessBanner]);

  const matchSuggestion = useMemo(() => {
    const q = input.toLowerCase();
    if (!q.trim()) return null;
    const hit = ALL_AUTOCOMPLETE.find((c) => c.startsWith(q) && c !== q);
    return hit ?? null;
  }, [input]);

  const pulseGlitch = (strength = 0.35) => {
    onTriggerGlitch(strength);
    if (reducedMotion) return;
    setGlitchFlash(true);
    if (glitchTimerRef.current !== null) window.clearTimeout(glitchTimerRef.current);
    glitchTimerRef.current = window.setTimeout(() => {
      glitchTimerRef.current = null;
      setGlitchFlash(false);
    }, 180);
  };

  const navigateSilently = (action: () => void) => {
    pulseGlitch(0.32);
    onClose(true);
    action();
  };

  const executeCommand = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;

    uiAudio.playTick();
    setHistory((prev) => (prev[prev.length - 1] === trimmed ? prev : [...prev.slice(-24), trimmed]));
    setHistoryIndex(-1);
    setInput('');

    stopTyping();
    setLines((prev) => [...prev, { id: nextId(), kind: 'cmd', text: trimmed }]);

    const normalized = trimmed.toLowerCase();

    if (normalized === 'clear' || normalized === 'cls') {
      setAccessBanner(false);
      setLines([
        { id: nextId(), kind: 'muted', text: "Buffer cleared. Type 'help' to list commands." },
      ]);
      return;
    }

    if (normalized === 'exit' || normalized === 'quit') {
      onClose();
      return;
    }

    if (normalized === 'help' || normalized === '?') {
      streamLines(
        [
          { kind: 'primary', text: 'COMMAND DIRECTORY:' },
          { kind: 'secondary', text: '  help               Show available commands' },
          { kind: 'secondary', text: '  projects           List all portfolio projects (clickable)' },
          { kind: 'secondary', text: '  about              Profile, education, experience & resume' },
          { kind: 'secondary', text: '  skills             Verified languages, AI/ML & stack matrix' },
          { kind: 'secondary', text: '  contact            Direct email, phone & social channels' },
          { kind: 'secondary', text: '  clear              Clear terminal output buffer' },
          { kind: 'secondary', text: '  open <target>      Jump to 01-05, slug, about, or contact' },
          { kind: 'secondary', text: '  explore | works    Switch 3D digital city camera mode' },
          { kind: 'secondary', text: '  exit               Close terminal session' },
          {
            kind: 'muted',
            text: "Tip: 'Tab' autocompletes · 'Up/Down' browses history · '/' focuses prompt.",
          },
        ],
        6,
        14,
      );
      return;
    }

    if (normalized === 'projects' || normalized === 'ls') {
      const out: PendingLine[] = [
        {
          kind: 'primary',
          text: `PORTFOLIO PROJECTS (${PROJECTS.length}) — click any entry or type "open <01-05|slug>":`,
        },
      ];
      PROJECTS.forEach((p) => {
        out.push({
          kind: 'project',
          code: p.sequence,
          text: p.content.title,
          meta: `${p.content.category} · ${p.content.year}`,
          actionLabel: `Open ${p.content.shortTitle}`,
          action: () => navigateSilently(() => onOpenProject(p.slug)),
        });
      });
      out.push({
        kind: 'link',
        text: '→ Switch 3D camera to Works showcase',
        actionLabel: 'Enter Works Mode',
        action: () => navigateSilently(() => onNavigateMode('works')),
      });
      streamLines(out, 5, 16);
      return;
    }

    if (normalized === 'about' || normalized === 'whoami') {
      const intern = EXPERIENCE_ENTRIES.find((e) => e.type === 'verified-internship');
      const out: PendingLine[] = [
        { kind: 'primary', text: DEVELOPER_PROFILE.name.toUpperCase() },
        { kind: 'secondary', text: `${DEVELOPER_PROFILE.role} · ${DEVELOPER_PROFILE.location}` },
        {
          kind: 'muted',
          text: `${EDUCATION_INFO.degree} · ${EDUCATION_INFO.institution} (${EDUCATION_INFO.dates}) · ${EDUCATION_INFO.scoreLabel} ${EDUCATION_INFO.scoreValue}`,
        },
      ];
      if (intern) {
        out.push({
          kind: 'secondary',
          text: `EXPERIENCE: ${intern.role} @ ${intern.organization} (${intern.dates})`,
        });
      }
      out.push({
        kind: 'muted',
        text: `CERTS: ${CERTIFICATIONS.map((c) => `${c.title} (${c.issuer})`).join(' · ')}`,
      });
      out.push({
        kind: 'link',
        text: '→ Open full About Dossier & Resume PDF',
        actionLabel: 'Open About',
        action: () => navigateSilently(() => onOpenAbout()),
      });
      streamLines(out, 5, 15);
      return;
    }

    if (normalized === 'skills') {
      const out: PendingLine[] = [
        { kind: 'primary', text: 'VERIFIED TECHNICAL CAPABILITIES:' },
      ];
      CAPABILITY_GROUPS.forEach((group) => {
        out.push({
          kind: 'skill',
          code: group.code,
          text: group.category,
          skills: group.items.map((it) => it.name),
        });
      });
      out.push({
        kind: 'link',
        text: '→ Inspect full dossier & experience timeline',
        actionLabel: 'Open About',
        action: () => navigateSilently(() => onOpenAbout()),
      });
      streamLines(out, 5, 16);
      return;
    }

    if (normalized === 'contact') {
      const out: PendingLine[] = [
        { kind: 'primary', text: 'DIRECT COMMUNICATION CHANNELS:' },
        {
          kind: 'link',
          text: '  EMAIL    : vineetwathurkar8483@gmail.com',
          href: 'mailto:vineetwathurkar8483@gmail.com',
        },
        {
          kind: 'link',
          text: `  PHONE    : ${DEVELOPER_PROFILE.phone}`,
          href: `tel:${DEVELOPER_PROFILE.phone}`,
        },
        {
          kind: 'link',
          text: `  GITHUB   : ${DEVELOPER_PROFILE.githubUrl}`,
          href: DEVELOPER_PROFILE.githubUrl,
          external: true,
        },
        {
          kind: 'link',
          text: `  LINKEDIN : ${DEVELOPER_PROFILE.linkedinUrl}`,
          href: DEVELOPER_PROFILE.linkedinUrl,
          external: true,
        },
        {
          kind: 'link',
          text: `  LEETCODE : ${DEVELOPER_PROFILE.leetcodeUrl}`,
          href: DEVELOPER_PROFILE.leetcodeUrl,
          external: true,
        },
        { kind: 'muted', text: `  LOCATION : ${DEVELOPER_PROFILE.location}` },
      ];
      if (onOpenContact) {
        out.push({
          kind: 'link',
          text: '→ Launch Communication Terminal interface',
          actionLabel: 'Open Contact Terminal',
          action: () => navigateSilently(() => onOpenContact()),
        });
      }
      streamLines(out, 5, 15);
      return;
    }

    if (normalized === 'explore') {
      navigateSilently(() => onNavigateMode('explore'));
      return;
    }

    if (normalized === 'works') {
      navigateSilently(() => onNavigateMode('works'));
      return;
    }

    if (normalized === 'open') {
      streamLines(
        [
          { kind: 'muted', text: 'Usage: open <01-05 | project-slug | about | contact>' },
          { kind: 'secondary', text: 'Examples: open 01 · open insureq · open jobtrack · open about' },
        ],
        5,
        15,
      );
      return;
    }

    if (normalized.startsWith('open ')) {
      const target = normalized.slice(5).trim();
      if (target === 'about' || target === '06' || target === 'resume' || target === 'skills') {
        navigateSilently(() => onOpenAbout());
        return;
      }
      if (target === 'contact' && onOpenContact) {
        navigateSilently(() => onOpenContact());
        return;
      }
      const match = PROJECTS.find(
        (p) =>
          p.slug.toLowerCase() === target ||
          p.id.toLowerCase() === target ||
          p.sequence === target ||
          p.sequence === target.padStart(2, '0') ||
          p.content.shortTitle.toLowerCase().includes(target) ||
          p.content.title.toLowerCase().includes(target),
      );
      if (match) {
        navigateSilently(() => onOpenProject(match.slug));
        return;
      }
      streamLines(
        [
          { kind: 'error', text: `ERR: Unknown target "${target}".` },
          {
            kind: 'muted',
            text: 'Try: open 01 · open insureq · open jobtrack · open about · open contact',
          },
        ],
        5,
        15,
      );
      return;
    }

    // Playful decorative Easter egg — no real privilege escalation
    if (normalized === 'sudo access' || normalized === 'sudo') {
      uiAudio.playAccessGranted();
      pulseGlitch(0.75);
      setAccessBanner(true);
      streamLines(
        [
          { kind: 'granted', text: '╔══════════════════════════════════════════════╗' },
          { kind: 'granted', text: '║  ACCESS GRANTED // PLAYFUL OVERRIDE ACTIVE  ║' },
          { kind: 'granted', text: '╚══════════════════════════════════════════════╝' },
          { kind: 'secondary', text: 'Cipher check: [OK] · Portfolio guest clearance unlocked.' },
          {
            kind: 'muted',
            text: 'Note: Decorative Easter egg only — no real system privileges granted.',
          },
          {
            kind: 'link',
            text: '→ Enter city showcase (Works Mode)',
            actionLabel: 'View Works',
            action: () => navigateSilently(() => onNavigateMode('works')),
          },
        ],
        6,
        14,
      );
      if (accessTimerRef.current !== null) window.clearTimeout(accessTimerRef.current);
      accessTimerRef.current = window.setTimeout(() => {
        accessTimerRef.current = null;
        setAccessBanner(false);
      }, 3600);
      return;
    }

    const hint = (
      ['help', 'projects', 'about', 'skills', 'contact', 'clear', 'explore', 'works', 'exit'] as const
    ).find((cmd) => cmd.startsWith(normalized.slice(0, 2)));

    streamLines(
      [
        { kind: 'error', text: `ERR: Command not recognized: "${trimmed}"` },
        {
          kind: 'muted',
          text: hint
            ? `Did you mean "${hint}"? Type "help" for the full command list.`
            : 'Type "help" to see available portfolio commands.',
        },
      ],
      5,
      15,
    );
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      executeCommand(input);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (history.length === 0) return;
      const nextIdx = historyIndex < 0 ? history.length - 1 : Math.max(0, historyIndex - 1);
      setHistoryIndex(nextIdx);
      setInput(history[nextIdx]);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (history.length === 0 || historyIndex < 0) return;
      const nextIdx = historyIndex + 1;
      if (nextIdx >= history.length) {
        setHistoryIndex(-1);
        setInput('');
      } else {
        setHistoryIndex(nextIdx);
        setInput(history[nextIdx]);
      }
    } else if (e.key === 'Tab') {
      e.preventDefault();
      if (matchSuggestion) {
        setInput(matchSuggestion);
      }
    }
  };

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-labelledby="hacker-terminal-title"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#010104]/82 p-3 sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <motion.div
        initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 20, scale: 0.96 }}
        animate={
          glitchFlash
            ? { opacity: 1, y: 0, scale: 1, x: [-3, 4, -2, 0] }
            : { opacity: 1, y: 0, scale: 1, x: 0 }
        }
        exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.96 }}
        transition={{ duration: glitchFlash ? 0.16 : 0.26, ease: [0.16, 1, 0.3, 1] }}
        className="relative flex h-[min(82dvh,640px)] w-full max-w-3xl flex-col overflow-hidden border bg-[#020206]/96 font-mono-tabular shadow-2xl"
        style={{
          borderColor: accessBanner ? '#22D3EE' : 'rgba(255, 0, 51, 0.78)',
          boxShadow: accessBanner
            ? '0 0 42px rgba(34, 211, 238, 0.32), inset 0 0 32px rgba(34, 211, 238, 0.08)'
            : '0 0 40px rgba(255, 0, 51, 0.26), inset 0 0 28px rgba(34, 211, 238, 0.05)',
        }}
        onClick={(e) => {
          const target = e.target as HTMLElement;
          if (!target.closest('button') && !target.closest('a')) {
            inputRef.current?.focus();
          }
        }}
      >
        {/* Subtle CRT scanline texture & slow cyan sweep */}
        <div
          aria-hidden="true"
          className="crt-scanlines pointer-events-none absolute inset-0 z-10 opacity-35"
        />
        <div
          aria-hidden="true"
          className="term-scan-beam pointer-events-none absolute inset-x-0 top-0 z-10 h-16 bg-gradient-to-b from-transparent via-[#22D3EE]/[0.07] to-transparent"
        />

        {/* Neon cyan corner reticles */}
        <span aria-hidden="true" className="pointer-events-none absolute top-0 left-0 z-20 h-3 w-3 border-t-2 border-l-2 border-[#22D3EE]" />
        <span aria-hidden="true" className="pointer-events-none absolute top-0 right-0 z-20 h-3 w-3 border-t-2 border-r-2 border-[#22D3EE]" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-0 left-0 z-20 h-3 w-3 border-b-2 border-l-2 border-[#22D3EE]" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-0 right-0 z-20 h-3 w-3 border-b-2 border-r-2 border-[#22D3EE]" />

        {/* Header */}
        <div className="relative z-20 flex shrink-0 items-center justify-between gap-3 border-b border-[#FF0033]/40 bg-[#050308] px-4 py-2.5 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <Terminal className="h-4 w-4 shrink-0 text-[#22D3EE]" />
            <h2
              id="hacker-terminal-title"
              className="hud-red-glow truncate text-xs font-bold tracking-[0.14em] text-[#FF0033] uppercase"
            >
              nexus@vineet:~$ · Shell
            </h2>
          </div>
          <div className="flex shrink-0 items-center gap-2.5">
            <span className="hidden text-[10px] tracking-[0.1em] text-[#22D3EE]/80 uppercase sm:inline">
              ESC to close
            </span>
            <button
              type="button"
              onClick={() => onClose()}
              aria-label="Close terminal"
              className="flex h-7 w-7 items-center justify-center border border-[#FF0033]/55 text-[#FF0033] transition-colors hover:bg-[#FF0033] hover:text-[#020206]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Playful Access Granted Banner */}
        <AnimatePresence>
          {accessBanner && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="relative z-20 overflow-hidden border-b border-[#22D3EE]/70 bg-[#03131A] px-5 py-2 text-center text-xs font-bold tracking-[0.22em] text-[#22D3EE] uppercase"
            >
              Access Granted · Guest Override Engaged
            </motion.div>
          )}
        </AnimatePresence>

        {/* Scrollable Terminal Output */}
        <div
          ref={scrollRef}
          className="cyber-scroll relative z-20 flex-1 space-y-1.5 overflow-y-auto px-4 py-4 text-xs leading-[1.6] sm:px-5 sm:text-[13px]"
          aria-live="polite"
        >
          {lines.map((line) => {
            if (line.kind === 'cmd') {
              return (
                <p key={line.id} className="whitespace-pre-wrap break-words">
                  <span className="mr-2 font-bold text-[#22D3EE]">nexus@vineet:~$</span>
                  <span className="text-[#FF2952]">{line.text}</span>
                </p>
              );
            }
            if (line.kind === 'project' && line.action) {
              return (
                <button
                  key={line.id}
                  type="button"
                  onClick={line.action}
                  className="group flex w-full items-center justify-between gap-3 border border-[#FF0033]/25 bg-[#0A0308]/80 px-3 py-2 text-left transition-colors hover:border-[#22D3EE] hover:bg-[#05151E]/90"
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <span className="shrink-0 text-[11px] font-bold text-[#FF2952]">
                      [{line.code}]
                    </span>
                    <span className="truncate font-bold text-[#22D3EE] group-hover:text-white">
                      {line.text}
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1.5 text-[10px] tracking-[0.06em] text-[#94A3B8] uppercase">
                    <span className="hidden sm:inline">{line.meta}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-[#22D3EE] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </span>
                </button>
              );
            }
            if (line.kind === 'skill' && line.skills) {
              return (
                <div
                  key={line.id}
                  className="border-l-2 border-[#FF0033]/70 bg-[#08040C]/80 py-1.5 pr-2 pl-3"
                >
                  <div className="mb-1 flex items-center gap-2">
                    <span className="text-[11px] font-bold text-[#FF2952]">[{line.code}]</span>
                    <span className="text-[11px] font-bold tracking-[0.08em] text-white uppercase">
                      {line.text}
                    </span>
                  </div>
                  <p className="text-[#22D3EE]">{line.skills.join(' · ')}</p>
                </div>
              );
            }
            if (line.kind === 'link' && line.action) {
              return (
                <div key={line.id} className="pt-0.5">
                  <button
                    type="button"
                    onClick={line.action}
                    className="inline-flex items-center gap-1.5 whitespace-pre-wrap break-words text-left font-bold text-[#22D3EE] transition-colors hover:text-white hover:underline"
                  >
                    <span>{line.text}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                  </button>
                </div>
              );
            }
            if (line.kind === 'link' && line.href) {
              return (
                <p key={line.id} className="whitespace-pre-wrap break-words">
                  <a
                    href={line.href}
                    target={line.external ? '_blank' : undefined}
                    rel={line.external ? 'noopener noreferrer' : undefined}
                    className="text-[#22D3EE] transition-colors hover:text-white hover:underline"
                  >
                    {line.text}
                  </a>
                </p>
              );
            }
            const colorClass =
              line.kind === 'primary'
                ? 'font-bold text-[#FF2952]'
                : line.kind === 'secondary'
                  ? 'text-[#22D3EE]'
                  : line.kind === 'error'
                    ? 'font-bold text-[#FF4D6D]'
                    : line.kind === 'granted'
                      ? 'font-bold text-[#34D399]'
                      : 'text-[#94A3B8]';
            return (
              <p key={line.id} className={`whitespace-pre-wrap break-words ${colorClass}`}>
                {line.text}
              </p>
            );
          })}
          {isTyping && (
            <span
              aria-hidden="true"
              className="term-cursor inline-block h-[13px] w-[7px] bg-[#22D3EE] align-middle"
            />
          )}
        </div>

        {/* Quick Command Suggestion Bar */}
        <div className="relative z-20 flex shrink-0 flex-wrap items-center gap-1.5 border-t border-white/10 bg-[#040207] px-4 py-2 sm:px-5">
          {SUGGESTED_COMMANDS.map((cmd) => (
            <button
              key={cmd}
              type="button"
              onClick={() => executeCommand(cmd)}
              className="border border-[#FF0033]/40 bg-[#0D030A] px-2.5 py-0.5 text-[10px] font-bold tracking-[0.08em] text-[#FF2952] uppercase transition-colors hover:border-[#22D3EE] hover:text-[#22D3EE]"
            >
              {cmd}
            </button>
          ))}
        </div>

        {/* Command Input Prompt with Blinking Cursor */}
        <div className="relative z-20 flex shrink-0 items-center gap-2 border-t border-[#FF0033]/45 bg-[#010104] px-4 py-3 sm:px-5">
          <span className="shrink-0 text-xs font-bold text-[#22D3EE] sm:text-[13px]">
            nexus@vineet:~$
          </span>
          <div className="relative flex min-w-0 flex-1 items-center overflow-hidden">
            {/* Ghost autocomplete & blinking block cursor */}
            <div
              aria-hidden="true"
              className="pointer-events-none flex items-center whitespace-pre text-xs sm:text-[13px]"
            >
              <span className="invisible">{input}</span>
              <span className="term-cursor inline-block h-[15px] w-[7px] shrink-0 bg-[#FF0033]" />
              {matchSuggestion && (
                <span className="ml-0.5 text-[#64748B]/75">
                  {matchSuggestion.slice(input.length)}
                </span>
              )}
            </div>
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => {
                if (e.target.value !== input) uiAudio.playType();
                setInput(e.target.value);
                setHistoryIndex(-1);
              }}
              onKeyDown={handleKeyDown}
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              aria-label="Terminal command input"
              placeholder={input.length === 0 ? 'type a command...' : ''}
              className="absolute inset-0 w-full bg-transparent text-xs text-[#FF2952] caret-transparent placeholder:pl-3.5 placeholder:text-[#64748B] focus:outline-none sm:text-[13px]"
            />
          </div>
          <button
            type="button"
            onClick={() => executeCommand(input)}
            className="shrink-0 border border-[#FF0033]/65 px-2.5 py-1 text-[10px] font-bold tracking-[0.1em] text-[#FF0033] uppercase transition-colors hover:bg-[#FF0033] hover:text-[#020206]"
          >
            Run
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
