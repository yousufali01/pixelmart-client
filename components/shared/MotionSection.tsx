"use client";

import * as React from "react";
import { motion, useReducedMotion } from "framer-motion";

interface MotionSectionProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  y?: number;
  id?: string;
  /** Render as a different element (e.g. "div") */
  as?: "section" | "div";
}

/** Fade + rise on scroll into view, once. Honors prefers-reduced-motion. */
export function MotionSection({
  children,
  className,
  delay = 0,
  y = 16,
  id,
  as = "section",
}: MotionSectionProps) {
  const reduce = useReducedMotion();
  const Tag = motion[as];

  return (
    <Tag
      id={id}
      initial={reduce ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </Tag>
  );
}
