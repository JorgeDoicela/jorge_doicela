import React from 'react';
import Image from 'next/image';

export type PortfolioLoadingVariant = 'splash' | 'route' | 'inline';
export type PortfolioLoadingProgressMode = 'timed' | 'indeterminate';

export interface PortfolioLoadingScreenProps {
  /** Variante visual y de posicionamiento dentro del portafolio */
  variant?: PortfolioLoadingVariant;
  /** Sobretítulo monoespaciado (ej. "Portafolio" o badge del módulo) */
  label: string;
  /** Título principal de la pantalla de carga o bienvenida */
  title: string;
  /** Subtítulo opcional de estado técnico */
  subtitle?: string;
  /** Etiqueta accesible para lectores de pantalla */
  ariaLabel: string;
  /** Ruta opcional del retrato editorial (solo usado habitualmente en variant="splash") */
  portraitSrc?: string;
  /** Texto alternativo del retrato */
  portraitAlt?: string;
  /** Modo de animación de la línea dorada: trazado único o pulso indeterminado continuo */
  progressMode?: PortfolioLoadingProgressMode;
  /** Estado de transición de salida (desplazamiento ascendente + opacidad) */
  isExiting?: boolean;
  /** Habilita el control de visibilidad pre-paint en 0 ms vía CSS (:root[data-portfolio-intro]) */
  prePaintControlled?: boolean;
  /** Callback opcional para descartar manualmente la pantalla (clic / botón accesible) */
  onDismiss?: () => void;
  /** Texto accesible del botón de omisión cuando onDismiss está definido */
  skipLabel?: string;
  /** Clases adicionales para el contenedor raíz */
  className?: string;
}

/**
 * PortfolioLoadingScreen
 * Primitiva UI reutilizable (capa shared/ui) del sistema de diseño Dark/Light Luxury.
 * Soporta tres contextos:
 *  - `splash`: bienvenida fullscreen de entrada inicial (compatible con control pre-paint).
 *  - `route`: pantalla completa ligera para transiciones Next.js App Router (`loading.tsx` / Suspense).
 *  - `inline`: overlay contenido para carga asíncrona de módulos (Terminal / Sandbox).
 */
export function PortfolioLoadingScreen({
  variant = 'route',
  label,
  title,
  subtitle,
  ariaLabel,
  portraitSrc,
  portraitAlt = '',
  progressMode = variant === 'splash' ? 'timed' : 'indeterminate',
  isExiting = false,
  prePaintControlled = false,
  onDismiss,
  skipLabel,
  className = '',
}: PortfolioLoadingScreenProps) {
  const isInteractive = typeof onDismiss === 'function';
  const isSplash = variant === 'splash';
  const isInline = variant === 'inline';

  const containerPosition = isInline
    ? 'absolute inset-0 z-20'
    : isSplash
      ? 'fixed inset-0 z-[10000]'
      : 'fixed inset-0 z-[9000]';

  const transitionClasses = isSplash
    ? `transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-[transform,opacity] ${
        isExiting
          ? '-translate-y-full opacity-0 pointer-events-none'
          : 'translate-y-0 opacity-100'
      }`
    : isExiting
      ? 'opacity-0 pointer-events-none transition-opacity duration-300'
      : 'opacity-100 transition-opacity duration-300';

  const prePaintClass = prePaintControlled ? 'portfolio-intro-splash' : '';
  const interactiveClass = isInteractive ? 'cursor-pointer' : '';

  return (
    <div
      role={isInteractive ? 'dialog' : 'status'}
      aria-modal={isInteractive ? 'true' : undefined}
      aria-live={isInteractive ? undefined : 'polite'}
      aria-busy={isInteractive ? undefined : 'true'}
      aria-label={ariaLabel}
      onClick={onDismiss}
      className={`${containerPosition} overflow-hidden bg-background text-foreground select-none ${transitionClasses} ${prePaintClass} ${interactiveClass} ${className}`.trim()}
    >
      {/* Fondo de retrato editorial opcional (modo splash) */}
      {portraitSrc ? (
        <div
          className={`absolute inset-0 transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            isExiting ? 'scale-105' : 'scale-100'
          }`}
          aria-hidden="true"
        >
          <Image
            src={portraitSrc}
            alt={portraitAlt}
            fill
            priority
            sizes="100vw"
            className="object-cover object-[50%_72%] grayscale contrast-[1.55] brightness-[0.5] portfolio-intro-portrait"
          />
        </div>
      ) : (
        /* Halo ambiental ultra sutil para no ensuciar el negro profundo Dark Luxury */
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse 46% 36% at 50% 48%, rgba(197, 168, 122, 0.05) 0%, transparent 72%)',
          }}
        />
      )}

      {/* Viñeta perimetral y fundido hacia var(--background) */}
      {portraitSrc && (
        <>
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
        </>
      )}

      {/* Contenido tipográfico centrado calibrado por contexto (splash / route / inline) */}
      <div className="relative z-10 h-full w-full flex flex-col items-center justify-center px-6 text-center">
        <span
          className={`font-mono uppercase text-gold-300/90 portfolio-intro-fade-up ${
            isSplash
              ? 'text-[11px] sm:text-xs md:text-[13px] tracking-[0.34em] mb-2.5'
              : isInline
                ? 'text-[10px] sm:text-[11px] tracking-[0.28em] mb-2'
                : 'text-[10px] sm:text-[11px] tracking-[0.34em] mb-2.5'
          }`}
        >
          {label}
        </span>

        {isSplash ? (
          <h2
            className="text-3xl sm:text-4xl md:text-5xl lg:text-[3.25rem] leading-[1.14] font-extralight tracking-[0.15em] uppercase text-gold-gradient bg-gradient-to-r from-gold-100 via-gold-300 to-gold-200 bg-clip-text text-transparent portfolio-intro-fade-up"
            style={{ animationDelay: '90ms' }}
          >
            {title}
          </h2>
        ) : (
          <p
            className={`${
              isInline
                ? 'text-base sm:text-lg md:text-xl tracking-[0.2em]'
                : 'text-lg sm:text-xl md:text-2xl tracking-[0.24em]'
            } leading-snug font-extralight uppercase text-gold-gradient bg-gradient-to-r from-gold-100 via-gold-300 to-gold-200 bg-clip-text text-transparent portfolio-intro-fade-up`}
            style={{ animationDelay: '70ms' }}
          >
            {title}
          </p>
        )}

        {subtitle && (
          <p
            className="mt-2.5 text-[11px] sm:text-xs font-mono text-muted/85 tracking-wide max-w-md portfolio-intro-fade-up"
            style={{ animationDelay: '120ms' }}
          >
            {subtitle}
          </p>
        )}

        {/* Línea hairline dorada usando tokens del sistema */}
        <div
          className={`${
            isSplash
              ? 'mt-5 w-40 sm:w-52 md:w-60'
              : isInline
                ? 'mt-4 w-32 sm:w-40'
                : 'mt-4 w-36 sm:w-44'
          } h-px bg-border-gold/70 overflow-hidden rounded-full relative`}
          aria-hidden="true"
        >
          {progressMode === 'timed' ? (
            <div className="h-full w-full origin-left bg-gradient-to-r from-gold-500 via-gold-100 to-gold-300 portfolio-intro-line" />
          ) : (
            <div className="h-full w-1/2 bg-gradient-to-r from-transparent via-gold-200 to-transparent portfolio-loading-indeterminate" />
          )}
        </div>

        {/* Botón accesible de omisión (invisible visualmente hasta recibir foco de teclado) */}
        {isInteractive && skipLabel && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDismiss();
            }}
            className="sr-only focus:not-sr-only focus:mt-6 font-mono text-xs uppercase tracking-[0.22em] text-gold-300 focus:outline-none focus:ring-1 focus:ring-gold-300 rounded px-3 py-1.5 cursor-pointer"
          >
            {skipLabel}
          </button>
        )}
      </div>
    </div>
  );
}
