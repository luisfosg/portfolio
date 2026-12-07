'use client';

import { useCallback, useEffect, useRef, type ReactNode } from 'react';

type TiltCardProps = {
  children: ReactNode;
  className?: string;
  stageClassName?: string;
  /** Maximum X-axis rotation in degrees (driven by vertical pointer position). */
  maxTiltX?: number;
  /** Maximum Y-axis rotation in degrees (driven by horizontal pointer position). */
  maxTiltY?: number;
  /** Maximum horizontal translation in pixels. */
  maxTranslateX?: number;
  /** Maximum vertical translation in pixels. */
  maxTranslateY?: number;
};

const LERP_FACTOR = 0.08;
const SETTLE_THRESHOLD = 0.0005;
const POINTER_CLAMP = 1.25;

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

const TiltCard: React.FC<TiltCardProps> = ({
  children,
  className = '',
  stageClassName = '',
  maxTiltX = 5.5,
  maxTiltY = 7.5,
  maxTranslateX = 6,
  maxTranslateY = 5,
}) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<number | null>(null);
  const enabledRef = useRef(false);
  const inViewRef = useRef(true);
  const configRef = useRef({ maxTiltX, maxTiltY, maxTranslateX, maxTranslateY });
  const pointerRef = useRef({ targetX: 0, targetY: 0, currentX: 0, currentY: 0 });

  configRef.current = { maxTiltX, maxTiltY, maxTranslateX, maxTranslateY };

  const stop = useCallback(() => {
    if (frameRef.current !== null) {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    }
  }, []);

  const applyTransform = useCallback((card: HTMLDivElement, x: number, y: number) => {
    const { maxTiltX: tiltX, maxTiltY: tiltY, maxTranslateX: transX, maxTranslateY: transY } =
      configRef.current;

    card.style.setProperty('--rx', `${(-y * tiltX).toFixed(2)}deg`);
    card.style.setProperty('--ry', `${(x * tiltY).toFixed(2)}deg`);
    card.style.setProperty('--tx', `${(x * transX).toFixed(2)}px`);
    card.style.setProperty('--ty', `${(y * transY).toFixed(2)}px`);
  }, []);

  const animate = useCallback(() => {
    const card = cardRef.current;
    if (!card || !enabledRef.current || !inViewRef.current) {
      frameRef.current = null;
      return;
    }

    const pointer = pointerRef.current;
    const dx = pointer.targetX - pointer.currentX;
    const dy = pointer.targetY - pointer.currentY;

    if (Math.abs(dx) <= SETTLE_THRESHOLD && Math.abs(dy) <= SETTLE_THRESHOLD) {
      pointer.currentX = pointer.targetX;
      pointer.currentY = pointer.targetY;
      applyTransform(card, pointer.currentX, pointer.currentY);
      frameRef.current = null;
      return;
    }

    pointer.currentX += dx * LERP_FACTOR;
    pointer.currentY += dy * LERP_FACTOR;
    applyTransform(card, pointer.currentX, pointer.currentY);

    frameRef.current = requestAnimationFrame(animate);
  }, [applyTransform]);

  const start = useCallback(() => {
    if (!enabledRef.current || !inViewRef.current) return;
    if (frameRef.current === null) {
      frameRef.current = requestAnimationFrame(animate);
    }
  }, [animate]);

  const resetCardStyles = useCallback(() => {
    pointerRef.current = { targetX: 0, targetY: 0, currentX: 0, currentY: 0 };
    const card = cardRef.current;
    if (!card) return;
    card.style.setProperty('--rx', '0deg');
    card.style.setProperty('--ry', '0deg');
    card.style.setProperty('--tx', '0px');
    card.style.setProperty('--ty', '0px');
    card.style.setProperty('--glare-opacity', '0');
  }, []);

  const handlePointerMove = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (!enabledRef.current || !inViewRef.current || event.pointerType === 'touch') return;

      const card = cardRef.current;
      if (!card) return;

      const rect = card.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const relX = event.clientX - rect.left;
      const relY = event.clientY - rect.top;

      // Normalized coordinates relative to the card center with slight overshoot for fluid edge approach.
      pointerRef.current.targetX = clamp((relX / rect.width) * 2 - 1, -POINTER_CLAMP, POINTER_CLAMP);
      pointerRef.current.targetY = clamp((relY / rect.height) * 2 - 1, -POINTER_CLAMP, POINTER_CLAMP);

      card.style.setProperty('--glare-x', `${clamp((relX / rect.width) * 100, 0, 100).toFixed(1)}%`);
      card.style.setProperty('--glare-y', `${clamp((relY / rect.height) * 100, 0, 100).toFixed(1)}%`);
      card.style.setProperty('--glare-opacity', '1');

      start();
    },
    [start],
  );

  const handlePointerLeave = useCallback(() => {
    pointerRef.current.targetX = 0;
    pointerRef.current.targetY = 0;
    cardRef.current?.style.setProperty('--glare-opacity', '0');

    if (enabledRef.current && inViewRef.current) {
      start();
    } else {
      stop();
      resetCardStyles();
    }
  }, [resetCardStyles, start, stop]);

  useEffect(() => {
    const hoverable = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    const update = () => {
      enabledRef.current =
        hoverable.matches && !reducedMotion.matches && window.innerWidth >= 768;
      if (!enabledRef.current) {
        stop();
        resetCardStyles();
      }
    };

    update();
    hoverable.addEventListener('change', update);
    reducedMotion.addEventListener('change', update);
    window.addEventListener('resize', update);

    let observer: IntersectionObserver | null = null;
    const card = cardRef.current;
    if (card && typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          const isVisible = entries[0]?.isIntersecting ?? true;
          inViewRef.current = isVisible;
          if (!isVisible) {
            stop();
          } else if (enabledRef.current) {
            const p = pointerRef.current;
            if (
              Math.abs(p.targetX - p.currentX) > SETTLE_THRESHOLD ||
              Math.abs(p.targetY - p.currentY) > SETTLE_THRESHOLD
            ) {
              start();
            }
          }
        },
        { threshold: 0.05 },
      );
      observer.observe(card);
    }

    return () => {
      hoverable.removeEventListener('change', update);
      reducedMotion.removeEventListener('change', update);
      window.removeEventListener('resize', update);
      observer?.disconnect();
      stop();
    };
  }, [resetCardStyles, start, stop]);

  return (
    <div
      className={`tilt-stage ${stageClassName}`.trim()}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onPointerCancel={handlePointerLeave}
    >
      <div ref={cardRef} className={`tilt-card ${className}`.trim()}>
        {children}
      </div>
    </div>
  );
};

export default TiltCard;
