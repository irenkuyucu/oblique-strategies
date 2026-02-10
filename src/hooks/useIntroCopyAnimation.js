import { useCallback, useEffect, useRef, useState } from "react";

const INTRO_COPY_EASE_DURATION = 0.8;
const easeOutSine = (t) => Math.sin((t * Math.PI) / 2);

export default function useIntroCopyAnimation({
  introState,
  introPhase,
  overlayHeight,
}) {
  const [introCopyTop, setIntroCopyTop] = useState(null);
  const [introCopyEase, setIntroCopyEase] = useState(0);
  const introCopyAnimRef = useRef(null);
  const introCopyProgressRef = useRef(0);
  const introCopyLastTimeRef = useRef(null);
  const introCopyModeRef = useRef(null);

  const resetAnimation = useCallback(() => {
    setIntroCopyEase(0);
    introCopyModeRef.current = null;
    introCopyProgressRef.current = 0;
    introCopyLastTimeRef.current = null;
    if (introCopyAnimRef.current) {
      cancelAnimationFrame(introCopyAnimRef.current);
      introCopyAnimRef.current = null;
    }
  }, []);

  const handleBoxTopY = useCallback(
    (boxTopY) => {
      if (typeof boxTopY !== "number") return;
      const headerBottom = overlayHeight;
      const midPoint = headerBottom + (boxTopY - headerBottom) / 2;
      setIntroCopyTop(midPoint);
    },
    [overlayHeight]
  );

  const startAnimation = useCallback(
    (mode) => {
      introCopyModeRef.current = mode;
      introCopyProgressRef.current = 0;
      introCopyLastTimeRef.current = null;
      if (introCopyAnimRef.current) {
        cancelAnimationFrame(introCopyAnimRef.current);
        introCopyAnimRef.current = null;
      }

      const step = (now) => {
        if (introCopyLastTimeRef.current == null) {
          introCopyLastTimeRef.current = now;
        }
        const delta = (now - introCopyLastTimeRef.current) / 1000;
        introCopyLastTimeRef.current = now;
        const next = Math.min(
          1,
          introCopyProgressRef.current + delta / INTRO_COPY_EASE_DURATION
        );
        introCopyProgressRef.current = next;
        const eased = easeOutSine(next);
        setIntroCopyEase(mode === "out" ? 1 - eased : eased);
        if (next < 1) {
          introCopyAnimRef.current = requestAnimationFrame(step);
        }
      };

      introCopyAnimRef.current = requestAnimationFrame(step);
    },
    []
  );

  useEffect(() => {
    const shouldShow =
      introState === "intro" && typeof introCopyTop === "number";
    if (!shouldShow) {
      resetAnimation();
      return;
    }

    if (introPhase === "closed" && introCopyModeRef.current !== "in") {
      startAnimation("in");
      return;
    }

    if (introPhase === "opening" && introCopyModeRef.current !== "out") {
      startAnimation("out");
      return;
    }

    if (introPhase !== "closed" && introPhase !== "opening") {
      resetAnimation();
    }
  }, [introCopyTop, introPhase, introState, resetAnimation, startAnimation]);

  useEffect(
    () => () => {
      if (introCopyAnimRef.current) {
        cancelAnimationFrame(introCopyAnimRef.current);
      }
    },
    []
  );

  return {
    introCopyTop,
    introCopyEase,
    handleBoxTopY,
  };
}
