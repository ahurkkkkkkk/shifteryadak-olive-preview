// Author: @mabae / ahura
import type { Transition } from "motion/react";

export const motionTokens = {
  duration: {
    instant: 0.08,
    fast: 0.18,
    normal: 0.34,
    slow: 0.55,
  },
  easing: {
    smooth: [0.22, 1, 0.36, 1] as const,
    sharp: [0.4, 0, 0.2, 1] as const,
    linear: [0, 0, 1, 1] as const,
  },
  distance: {
    xs: 4,
    sm: 10,
    md: 18,
  },
  scale: {
    subtle: 0.985,
    press: 0.97,
    pop: 1.03,
  },
} as const;

export const springs = {
  snappy: {
    type: "spring",
    stiffness: 420,
    damping: 32,
    mass: 0.85,
  } satisfies Transition,
  gentle: {
    type: "spring",
    stiffness: 260,
    damping: 26,
    mass: 0.95,
  } satisfies Transition,
  instant: {
    duration: motionTokens.duration.instant,
    ease: motionTokens.easing.sharp,
  } satisfies Transition,
} as const;
