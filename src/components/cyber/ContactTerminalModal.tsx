import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Github,
  Linkedin,
  Mail,
  Phone,
  Radio,
  Send,
  X,
} from 'lucide-react';
import { DEVELOPER_PROFILE } from '../../data/projects';
import { uiAudio } from '../../audio/uiAudio';

const CONTACT_EMAIL = 'vineetwathurkar8483@gmail.com';

interface ContactTerminalModalProps {
  onClose: () => void;
}

type ConnStage = 'init' | 'linking' | 'ready';

function copyWithFallback(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    return navigator.clipboard
      .writeText(text)
      .then(() => true)
      .catch(() => fallbackExecCopy(text));
  }
  return Promise.resolve(fallbackExecCopy(text));
}

function fallbackExecCopy(text: string): boolean {
  try {
    const el = document.createElement('textarea');
    el.value = text;
    el.setAttribute('readonly', '');
    el.style.position = 'fixed';
    el.style.opacity = '0';
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
}

export function ContactTerminalModal({ onClose }: ContactTerminalModalProps) {
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const [stage, setStage] = useState<ConnStage>(prefersReduced ? 'ready' : 'init');
  const [copiedKey, setCopiedKey] = useState<'email' | 'phone' | null>(null);
  const [accessNotice, setAccessNotice] = useState<string | null>(null);
  const noticeTimerRef = useRef<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  // Progressive connection-establishment sequence on open
  useEffect(() => {
    if (prefersReduced) return;
    const t1 = window.setTimeout(() => setStage('linking'), 280);
    const t2 = window.setTimeout(() => {
      setStage('ready');
      uiAudio.playTick();
    }, 920);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [prefersReduced]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, [onClose]);

  const flashNotice = (msg: string) => {
    if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current);
    setAccessNotice(msg);
    noticeTimerRef.current = window.setTimeout(() => {
      setAccessNotice(null);
      noticeTimerRef.current = null;
    }, 2400);
  };

  const handleCopy = async (key: 'email' | 'phone', value: string, label: string) => {
    const ok = await copyWithFallback(value);
    if (ok) {
      uiAudio.playAccessGranted();
      setCopiedKey(key);
      flashNotice(`Access granted · Copied ${label}`);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedKey(null);
        copyTimerRef.current = null;
      }, 2200);
    } else {
      flashNotice(`Copy unavailable · Select ${value}`);
    }
  };

  const handleLaunch = (label: string) => {
    uiAudio.playTick();
    flashNotice(`Connecting · Opening ${label}`);
  };

  const socialChannels = [
    {
      id: 'github',
      label: 'GitHub',
      handle: 'github.com/Hades-codes',
      detail: 'Public repositories & source code',
      href: DEVELOPER_PROFILE.githubUrl,
      accent: '#22D3EE',
      icon: Github,
    },
    {
      id: 'linkedin',
      label: 'LinkedIn',
      handle: 'in/vineet-wathurkar-8b0534281',
      detail: 'Professional profile & experience',
      href: DEVELOPER_PROFILE.linkedinUrl,
      accent: '#38BDF8',
      icon: Linkedin,
    },
    {
      id: 'leetcode',
      label: 'LeetCode',
      handle: 'leetcode.com/u/k_o_w',
      detail: 'Problem solving & DSA profile',
      href: DEVELOPER_PROFILE.leetcodeUrl,
      accent: '#F59E0B',
      icon: ExternalLink,
    },
  ] as const;

  const isReady = stage === 'ready';

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-labelledby="contact-terminal-title"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#04030A]/86 p-3 sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 12, scale: 0.97 }}
        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        className="relative flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden border border-[#FF0033]/85 bg-[#070611]/95 hud-red-box-glow"
      >
        {/* Opening holographic laser sweep */}
        <div
          aria-hidden="true"
          className="holo-scan-line pointer-events-none absolute inset-x-0 top-0 z-30 h-16 bg-gradient-to-b from-transparent via-[#22D3EE]/35 to-transparent"
        />
        <div
          aria-hidden="true"
          className="crt-scanlines pointer-events-none absolute inset-0 z-10 opacity-20"
        />

        {/* Crisp cyan corner reticles */}
        <span aria-hidden="true" className="pointer-events-none absolute top-0 left-0 z-20 h-3 w-3 border-t-2 border-l-2 border-[#22D3EE]" />
        <span aria-hidden="true" className="pointer-events-none absolute top-0 right-0 z-20 h-3 w-3 border-t-2 border-r-2 border-[#22D3EE]" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-0 left-0 z-20 h-3 w-3 border-b-2 border-l-2 border-[#22D3EE]" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-0 right-0 z-20 h-3 w-3 border-b-2 border-r-2 border-[#22D3EE]" />

        {/* Header */}
        <div className="relative z-20 flex shrink-0 items-center justify-between gap-3 border-b border-[#FF0033]/40 bg-[#120612] px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5 min-w-0">
            <Radio
              className={`h-4 w-4 shrink-0 transition-colors ${
                isReady ? 'text-[#22D3EE]' : 'text-[#FF2952]'
              }`}
              aria-hidden="true"
            />
            <p className="font-mono-tabular truncate text-xs font-bold tracking-[0.14em] text-[#FF0033] uppercase">
              Contact Terminal
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close contact terminal"
            className="flex h-9 w-9 shrink-0 items-center justify-center border border-[#FF0033]/50 text-[#FF0033] transition-colors hover:bg-[#FF0033] hover:text-[#07060D]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="cyber-scroll relative z-20 flex-1 overflow-y-auto px-4 py-5 sm:px-6 sm:py-6">
          {/* Animated connection header & establishing line */}
          <div className="border border-[#22D3EE]/35 bg-[#090C18] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2
                id="contact-terminal-title"
                className="font-cyber text-base font-bold tracking-[0.06em] text-white sm:text-lg"
              >
                {DEVELOPER_PROFILE.name}
              </h2>
              <span
                className={`inline-flex items-center gap-1.5 font-mono-tabular text-[10px] font-bold tracking-[0.12em] uppercase transition-colors ${
                  isReady ? 'text-[#22D3EE]' : 'text-[#FF2952]'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 rounded-full ${
                    isReady ? 'bg-[#22D3EE]' : 'bg-[#FF0033] animate-pulse'
                  }`}
                />
                {stage === 'init' && 'Initializing'}
                {stage === 'linking' && 'Establishing link'}
                {stage === 'ready' && 'Ready to connect'}
              </span>
            </div>

            <p className="mt-1 font-mono-tabular text-[11px] text-[#94A3B8]">
              {DEVELOPER_PROFILE.role} · {DEVELOPER_PROFILE.location}
            </p>

            {/* Animated connection-establishment progress line */}
            <div className="relative mt-3 h-[3px] w-full overflow-hidden bg-white/10">
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: stage === 'init' ? 0.25 : stage === 'linking' ? 0.72 : 1 }}
                transition={{ duration: prefersReduced ? 0 : 0.55, ease: [0.16, 1, 0.3, 1] }}
                style={{ transformOrigin: 'left' }}
                className={`h-full w-full ${
                  isReady
                    ? 'bg-gradient-to-r from-[#FF0033] via-[#22D3EE] to-[#22D3EE]'
                    : 'bg-gradient-to-r from-[#FF0033] to-[#FF2952]'
                }`}
              />
            </div>

            {/* Brief status readout */}
            <div className="mt-2.5 flex items-center justify-between gap-2 font-mono-tabular text-[10px] text-[#CBD5E1]">
              <span>
                {stage === 'init' && 'Opening direct communication channels…'}
                {stage === 'linking' && 'Verifying email, phone & social links…'}
                {stage === 'ready' && 'Direct channels open — choose how to reach Vineet.'}
              </span>
              {/* Subtle signal strength bars */}
              <span className="flex items-end gap-[2px]" aria-hidden="true">
                {[0.4, 0.65, 0.85, 1.0].map((h, i) => (
                  <span
                    key={i}
                    style={{ height: `${Math.round(h * 11)}px` }}
                    className={`w-[3px] transition-colors duration-300 ${
                      stage === 'ready'
                        ? 'bg-[#22D3EE]'
                        : stage === 'linking' && i < 2
                          ? 'bg-[#FF2952]'
                          : 'bg-white/20'
                    }`}
                  />
                ))}
              </span>
            </div>
          </div>

          {/* Primary Direct Email Channel */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: isReady ? 1 : 0.35, y: isReady ? 0 : 6 }}
            transition={{ duration: 0.28, delay: prefersReduced ? 0 : 0.04 }}
            className="mt-4 border border-[#FF0033]/55 bg-[#110713] p-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center border border-[#FF0033]/50 bg-[#FF0033]/12 text-[#FF2952]">
                  <Mail className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="font-mono-tabular text-[10px] font-bold tracking-[0.12em] text-[#FF2952] uppercase">
                    Direct Email
                  </p>
                  <p className="font-mono-tabular mt-0.5 truncate text-xs text-white sm:text-sm">
                    {CONTACT_EMAIL}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-3.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => handleCopy('email', CONTACT_EMAIL, 'email address')}
                className={`inline-flex min-h-[42px] items-center justify-center gap-2 border px-4 py-2 font-mono-tabular text-xs font-bold tracking-[0.06em] uppercase transition-all active:scale-[0.98] ${
                  copiedKey === 'email'
                    ? 'border-[#22D3EE] bg-[#22D3EE] text-[#07060D]'
                    : 'border-[#22D3EE]/60 bg-[#22D3EE]/12 text-[#22D3EE] hover:bg-[#22D3EE]/22'
                }`}
              >
                {copiedKey === 'email' ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Email Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy Email
                  </>
                )}
              </button>
              <a
                href={`mailto:${CONTACT_EMAIL}?subject=Hello%20Vineet%20%E2%80%94%20Portfolio%20Inquiry`}
                onClick={() => handleLaunch('email client')}
                className="hud-red-box-glow inline-flex min-h-[42px] items-center justify-center gap-2 bg-[#FF0033] px-4 py-2 font-mono-tabular text-xs font-bold tracking-[0.06em] text-[#07060D] uppercase transition-all hover:bg-[#FF2952] active:scale-[0.98]"
              >
                <Send className="h-3.5 w-3.5" />
                Open Email Client
              </a>
            </div>
          </motion.div>

          {/* Direct Phone Channel */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: isReady ? 1 : 0.3, y: isReady ? 0 : 8 }}
            transition={{ duration: 0.28, delay: prefersReduced ? 0 : 0.1 }}
            className="mt-3 flex flex-col gap-3 border border-white/12 bg-[#0C0A18] p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center border border-[#22D3EE]/40 bg-[#22D3EE]/10 text-[#22D3EE]">
                <Phone className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="font-mono-tabular text-[10px] tracking-[0.12em] text-[#A3AEC4] uppercase">
                  Phone
                </p>
                <p className="font-mono-tabular mt-0.5 text-sm text-white">
                  {DEVELOPER_PROFILE.phone}
                </p>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => handleCopy('phone', DEVELOPER_PROFILE.phone, 'phone number')}
                className={`inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 border px-3 py-1.5 font-mono-tabular text-[11px] font-bold uppercase transition-colors sm:flex-initial ${
                  copiedKey === 'phone'
                    ? 'border-[#22D3EE] bg-[#22D3EE] text-[#07060D]'
                    : 'border-white/20 text-[#CBD5E1] hover:border-[#22D3EE] hover:text-[#22D3EE]'
                }`}
              >
                {copiedKey === 'phone' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedKey === 'phone' ? 'Copied' : 'Copy'}
              </button>
              <a
                href={`tel:${DEVELOPER_PROFILE.phone}`}
                onClick={() => handleLaunch('phone dialer')}
                className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 border border-[#FF0033]/55 px-3 py-1.5 font-mono-tabular text-[11px] font-bold text-[#FF2952] uppercase transition-colors hover:bg-[#FF0033] hover:text-[#07060D] sm:flex-initial"
              >
                Call
              </a>
            </div>
          </motion.div>

          {/* Verified Social & Developer Profiles */}
          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {socialChannels.map((ch, idx) => {
              const Icon = ch.icon;
              return (
                <motion.a
                  key={ch.id}
                  href={ch.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => handleLaunch(ch.label)}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: isReady ? 1 : 0.25, y: isReady ? 0 : 8 }}
                  transition={{ duration: 0.28, delay: prefersReduced ? 0 : 0.14 + idx * 0.06 }}
                  className="group flex min-h-[82px] flex-col justify-between border border-white/12 bg-[#0C0A18] p-3.5 transition-all hover:border-[#22D3EE]/70 hover:bg-[#101426] active:scale-[0.98]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      style={{ color: ch.accent }}
                      className="inline-flex items-center gap-1.5 font-mono-tabular text-[11px] font-bold uppercase"
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {ch.label}
                    </span>
                    <ExternalLink className="h-3 w-3 text-[#64748B] transition-colors group-hover:text-[#22D3EE]" />
                  </div>
                  <div className="mt-2">
                    <p className="font-mono-tabular truncate text-[10px] text-white">
                      {ch.handle}
                    </p>
                    <p className="mt-0.5 text-[10px] text-[#94A3B8]">{ch.detail}</p>
                  </div>
                </motion.a>
              );
            })}
          </div>

          {/* Resume Download Bar */}
          <motion.a
            href={DEVELOPER_PROFILE.resumeUrl}
            download="Vineet_Wathurkar_Resume.pdf"
            onClick={() => handleLaunch('resume download')}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: isReady ? 1 : 0.25, y: isReady ? 0 : 8 }}
            transition={{ duration: 0.28, delay: prefersReduced ? 0 : 0.3 }}
            className="mt-3 flex min-h-[44px] items-center justify-between gap-3 border border-white/15 bg-[#0C0A18] px-4 py-2.5 font-mono-tabular text-xs text-[#E2E8F0] transition-colors hover:border-[#FF0033] hover:text-white"
          >
            <span className="inline-flex items-center gap-2">
              <Download className="h-4 w-4 text-[#FF2952]" />
              Download Resume (PDF)
            </span>
            <span className="text-[10px] text-[#22D3EE] uppercase">Verified</span>
          </motion.a>
        </div>

        {/* Subtle Access-Granted Feedback Bar */}
        <div className="relative z-20 flex min-h-[38px] shrink-0 items-center justify-between border-t border-white/10 bg-[#05040B] px-4 py-2 font-mono-tabular text-[10px] sm:px-6">
          <AnimatePresence mode="wait">
            {accessNotice ? (
              <motion.span
                key={accessNotice}
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 6 }}
                transition={{ duration: 0.16 }}
                className="font-bold tracking-[0.06em] text-[#22D3EE] uppercase"
              >
                {accessNotice}
              </motion.span>
            ) : (
              <motion.span
                key="hint"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="text-[#64748B]"
              >
                Press Esc to close · Open to internships & engineering roles
              </motion.span>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </motion.div>
  );
}
