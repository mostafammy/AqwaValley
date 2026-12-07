"use client";

import { useState, type MouseEvent } from "react";

export type Ripple = {
  id: number;
  x: number;
  y: number;
  size: number;
};

export function useRipple() {
  const [ripples, setRipples] = useState<Ripple[]>([]);

  const triggerRipple = (e: MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height) * 1.6;
    const x = e.clientX - rect.left - size / 2;
    const y = e.clientY - rect.top - size / 2;
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setRipples((prev) => [...prev, { id, x, y, size }]);
  };

  const clearRipple = (id: number) => {
    setRipples((prev) => prev.filter((r) => r.id !== id));
  };

  return { ripples, triggerRipple, clearRipple };
}
