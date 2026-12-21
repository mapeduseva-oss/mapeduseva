import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useSettings } from '../contexts/SettingsContext';
import { BRAND_LOGO_PATH, BRAND_PARENT_UNIT } from '../data/demoSeedData';
import { safeJsonLdStringify, sanitizeSafeExternalHttpUrl, sanitizeSafeHref } from '../utils/safeUrl';
import type { Course } from '../types/academy';

export interface SeoHeadProps {
  title?: string;
  description?: string;
  image?: string;
  imageAlt?: string;
  type?: 'website' | 'article';
  canonicalPath?: string;
  noIndex?: boolean;
  structuredData?: Record<string, unknown> | null;
}

const MANAGED_JSONLD_ID = 'academy-structured-data';

function upsertMetaTag(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertLinkTag(rel: string, href: string) {
  let el = document.head.querySelector(`link[rel="${rel}"]`) as HTMLLinkElement | null;
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export function resolveAbsoluteUrl(pathOrUrl: string | undefined, fallbackPath: string): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const candidate = (pathOrUrl || '').trim() || fallbackPath;
  const external = sanitizeSafeExternalHttpUrl(candidate);
  if (external) return external;
  const safeRelative = sanitizeSafeHref(candidate, { allowRelative: true });
  const chosen = safeRelative || fallbackPath;
  if (!origin) return chosen;
  try {
    const resolved = new URL(chosen.startsWith('/') ? chosen : `/${chosen}`, origin);
    if (resolved.protocol !== 'https:' && resolved.protocol !== 'http:') return `${origin}${fallbackPath.startsWith('/') ? fallbackPath : `/${fallbackPath}`}`;
    return resolved.toString();
  } catch {
    return `${origin}${fallbackPath.startsWith('/') ? fallbackPath : `/${fallbackPath}`}`;
  }
}

export function truncateAtWordBoundary(text: string, maxLength = 160): string {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (normalized.length <= maxLength) return normalized;
  const slice = normalized.slice(0, maxLength - 1);
  const lastSpace = slice.lastIndexOf(' ');
  const cut = lastSpace > Math.floor(maxLength * 0.65) ? slice.slice(0, lastSpace) : slice;
  return `${cut.replace(/[.,;:\s-]+$/, '')}…`;
}

export function buildCourseSeoDescription(
  course: Pick<Course, 'title' | 'shortDescription' | 'description' | 'seoDescription' | 'instructorName'>,
  resolvedInstructorName?: string
): string {
  const instructor = (resolvedInstructorName || course.instructorName || "Professional's Academy Faculty").trim();
  const rawSummary = (
    course.seoDescription ||
    course.shortDescription ||
    course.description ||
    ''
  )
    .replace(/\s+/g, ' ')
    .trim();

  const lowerSummary = rawSummary.toLowerCase();
  const hasInstructor = instructor && lowerSummary.includes(instructor.toLowerCase());
  const hasTitle = course.title && lowerSummary.includes(course.title.toLowerCase());

  let composed = rawSummary;
  if (!hasTitle && !hasInstructor) {
    composed = `Enroll in ${course.title} taught by ${instructor}. ${rawSummary}`;
  } else if (!hasInstructor) {
    composed = `${course.title} by ${instructor} — ${rawSummary}`;
  } else if (!hasTitle) {
    composed = `${course.title}: ${rawSummary}`;
  }

  return truncateAtWordBoundary(composed, 160);
}

export function SeoHead({
  title,
  description,
  image,
  imageAlt,
  type = 'website',
  canonicalPath,
  noIndex = false,
  structuredData,
}: SeoHeadProps) {
  const { settings } = useSettings();
  const location = useLocation();

  const siteTitle = settings.siteName || "Professional's Academy";
  const siteBrand = `${siteTitle} — ${BRAND_PARENT_UNIT}`;
  const finalTitle = title ? title.trim() : `${siteTitle} — ${BRAND_PARENT_UNIT}`;
  const fallbackDesc =
    settings.seoDescription ||
    `${siteTitle} (${BRAND_PARENT_UNIT}) offers structured mentor-led courses, study materials, mock exams, and verified certificates.`;
  const finalDescription = truncateAtWordBoundary(description || fallbackDesc, 160);
  const fallbackLogo = settings.logo || BRAND_LOGO_PATH;
  const absoluteImage = resolveAbsoluteUrl(image, fallbackLogo);
  const finalImageAlt = imageAlt || finalTitle;

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const path = canonicalPath || (typeof window !== 'undefined' ? window.location.pathname : location.pathname);
  const safePath = sanitizeSafeHref(path, { allowRelative: true }) || '/';
  const canonicalUrl = origin
    ? `${origin}${safePath.startsWith('/') ? safePath : `/${safePath}`}`
    : safePath;
  const serializedJsonLd = structuredData ? safeJsonLdStringify(structuredData) : '';

  useEffect(() => {
    document.title = finalTitle;

    upsertMetaTag('name', 'description', finalDescription);
    upsertMetaTag('name', 'robots', noIndex ? 'noindex, nofollow' : 'index, follow');

    upsertLinkTag('canonical', canonicalUrl);

    // OpenGraph tags
    upsertMetaTag('property', 'og:site_name', siteBrand);
    upsertMetaTag('property', 'og:type', type);
    upsertMetaTag('property', 'og:title', finalTitle);
    upsertMetaTag('property', 'og:description', finalDescription);
    upsertMetaTag('property', 'og:url', canonicalUrl);
    upsertMetaTag('property', 'og:image', absoluteImage);
    upsertMetaTag('property', 'og:image:alt', finalImageAlt);

    // Twitter / X card tags
    upsertMetaTag('name', 'twitter:card', 'summary_large_image');
    upsertMetaTag('name', 'twitter:title', finalTitle);
    upsertMetaTag('name', 'twitter:description', finalDescription);
    upsertMetaTag('name', 'twitter:image', absoluteImage);
    upsertMetaTag('name', 'twitter:image:alt', finalImageAlt);

    // Schema.org JSON-LD
    let scriptEl = document.getElementById(MANAGED_JSONLD_ID) as HTMLScriptElement | null;
    if (serializedJsonLd) {
      if (!scriptEl) {
        scriptEl = document.createElement('script');
        scriptEl.id = MANAGED_JSONLD_ID;
        scriptEl.type = 'application/ld+json';
        document.head.appendChild(scriptEl);
      }
      scriptEl.textContent = serializedJsonLd;
    } else if (scriptEl) {
      scriptEl.remove();
    }
  }, [
    finalTitle,
    finalDescription,
    noIndex,
    canonicalUrl,
    siteBrand,
    type,
    absoluteImage,
    finalImageAlt,
    serializedJsonLd,
  ]);

  return null;
}
