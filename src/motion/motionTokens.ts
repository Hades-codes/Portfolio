/**
 * Centralized motion language for VINEET // NEXUS.
 * All Framer Motion transitions, reveals, and shader timings reference these tokens
 * so pacing remains consistent across every route and section.
 */

export const MOTION_EASE = {
  /** Decisive editorial settling curve */
  expo: [0.16, 1, 0.3, 1] as const,
  /** Slightly softer settle for panels and overlays */
  settle: [0.22, 1, 0.36, 1] as const,
} as const;

export const MOTION_DURATION = {
  micro: 0.18,
  panel: 0.26,
  reveal: 0.44,
  hero: 0.62,
  shaderWipeSec: 0.72,
} as const;

export const MOTION_STAGGER = {
  word: 0.045,
  line: 0.075,
  item: 0.05,
} as const;

export const MOTION_OFFSET = {
  revealY: 18,
  headingY: 26,
  slideX: 18,
} as const;

export const VIEWPORT_ONCE = {
  once: true,
  amount: 0.12 as const,
};

export function createRevealProps(reducedMotion: boolean, delay = 0) {
  if (reducedMotion) return {};
  return {
    initial: { opacity: 0, y: MOTION_OFFSET.revealY },
    whileInView: { opacity: 1, y: 0 },
    viewport: VIEWPORT_ONCE,
    transition: {
      duration: MOTION_DURATION.reveal,
      delay,
      ease: MOTION_EASE.expo,
    },
  };
}
