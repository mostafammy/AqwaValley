import { useState, useEffect, useRef, useCallback, type RefObject } from "react";

const DEFAULT_INTERSECTION_OPTIONS: IntersectionObserverInit = {
  threshold: 0.1,
};

/**
 * Custom hook to detect when an element enters the viewport using IntersectionObserver.
 * Useful for triggering animations or lazy-loading data.
 *
 * @param options - IntersectionObserver configuration (threshold, root, rootMargin).
 * @returns { targetRef, isVisible } - Ref to attach to the element and visibility state.
 */
export function useIntersectionObserver(
  options: IntersectionObserverInit = DEFAULT_INTERSECTION_OPTIONS,
) {
  const [isVisible, setIsVisible] = useState(false);
  const targetRef = useRef<HTMLDivElement>(null);

  const { root = null, rootMargin = "0px", threshold = 0.1 } = options;
  const thresholdKey = Array.isArray(threshold)
    ? threshold.join(",")
    : String(threshold);

  useEffect(() => {
    if (isVisible) return;

    // SSR or old browser check
    if (typeof window === "undefined" || typeof IntersectionObserver === "undefined") {
      setIsVisible(true);
      return;
    }

    const parsedThreshold =
      thresholdKey === ""
        ? []
        : thresholdKey.includes(",")
          ? thresholdKey.split(",").map(Number)
          : Number(thresholdKey);

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setIsVisible(true);
          observer.disconnect(); // Only trigger once
        }
      },
      { root, rootMargin, threshold: parsedThreshold },
    );

    const currentTarget = targetRef.current;
    if (currentTarget) {
      observer.observe(currentTarget);
    }

    return () => {
      if (currentTarget) {
        observer.unobserve(currentTarget);
      }
      observer.disconnect();
    };
  }, [isVisible, root, rootMargin, thresholdKey]);

  return { targetRef, isVisible };
}

/**
 * Invokes `onOutsideClick` when a mousedown event occurs outside `ref.current` while `enabled` is true.
 */
export function useClickOutside(
  ref: RefObject<HTMLElement | null>,
  enabled: boolean,
  onOutsideClick: () => void,
  ignoreRefs?: ReadonlyArray<RefObject<HTMLElement | null>>,
) {
  useEffect(() => {
    if (!enabled) return;

    function handleMouseDown(event: MouseEvent) {
      const target = event.target as Node;
      if (ref.current?.contains(target)) return;
      if (ignoreRefs?.some((r) => r.current?.contains(target))) return;
      if (ref.current) {
        onOutsideClick();
      }
    }

    window.addEventListener("mousedown", handleMouseDown);
    return () => window.removeEventListener("mousedown", handleMouseDown);
  }, [ref, enabled, onOutsideClick, ignoreRefs]);
}

/**
 * Manages a single auto-dismissing timer with automatic clear-on-retrigger and unmount cleanup.
 */
export function useAutoDismissTimer() {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clear = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const schedule = useCallback(
    (callback: () => void, delayMs: number) => {
      clear();
      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        callback();
      }, delayMs);
    },
    [clear],
  );

  useEffect(() => clear, [clear]);

  return { schedule, clear };
}

