import { formatCompactNumber } from './numberFormat';
import type { PublicStatItem, PublicStatSourceKey, PublicStats } from '../types/academy';

export interface LiveStatFallbacks {
  totalCourses: number;
  registeredStudents: number;
  expertInstructors: number;
  successfulEnrollments: number;
}

const DEFAULT_STAT_DEFINITIONS: Array<{
  id: string;
  sourceKey: PublicStatSourceKey;
  label: string;
}> = [
  { id: 'stat_total_courses', sourceKey: 'totalCourses', label: 'Professional Courses' },
  { id: 'stat_expert_instructors', sourceKey: 'expertInstructors', label: 'Expert Instructors' },
  { id: 'stat_registered_students', sourceKey: 'registeredStudents', label: 'Happy Students' },
  {
    id: 'stat_successful_enrollments',
    sourceKey: 'successfulEnrollments',
    label: 'Success Rate',
  },
];

export const DEFAULT_SHOWCASE_STAT_ITEMS: PublicStatItem[] = [
  {
    id: 'stat_total_courses',
    label: 'Professional Courses',
    value: '15+',
    order: 0,
    sourceKey: 'totalCourses',
  },
  {
    id: 'stat_expert_instructors',
    label: 'Expert Instructors',
    value: '50+',
    order: 1,
    sourceKey: 'expertInstructors',
  },
  {
    id: 'stat_registered_students',
    label: 'Happy Students',
    value: '10000+',
    order: 2,
    sourceKey: 'registeredStudents',
  },
  {
    id: 'stat_successful_enrollments',
    label: 'Success Rate',
    value: '95%',
    order: 3,
    sourceKey: 'successfulEnrollments',
  },
];

export function createStatItemId(): string {
  return `stat_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function buildDefaultPublicStatItems(fallbacks: LiveStatFallbacks): PublicStatItem[] {
  return DEFAULT_STAT_DEFINITIONS.map((def, idx) => ({
    id: def.id,
    label: def.label,
    value: String(Math.max(0, Math.floor(Number(fallbacks[def.sourceKey]) || 0))),
    order: idx,
    sourceKey: def.sourceKey,
  }));
}

function sanitizeStatItem(raw: Partial<PublicStatItem>, idx: number): PublicStatItem {
  const item: PublicStatItem = {
    id:
      typeof raw.id === 'string' && raw.id.trim().length > 0
        ? raw.id.trim().slice(0, 64)
        : `stat_item_${idx + 1}`,
    label:
      typeof raw.label === 'string' && raw.label.trim().length > 0
        ? raw.label.trim().slice(0, 120)
        : `Statistic ${idx + 1}`,
    value: raw.value !== undefined && raw.value !== null ? String(raw.value).slice(0, 120) : '',
    order: typeof raw.order === 'number' && Number.isFinite(raw.order) ? raw.order : idx,
  };
  if (
    raw.sourceKey === 'totalCourses' ||
    raw.sourceKey === 'registeredStudents' ||
    raw.sourceKey === 'expertInstructors' ||
    raw.sourceKey === 'successfulEnrollments'
  ) {
    item.sourceKey = raw.sourceKey;
  }
  return item;
}

export function resolvePublicStatItems(
  stats: PublicStats | null | undefined,
  _fallbacks: LiveStatFallbacks
): PublicStatItem[] {
  if (stats && Array.isArray(stats.items)) {
    return stats.items
      .map((item, idx) => sanitizeStatItem(item, idx))
      .sort((a, b) => a.order - b.order)
      .map((item, idx) => ({ ...item, order: idx }));
  }

  return DEFAULT_SHOWCASE_STAT_ITEMS.map((item) => ({ ...item }));
}

function extractNumericFallback(val: string | undefined): number {
  if (!val) return 0;
  const cleaned = val.replace(/,/g, '').trim();
  const match = cleaned.match(/^(\d+(?:\.\d+)?)/);
  if (!match) return 0;
  const num = Number(match[1]);
  return Number.isFinite(num) && num >= 0 ? num : 0;
}

export function buildPublicStatsPayload(
  items: PublicStatItem[]
): Omit<PublicStats, 'statsId' | 'updatedAt'> {
  const normalized: PublicStatItem[] = items
    .slice(0, 100)
    .map((item, idx) => sanitizeStatItem({ ...item, order: idx }, idx));

  const findByKey = (key: PublicStatSourceKey) =>
    normalized.find((item) => item.sourceKey === key)?.value;

  return {
    items: normalized,
    totalCourses: extractNumericFallback(findByKey('totalCourses')),
    registeredStudents: extractNumericFallback(findByKey('registeredStudents')),
    expertInstructors: extractNumericFallback(findByKey('expertInstructors')),
    successfulEnrollments: extractNumericFallback(findByKey('successfulEnrollments')),
  };
}

/**
 * Formats pure non-negative integers via global Dynamic Number Formatting (e.g. "10000" -> "10K"),
 * while rendering alphanumeric strings and special-symbol values ("500+", "98.5%", "Level 5", "500+ Courses") verbatim.
 */
export function formatStatDisplayValue(rawValue: string | number | undefined | null): string {
  if (rawValue === undefined || rawValue === null) return '0';
  if (typeof rawValue === 'number') {
    return formatCompactNumber(rawValue);
  }
  const trimmed = rawValue.trim();
  if (!trimmed) return '—';
  if (/^\d+$/.test(trimmed)) {
    return formatCompactNumber(Number(trimmed));
  }
  return rawValue;
}
