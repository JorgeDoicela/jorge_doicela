'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { isPortfolioSandboxPath } from '../../../shared';

export type IntroPhase = 'idle' | 'active' | 'exiting' | 'done';

const INTRO_STORAGE_KEY = 'portfolio_intro_seen_v1';
const INTRO_HOLD_MS = 1350;
const INTRO_EXIT_MS = 520;

/**
 * Controla el ciclo de vida de la pantalla de bienvenida (splash) del portafolio.
 * Se muestra una única vez por sesión de pestaña, omite rutas /sandbox y
 * se desmonta limpiamente del DOM tras la revelación o al ser descartada.
 */
export function usePortfolioIntro() {
  const pathname = usePathname();
  const [phase, setPhase] = useState<IntroPhase>('idle');
  const holdTimerRef = useRef<number | null>(null);
  const exitTimerRef = useRef<number | null>(null);

  const markSeen = useCallback(() => {
    try {
      window.sessionStorage.setItem(INTRO_STORAGE_KEY, '1');
    } catch {
      // Ignorar entornos con sessionStorage restringido
    }
  }, []);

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

  const dismiss = useCallback(() => {
    clearTimers();
    markSeen();
    setPhase((current) => {
      if (current === 'done' || current === 'exiting') return current;
      return 'exiting';
    });
    exitTimerRef.current = window.setTimeout(() => {
      setPhase('done');
    }, INTRO_EXIT_MS);
  }, [clearTimers, markSeen]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    if (isPortfolioSandboxPath(pathname)) {
      setPhase('done');
      return;
    }

    let alreadySeen = false;
    try {
      alreadySeen = window.sessionStorage.getItem(INTRO_STORAGE_KEY) === '1';
    } catch {
      alreadySeen = false;
    }

    if (alreadySeen) {
      setPhase('done');
      return;
    }

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      markSeen();
      setPhase('done');
      return;
    }

    setPhase('active');
    markSeen();

    holdTimerRef.current = window.setTimeout(() => {
      setPhase('exiting');
      exitTimerRef.current = window.setTimeout(() => {
        setPhase('done');
      }, INTRO_EXIT_MS);
    }, INTRO_HOLD_MS);

    return () => {
      clearTimers();
    };
  }, [pathname, markSeen, clearTimers]);

  useEffect(() => {
    if (phase !== 'active') return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        dismiss();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [phase, dismiss]);

  return {
    phase,
    isVisible: phase === 'active' || phase === 'exiting',
    isExiting: phase === 'exiting',
    dismiss,
  };
}
