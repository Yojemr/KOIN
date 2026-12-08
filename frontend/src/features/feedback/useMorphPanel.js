import { useCallback, useEffect, useRef } from 'react';

const OPEN_EASE = 'cubic-bezier(0.32, 0.72, 0, 1)';
const CLOSE_EASE = 'cubic-bezier(0.4, 0, 1, 1)';

function prefersReducedMotion() {
  return typeof window !== 'undefined'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function frameFor(panel, originRect) {
  const rect = panel.getBoundingClientRect();
  if (!rect.width || !rect.height) return null;
  return {
    scaleX: Math.max(0.02, originRect.width / rect.width),
    scaleY: Math.max(0.02, originRect.height / rect.height),
    x: originRect.left - rect.left,
    y: originRect.top - rect.top,
  };
}

/**
 * Anima un panel desde el rectángulo del elemento que lo abrió, como la
 * transición compartida de la app de referencia. Devuelve la referencia del
 * panel y una función de cierre que reproduce la animación a la inversa.
 */
export function useMorphPanel(originRect, onClose, {
  fullscreen = false,
  duration = 460,
  exitDuration = 220,
} = {}) {
  const panelRef = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const openAnimationRef = useRef(null);
  const exitingRef = useRef(false);

  useEffect(() => {
    const panel = panelRef.current;
    if (!panel || !originRect || prefersReducedMotion()) return undefined;
    panel.style.transformOrigin = 'top left';
    let animation = null;
    const frame = requestAnimationFrame(() => {
      const geometry = frameFor(panel, originRect);
      if (!geometry) return;
      animation = panel.animate(
        [
          {
            transform: `translate(${geometry.x}px, ${geometry.y}px) scale(${geometry.scaleX}, ${geometry.scaleY})`,
            opacity: fullscreen ? 0.7 : 0.3,
            borderRadius: fullscreen ? '40px' : '28px',
          },
          {
            transform: 'none',
            opacity: 1,
            borderRadius: getComputedStyle(panel).borderRadius,
          },
        ],
        { duration, easing: OPEN_EASE, fill: 'both' },
      );
      openAnimationRef.current = animation;
      animation.onfinish = () => {
        animation.cancel();
        if (openAnimationRef.current === animation) openAnimationRef.current = null;
      };
    });
    return () => {
      cancelAnimationFrame(frame);
      animation?.cancel();
      openAnimationRef.current = null;
    };
  }, [originRect, fullscreen, duration]);

  const requestClose = useCallback(() => {
    if (exitingRef.current) return;
    exitingRef.current = true;
    openAnimationRef.current?.cancel();
    const panel = panelRef.current;
    if (!panel || !originRect || prefersReducedMotion()) {
      closeRef.current?.();
      return;
    }
    const geometry = frameFor(panel, originRect);
    if (!geometry) {
      closeRef.current?.();
      return;
    }
    panel.style.transformOrigin = 'top left';
    const animation = panel.animate(
      [
        {
          transform: 'none',
          opacity: 1,
          borderRadius: getComputedStyle(panel).borderRadius,
        },
        {
          transform: `translate(${geometry.x}px, ${geometry.y}px) scale(${geometry.scaleX}, ${geometry.scaleY})`,
          opacity: fullscreen ? 0.35 : 0.15,
          borderRadius: fullscreen ? '40px' : '28px',
        },
      ],
      { duration: exitDuration, easing: CLOSE_EASE, fill: 'both' },
    );
    let safety = 0;
    animation.onfinish = () => {
      window.clearTimeout(safety);
      closeRef.current?.();
    };
    safety = window.setTimeout(() => closeRef.current?.(), exitDuration + 120);
  }, [originRect, fullscreen, exitDuration]);

  return { panelRef, requestClose };
}
