export type CompanionLocale = 'en' | 'es';

export interface LocalizedText {
  en: string;
  es: string;
}

export interface CompanionPublicationEntry {
  id: string;
  portal_slug: string;
  shared_guide?: string;
  title?: LocalizedText;
  summary?: LocalizedText;
  cta_label?: LocalizedText;
  shared_guide_label?: LocalizedText;
  en: string;
  es: string;
}

export interface CompanionSharedGuideEntry {
  id: string;
  title?: LocalizedText;
  en: string;
  es: string;
}

export interface CompanionRepoManifest {
  schema_version: number;
  shared_guides?: CompanionSharedGuideEntry[];
  publications: CompanionPublicationEntry[];
}

export interface CompanionLabLink {
  id: string;
  portalSlug: string;
  locale: CompanionLocale;
  repoPath: string;
  labUrl: string;
  repoRootUrl: string;
  vmGuideUrl?: string;
  vmGuideLabel?: string;
  title?: string;
  summary?: string;
  ctaLabel?: string;
}

export const COMPANION_REPO_BASE_URL = 'https://github.com/JorgeDoicela/doiceladev';
export const COMPANION_MANIFEST_URL =
  'https://raw.githubusercontent.com/JorgeDoicela/doiceladev/main/i18n-manifest.json';

const MANIFEST_REVALIDATE_SECONDS = 3600;
const MANIFEST_TIMEOUT_MS = 3000;

function normalizeLocale(locale: string): CompanionLocale {
  return locale === 'es' ? 'es' : 'en';
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isLocalizedText(value: unknown): value is LocalizedText {
  if (!value || typeof value !== 'object') return false;
  const obj = value as Record<string, unknown>;
  return isNonEmptyString(obj.en) && isNonEmptyString(obj.es);
}

function isPublicationEntry(value: unknown): value is CompanionPublicationEntry {
  if (!value || typeof value !== 'object') return false;
  const entry = value as Record<string, unknown>;
  return (
    isNonEmptyString(entry.id) &&
    isNonEmptyString(entry.portal_slug) &&
    isNonEmptyString(entry.en) &&
    isNonEmptyString(entry.es) &&
    (entry.shared_guide === undefined || isNonEmptyString(entry.shared_guide)) &&
    (entry.title === undefined || isLocalizedText(entry.title)) &&
    (entry.summary === undefined || isLocalizedText(entry.summary)) &&
    (entry.cta_label === undefined || isLocalizedText(entry.cta_label)) &&
    (entry.shared_guide_label === undefined ||
      isLocalizedText(entry.shared_guide_label))
  );
}

function isSharedGuideEntry(value: unknown): value is CompanionSharedGuideEntry {
  if (!value || typeof value !== 'object') return false;
  const entry = value as Record<string, unknown>;
  return (
    isNonEmptyString(entry.id) &&
    isNonEmptyString(entry.en) &&
    isNonEmptyString(entry.es) &&
    (entry.title === undefined || isLocalizedText(entry.title))
  );
}

function isCompanionRepoManifest(value: unknown): value is CompanionRepoManifest {
  if (!value || typeof value !== 'object') return false;
  const manifest = value as Record<string, unknown>;
  if (typeof manifest.schema_version !== 'number') return false;
  if (!Array.isArray(manifest.publications)) return false;
  if (!manifest.publications.every(isPublicationEntry)) return false;
  if (
    manifest.shared_guides !== undefined &&
    (!Array.isArray(manifest.shared_guides) ||
      !manifest.shared_guides.every(isSharedGuideEntry))
  ) {
    return false;
  }
  return true;
}

export function getCompanionRepoRootUrl(locale: string): string {
  return normalizeLocale(locale) === 'es'
    ? `${COMPANION_REPO_BASE_URL}/blob/main/README.es.md`
    : COMPANION_REPO_BASE_URL;
}

async function fetchCompanionManifest(): Promise<CompanionRepoManifest | null> {
  try {
    const res = await fetch(COMPANION_MANIFEST_URL, {
      next: { revalidate: MANIFEST_REVALIDATE_SECONDS },
      signal: AbortSignal.timeout(MANIFEST_TIMEOUT_MS),
    });
    if (!res.ok) return null;
    const data: unknown = await res.json();
    return isCompanionRepoManifest(data) ? data : null;
  } catch {
    return null;
  }
}

/**
 * Resuelve el enlace al laboratorio practico correspondiente en JorgeDoicela/doiceladev
 * a partir del `i18n-manifest.json` remoto, segun el slug canonico del portal y el idioma activo.
 */
export async function resolveCompanionLab(
  portalSlug: string,
  locale: string,
): Promise<CompanionLabLink | null> {
  if (!portalSlug.trim()) return null;

  const manifest = await fetchCompanionManifest();
  if (!manifest) return null;

  const match = manifest.publications.find(
    (pub) => pub.portal_slug === portalSlug,
  );
  if (!match) return null;

  const lang = normalizeLocale(locale);
  const repoPath = match[lang];
  const vmGuide = match.shared_guide
    ? manifest.shared_guides?.find((guide) => guide.id === match.shared_guide)
    : undefined;

  return {
    id: match.id,
    portalSlug: match.portal_slug,
    locale: lang,
    repoPath,
    labUrl: `${COMPANION_REPO_BASE_URL}/tree/main/${repoPath}`,
    repoRootUrl: getCompanionRepoRootUrl(lang),
    vmGuideUrl: vmGuide
      ? `${COMPANION_REPO_BASE_URL}/blob/main/${vmGuide[lang]}`
      : undefined,
    vmGuideLabel: match.shared_guide_label?.[lang] ?? vmGuide?.title?.[lang],
    title: match.title?.[lang],
    summary: match.summary?.[lang],
    ctaLabel: match.cta_label?.[lang],
  };
}
