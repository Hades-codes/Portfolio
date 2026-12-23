import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { SlidersHorizontal, Volume2, VolumeX } from 'lucide-react';

interface AudioControlProps {
  audioEnabled: boolean;
  volume: number;
  ambientEnabled: boolean;
  onToggleAudio: () => void;
  onChangeVolume: (next: number) => void;
  onToggleAmbient: () => void;
}

export function AudioControl({
  audioEnabled,
  volume,
  ambientEnabled,
  onToggleAudio,
  onChangeVolume,
  onToggleAmbient,
}: AudioControlProps) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const pct = Math.round(volume * 100);

  return (
    <div ref={wrapRef} className="relative flex items-end">
      {/* Compact Audio Settings Popover */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.96 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            role="dialog"
            aria-label="Audio settings"
            className="absolute right-2 bottom-14 z-50 w-[236px] border border-[#22D3EE]/55 bg-[#070611]/95 p-3.5 font-mono-tabular shadow-lg"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <span className="text-[10px] font-bold tracking-[0.14em] text-[#22D3EE] uppercase">
                Audio Control
              </span>
              <button
                type="button"
                onClick={onToggleAudio}
                className={`px-2 py-0.5 text-[10px] font-bold uppercase transition-colors ${
                  audioEnabled
                    ? 'bg-[#22D3EE] text-[#07060D]'
                    : 'border border-[#FF0033]/55 text-[#FF2952] hover:bg-[#FF0033]/15'
                }`}
              >
                {audioEnabled ? 'On' : 'Muted'}
              </button>
            </div>

            {/* Volume slider */}
            <div className="mt-3">
              <div className="flex items-center justify-between text-[10px] text-[#CBD5E1]">
                <label htmlFor="nexus-audio-volume">Master Volume</label>
                <span className="text-[#22D3EE]">{pct}%</span>
              </div>
              <input
                id="nexus-audio-volume"
                type="range"
                min={0}
                max={100}
                step={1}
                value={pct}
                onChange={(e) => onChangeVolume(Number(e.target.value) / 100)}
                className="mt-1.5 h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/15 accent-[#22D3EE]"
              />
            </div>

            {/* Ambience toggle */}
            <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2.5">
              <span className="text-[10px] text-[#CBD5E1]">Ambience Drone</span>
              <button
                type="button"
                aria-pressed={ambientEnabled}
                onClick={onToggleAmbient}
                className={`min-w-[46px] border px-2 py-0.5 text-[10px] font-bold uppercase transition-colors ${
                  ambientEnabled
                    ? 'border-[#22D3EE]/70 bg-[#22D3EE]/18 text-[#22D3EE]'
                    : 'border-white/20 text-[#94A3B8] hover:text-white'
                }`}
              >
                {ambientEnabled ? 'On' : 'Off'}
              </button>
            </div>

            <p className="mt-2.5 text-[9px] leading-[1.4] text-[#64748B]">
              {audioEnabled
                ? 'Preferences saved locally in this browser.'
                : 'Audio never autoplays. Click On or the speaker icon to enable.'}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mixer toggle button */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Open audio volume and ambience controls"
        aria-expanded={open}
        className={`mb-2 mr-1.5 flex h-9 w-9 items-center justify-center border bg-[#07060D]/90 transition-colors ${
          open
            ? 'border-[#22D3EE] text-[#22D3EE]'
            : 'border-white/20 text-[#CBD5E1] hover:border-[#22D3EE] hover:text-[#22D3EE]'
        }`}
      >
        <SlidersHorizontal className="h-3.5 w-3.5" />
      </button>

      {/* Primary persistent mute/unmute corner button */}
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
  );
}
