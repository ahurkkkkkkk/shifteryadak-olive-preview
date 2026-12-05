// Author: @mabae / ahura
"use client";

import type { ReactNode } from "react";
import { LazyMotion, MotionConfig, domAnimation, m, useReducedMotion } from "motion/react";
import { motionTokens } from "@/lib/motion-tokens";

export function StorefrontMotionProvider({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}

/**
 * Scroll-reveal wrapper that keeps initial opacity visible for SSR/SEO and
 * runs subtle GPU-only transform + opacity transitions on scroll.
 */
export function FadeInSection({
  children,
  className = "",
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <m.div
      className={className}
      initial={{ opacity: 0.96, y: motionTokens.distance.sm }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{
        duration: motionTokens.duration.normal,
        delay,
        ease: motionTokens.easing.smooth,
      }}
    >
      {children}
    </m.div>
  );
}
