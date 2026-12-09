'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { isPortfolioSandboxPath } from '../../../shared';
import {
  PORTFOLIO_INTRO_ATTR,
  PORTFOLIO_INTRO_EXIT_MS,
  PORTFOLIO_INTRO_HOLD_MS,
} from '../constants';

export type IntroPhase = 'idle' | 'active' | 'exiting' | 'done';

/**
 * Controla el ciclo de vida de la pantalla de bienvenida (splash) del portafolio
 * en coordinación con el script síncrono pre-paint de layout.tsx (0 ms FOUC).
 *
 * - En SSR y en el primer render del cliente (`phase === 'idle'`), el componente
 *   permanece montado y su visibilidad está gobernada 100% por CSS (`data-portfolio-intro`).
 * - Se ejecuta en cada carga completa del documento (entrada o recarga F5) y no se repite
 *   al navegar entre secciones SPA del portafolio ni al cambiar tema/idioma.
 * - Al finalizar la animación, remueve el atributo de <html> y desmonta limpiamente el DOM.
 */
export function usePortfolioIntro() {
  const pathname = usePathname();
  const [phase, setPhase] = useState<IntroPhase>('idle');
  const holdTimerRef = useRef<number | null>(null);
  const exitTimerRef = useRef<number | null>(null);
  const isExitingRef = useRef<boolean>(false);

  const clearTimers = useCallback(() => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (exitTimerRef.current !== null) {
      window.clearTimeout(exitTimerRef.current);
      exitTimerRef.current = null;
    }
  }, []);

  const beginExit = useCallback(() => {
    if (isExitingRef.current) return;
    isExitingRef.current = true;
    clearTimers();

    document.documentElement.setAttribute(PORTFOLIO_INTRO_ATTR, 'exiting');
    setPhase('exiting');

    exitTimerRef.current = window.setTimeout(() => {
      document.documentElement.removeAttribute(PORTFOLIO_INTRO_ATTR);
      setPhase('done');
    }, PORTFOLIO_INTRO_EXIT_MS);
  }, [clearTimers]);

  const dismiss = useCallback(() => {
    beginExit();
  }, [beginExit]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const attrState = document.documentElement.getAttribute(PORTFOLIO_INTRO_ATTR);
    if (isPortfolioSandboxPath(pathname) || attrState !== 'active') {
      document.documentElement.removeAttribute(PORTFOLIO_INTRO_ATTR);
      setPhase('done');
      return;
    }

    setPhase('active');
    holdTimerRef.current = window.setTimeout(() => {
      beginExit();
    }, PORTFOLIO_INTRO_HOLD_MS);

    return () => {
      clearTimers();
    };
  }, [pathname, beginExit, clearTimers]);

  useEffect(() => {
    if (phase !== 'active') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        dismiss();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [phase, dismiss]);

  return {
    phase,
    shouldRender: phase !== 'done',
    isExiting: phase === 'exiting',
    dismiss,
  };
}
