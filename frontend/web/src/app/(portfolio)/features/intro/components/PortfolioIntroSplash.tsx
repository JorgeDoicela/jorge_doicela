'use client';

import React from 'react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { usePortfolioIntro } from '../hooks/usePortfolioIntro';

/**
 * PortfolioIntroSplash
 * Pantalla de bienvenida fiel al sistema de diseño Dark Luxury del portafolio:
 * encuadre close-up full-bleed en monocromo sobrio, tokens CSS nativos y la misma
 * tipografía editorial (Geist extralight + degradado dorado + Geist Mono) del Hero.
 */
export function PortfolioIntroSplash() {
  const t = useTranslations('Intro');
  const { isVisible, isExiting, dismiss } = usePortfolioIntro();

  if (!isVisible) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('ariaLabel')}
      onClick={dismiss}
      className={`fixed inset-0 z-[10000] overflow-hidden bg-background text-foreground select-none cursor-pointer transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-[transform,opacity] ${
        isExiting
          ? '-translate-y-full opacity-0 pointer-events-none'
          : 'translate-y-0 opacity-100'
      }`}
    >
      {/* Encuadre close-up full-bleed en monocromo sobrio */}
      <div
        className={`absolute inset-0 transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          isExiting ? 'scale-105' : 'scale-100'
        }`}
        aria-hidden="true"
      >
        <Image
          src="/portfolio/images/perfil.webp"
          alt={t('portraitAlt')}
          fill
          priority
          sizes="100vw"
          className="object-cover object-[50%_72%] grayscale contrast-[1.55] brightness-[0.5] portfolio-intro-portrait"
        />
      </div>

      {/* Viñeta perimetral y fundido hacia var(--background) sin elementos ajenos */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 72% 66% at 50% 44%, transparent 15%, var(--background) 92%)',
        }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none bg-gradient-to-b from-background/55 via-background/65 to-background"
      />

      {/* Tipografía idéntica al Hero del portafolio (Geist Sans extralight + Geist Mono + tokens dorados) */}
      <div className="relative z-10 h-full w-full flex flex-col items-center justify-center px-6 text-center">
        <span className="font-mono text-xs sm:text-sm md:text-[15px] tracking-[0.36em] uppercase text-gold-300 mb-3 portfolio-intro-fade-up">
          {t('label')}
        </span>

        <h2
          className="text-4xl sm:text-5xl md:text-6xl lg:text-[4.25rem] font-extralight tracking-[0.15em] uppercase text-gold-gradient bg-gradient-to-r from-gold-100 via-gold-300 to-gold-200 bg-clip-text text-transparent portfolio-intro-fade-up"
          style={{ animationDelay: '90ms' }}
        >
          {t('name')}
        </h2>

        {/* Línea hairline dorada usando tokens del sistema */}
        <div
          className="mt-6 w-48 sm:w-64 md:w-72 h-px bg-border-gold/70 overflow-hidden rounded-full"
          aria-hidden="true"
        >
          <div className="h-full w-full origin-left bg-gradient-to-r from-gold-500 via-gold-100 to-gold-300 portfolio-intro-line" />
        </div>
      </div>
    </div>
  );
}
