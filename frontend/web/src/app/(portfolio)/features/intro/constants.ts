/**
 * Constantes compartidas del ciclo de vida pre-paint y cliente del Intro Splash.
 * Fuente única de verdad entre el micro-script de <head>, globals.css y usePortfolioIntro.
 */
export const PORTFOLIO_INTRO_ATTR = 'data-portfolio-intro';
export const PORTFOLIO_INTRO_HOLD_MS = 1350;
export const PORTFOLIO_INTRO_EXIT_MS = 520;

/**
 * Genera el micro-script síncrono inline para <head> que evalúa en 0 ms (antes del First Paint)
 * si corresponde mostrar el splash de bienvenida, erradicando el FOUC SSR -> Hidratación.
 *
 * - Se activa en cada carga completa del documento (entrada inicial o recarga F5),
 *   y NO se repite en navegaciones SPA internas entre rutas del portafolio.
 * - Omite automáticamente rutas /sandbox y usuarios con prefers-reduced-motion: reduce.
 * - Los crawlers/bots sin JS no ejecutan este script, por lo que el overlay permanece en display:none.
 */
export function getPortfolioIntroPrePaintScript(): string {
  return `(function(){try{var p=window.location.pathname||'';if(p.indexOf('/sandbox')===0||p.indexOf('/portfolio/sandbox')===0)return;if(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;document.documentElement.setAttribute('${PORTFOLIO_INTRO_ATTR}','active');}catch(e){}})();`;
}
