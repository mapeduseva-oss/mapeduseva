import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getDocsFromServer,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
  onSnapshot,
  Unsubscribe,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { resolveCheckoutPageConfig } from '../utils/checkoutDefaults';
import { resolveAboutSections } from '../utils/aboutSectionsDefaults';
import {
  resolveContactPageLayout,
  resolveDocumentSections,
  resolveTutorialsPageLayout,
} from '../utils/documentSectionsDefaults';
import {
  resolveHeaderBrandConfig,
  resolveHeaderNavConfig,
  resolvePageHeroManagerConfig,
} from '../utils/headerAndHeroDefaults';
import {
  resolveCourseQuickViewConfig,
  sanitizeCourseStyleConfig,
  sanitizePopupSections,
} from '../utils/coursePopupDefaults';
import type {
  ActivityLogItem,
  AdminUser,
  Assignment,
  AuditLog,
  Cart,
  Category,
  Certificate,
  Chapter,
  ContactMessage,
  Coupon,
  Course,
  CourseBundle,
  EmailLogItem,
  Enrollment,
  Instructor,
  InstructorPayout,
  JobApplication,
  Lesson,
  LessonContent,
  LessonProgress,
  NotificationItem,
  Order,
  Payment,
  PaymentGatewayProvider,
  PublicStats,
  Review,
  SchoolFeePayment,
  StudyMaterial,
  Submission,
  SupportTicket,
  TutorialItem,
  UserProfile,
  WebsiteSettings,
  WishlistItem,
} from '../types/academy';

export function makeId(prefix = 'id'): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export function slugify(text: string): string {
  return (text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'item';
}

export function normalizeCustomSlug(raw: string): string {
  const cleaned = (raw || '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[/?#]+/g, '')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'item';
}

// ---------- Website Settings & Stats ----------
export async function getWebsiteSettings(): Promise<WebsiteSettings | null> {
  try {
    const snap = await getDoc(doc(db, 'websiteSettings', 'main'));
    return snap.exists() ? (snap.data() as WebsiteSettings) : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, 'websiteSettings/main');
  }
}

function clampOptionalString(
  obj: Record<string, any>,
  key: string,
  maxLen: number
): void {
  if (typeof obj[key] === 'string' && obj[key].length > maxLen) {
    obj[key] = obj[key].slice(0, maxLen);
  }
}

export async function saveWebsiteSettings(settings: Partial<WebsiteSettings>): Promise<void> {
  const ref = doc(db, 'websiteSettings', 'main');
  const buildPayload = async (): Promise<Record<string, any>> => {
    const payload: Record<string, any> = {
      ...settings,
      settingsId: 'main',
      updatedAt: serverTimestamp(),
    };

    for (const key of Object.keys(payload)) {
      if (payload[key] === undefined) {
        delete payload[key];
      }
    }

    if (payload.showcaseConfig && typeof payload.showcaseConfig === 'object') {
      const stripUndefined = (value: unknown): unknown => {
        if (Array.isArray(value)) {
          return value.map((item) => stripUndefined(item)).filter((item) => item !== undefined);
        }
        if (value && typeof value === 'object') {
          const out: Record<string, unknown> = {};
          for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
            if (v !== undefined) {
              out[k] = stripUndefined(v);
            }
          }
          return out;
        }
        return value;
      };
      payload.showcaseConfig = stripUndefined(payload.showcaseConfig);
    }

    if (payload.checkoutPageConfig && typeof payload.checkoutPageConfig === 'object') {
      payload.checkoutPageConfig = stripUndefinedDeep(
        resolveCheckoutPageConfig(payload.checkoutPageConfig)
      );
    }

    if (payload.aboutSections && typeof payload.aboutSections === 'object') {
      payload.aboutSections = stripUndefinedDeep(
        resolveAboutSections(payload.aboutSections, settings)
      );
    }

    if (payload.contactPageLayout && typeof payload.contactPageLayout === 'object') {
      payload.contactPageLayout = stripUndefinedDeep(
        resolveContactPageLayout(payload.contactPageLayout, settings)
      );
    }

    if (Array.isArray(payload.contactDocumentSections)) {
      payload.contactDocumentSections = stripUndefinedDeep(
        resolveDocumentSections(payload.contactDocumentSections)
      );
    }

    if (payload.tutorialsPageLayout && typeof payload.tutorialsPageLayout === 'object') {
      payload.tutorialsPageLayout = stripUndefinedDeep(
        resolveTutorialsPageLayout(payload.tutorialsPageLayout, settings)
      );
    }

    if (Array.isArray(payload.tutorialDocumentSections)) {
      payload.tutorialDocumentSections = stripUndefinedDeep(
        resolveDocumentSections(payload.tutorialDocumentSections)
      );
    }

    if (Array.isArray(payload.categoriesDocumentSections)) {
      payload.categoriesDocumentSections = stripUndefinedDeep(
        resolveDocumentSections(payload.categoriesDocumentSections)
      );
    }

    if (payload.headerBrandConfig && typeof payload.headerBrandConfig === 'object') {
      payload.headerBrandConfig = stripUndefinedDeep(
        resolveHeaderBrandConfig(payload.headerBrandConfig)
      );
    }

    if (payload.headerNavConfig && typeof payload.headerNavConfig === 'object') {
      payload.headerNavConfig = stripUndefinedDeep(
        resolveHeaderNavConfig(payload.headerNavConfig)
      );
    }

    if (payload.pageHeroConfig && typeof payload.pageHeroConfig === 'object') {
      payload.pageHeroConfig = stripUndefinedDeep(
        resolvePageHeroManagerConfig(payload.pageHeroConfig)
      );
    }

    if (payload.courseQuickViewConfig && typeof payload.courseQuickViewConfig === 'object') {
      payload.courseQuickViewConfig = stripUndefinedDeep(
        resolveCourseQuickViewConfig(payload.courseQuickViewConfig)
      );
    }

    if (typeof payload.siteName === 'string') {
      const t = payload.siteName.trim().slice(0, 120);
      payload.siteName = t.length >= 2 ? t : "Professional's Academy";
    }
    if (typeof payload.tagline === 'string') {
      const t = payload.tagline.trim().slice(0, 200);
      payload.tagline = t.length >= 2 ? t : 'Learn Today, Lead Tomorrow.';
    }

    clampOptionalString(payload, 'footerCopyright', 300);
    clampOptionalString(payload, 'gstin', 20);
    clampOptionalString(payload, 'gstLegalName', 160);
    clampOptionalString(payload, 'gstSacCode', 20);
    clampOptionalString(payload, 'gstState', 80);
    clampOptionalString(payload, 'welcomeEmailFrom', 254);
    clampOptionalString(payload, 'welcomeEmailSubject', 200);
    clampOptionalString(payload, 'welcomeEmailBody', 3000);
    clampOptionalString(payload, 'tutorialsSectionTitle', 200);
    clampOptionalString(payload, 'tutorialsSectionSubtitle', 500);
    clampOptionalString(payload, 'whyChooseSectionTitle', 200);
    clampOptionalString(payload, 'whyChooseSectionSubtitle', 500);
    clampOptionalString(payload, 'learningJourneyTitle', 200);
    clampOptionalString(payload, 'learningJourneySubtitle', 500);
    clampOptionalString(payload, 'courseAgreementTitle', 180);
    clampOptionalString(payload, 'courseAgreementBody', 12000);
    clampOptionalString(payload, 'faqHeadline', 200);
    clampOptionalString(payload, 'faqSubtitle', 500);

    if (typeof payload.currency === 'string') {
      const c = payload.currency.trim().slice(0, 10);
      payload.currency = c.length >= 3 ? c : 'INR';
    }
    if (payload.gstMode !== undefined && payload.gstMode !== 'inclusive' && payload.gstMode !== 'exclusive') {
      payload.gstMode = 'inclusive';
    }
    if (typeof payload.gstRate === 'number' && Number.isFinite(payload.gstRate)) {
      payload.gstRate = Math.min(28, Math.max(0, payload.gstRate));
    } else if (payload.gstRate !== undefined) {
      delete payload.gstRate;
    }
    if (typeof payload.mapLat === 'number' && !Number.isFinite(payload.mapLat)) {
      payload.mapLat = 0;
    }
    if (typeof payload.mapLng === 'number' && !Number.isFinite(payload.mapLng)) {
      payload.mapLng = 0;
    }

    const listCaps: Record<string, number> = {
      whyChooseCards: 20,
      learningPathSteps: 20,
      allCoursesDocuments: 30,
      faqs: 100,
      teamMembers: 100,
      partners: 100,
      testimonials: 100,
      whyChooseUs: 30,
      achievements: 30,
      careersOpenings: 50,
      blogPosts: 100,
      socialPlatforms: 30,
      paymentGateways: 20,
      subscriptionPlans: 20,
      partnerSchools: 100,
    };
    for (const [k, maxLen] of Object.entries(listCaps)) {
      if (Array.isArray(payload[k]) && payload[k].length > maxLen) {
        payload[k] = payload[k].slice(0, maxLen);
      }
    }

    // Ensure required fields exist if creating websiteSettings/main or repairing a partial doc
    if (!payload.siteName || !payload.tagline) {
      try {
        const snap = await getDoc(ref);
        if (!snap.exists()) {
          payload.siteName = payload.siteName || "Professional's Academy";
          payload.tagline = payload.tagline || 'Learn Today, Lead Tomorrow.';
        } else {
          const data = snap.data() || {};
          if (typeof data.siteName !== 'string' || data.siteName.trim().length < 2) {
            payload.siteName = payload.siteName || "Professional's Academy";
          }
          if (typeof data.tagline !== 'string' || data.tagline.trim().length < 2) {
            payload.tagline = payload.tagline || 'Learn Today, Lead Tomorrow.';
          }
        }
      } catch {
        payload.siteName = payload.siteName || "Professional's Academy";
        payload.tagline = payload.tagline || 'Learn Today, Lead Tomorrow.';
      }
    }

    return payload;
  };

  let lastKeys: string[] = [];
  try {
    const payload = await buildPayload();
    lastKeys = Object.keys(payload);
    await setDoc(ref, payload, { merge: true });
  } catch (err) {
    const code = (err as { code?: string })?.code || '';
    const msg = err instanceof Error ? err.message : String(err);
    const isPermDenied =
      code === 'permission-denied' || msg.includes('Missing or insufficient permissions');

    // Retry once after forcing an ID token refresh (handles linked Google/Password email_verified claims)
    if (isPermDenied && auth.currentUser) {
      try {
        await auth.currentUser.getIdToken(true);
        const retryPayload = await buildPayload();
        lastKeys = Object.keys(retryPayload);
        await setDoc(ref, retryPayload, { merge: true });
        return;
      } catch (retryErr) {
        console.error('websiteSettings/main write failed after token refresh. Keys:', lastKeys, retryErr);
        handleFirestoreError(retryErr, OperationType.WRITE, 'websiteSettings/main');
      }
    }
    console.error('websiteSettings/main write failed. Keys:', lastKeys, err);
    handleFirestoreError(err, OperationType.WRITE, 'websiteSettings/main');
  }
}

export async function getPublicStats(): Promise<PublicStats | null> {
  try {
    const snap = await getDoc(doc(db, 'publicStats', 'main'));
    return snap.exists() ? (snap.data() as PublicStats) : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, 'publicStats/main');
  }
}

export async function syncPublicStats(stats: Omit<PublicStats, 'statsId' | 'updatedAt'>): Promise<void> {
  try {
    await setDoc(doc(db, 'publicStats', 'main'), {
      statsId: 'main',
      ...stats,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'publicStats/main');
  }
}

// ---------- Categories ----------
export async function getActiveCategories(): Promise<Category[]> {
  try {
    const q = query(collection(db, 'categories'), where('status', '==', 'active'));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as Category)
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'categories');
  }
}

export async function getAllCategories(): Promise<Category[]> {
  try {
    const snap = await getDocs(collection(db, 'categories'));
    return snap.docs
      .map((d) => d.data() as Category)
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'categories');
  }
}

export async function upsertCategory(
  cat: Omit<Category, 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<void> {
  try {
    if (isNew) {
      await setDoc(doc(db, 'categories', cat.categoryId), {
        ...cat,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'categories', cat.categoryId), {
        ...cat,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `categories/${cat.categoryId}`);
  }
}

export async function deleteCategory(categoryId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'categories', categoryId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `categories/${categoryId}`);
  }
}

// ---------- Instructors ----------
export async function getActiveInstructors(): Promise<Instructor[]> {
  try {
    const q = query(collection(db, 'instructors'), where('status', '==', 'active'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Instructor);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'instructors');
  }
}

export async function getAllInstructors(): Promise<Instructor[]> {
  try {
    const snap = await getDocs(collection(db, 'instructors'));
    return snap.docs.map((d) => d.data() as Instructor);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'instructors');
  }
}

export async function getInstructorById(instructorId: string): Promise<Instructor | null> {
  if (!instructorId) return null;
  try {
    const snap = await getDoc(doc(db, 'instructors', instructorId));
    return snap.exists() ? (snap.data() as Instructor) : null;
  } catch {
    return null;
  }
}

export async function upsertInstructor(
  inst: Omit<Instructor, 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<void> {
  try {
    if (isNew) {
      await setDoc(doc(db, 'instructors', inst.instructorId), {
        ...inst,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'instructors', inst.instructorId), {
        ...inst,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `instructors/${inst.instructorId}`);
  }
}

export async function deleteInstructor(instructorId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'instructors', instructorId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `instructors/${instructorId}`);
  }
}

// ---------- Courses ----------
export async function getPublishedCourses(): Promise<Course[]> {
  try {
    const q = query(collection(db, 'courses'), where('published', '==', true));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Course);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'courses');
  }
}

export async function getAllCourses(): Promise<Course[]> {
  try {
    const snap = await getDocs(collection(db, 'courses'));
    return snap.docs.map((d) => d.data() as Course);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'courses');
  }
}

export async function getInstructorCourses(uid: string): Promise<Course[]> {
  try {
    const q = query(collection(db, 'courses'), where('instructorUid', '==', uid));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Course);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'courses');
  }
}

export async function getCourseBySlug(slug: string): Promise<Course | null> {
  const key = (() => {
    try {
      return decodeURIComponent(slug || '').trim();
    } catch {
      return (slug || '').trim();
    }
  })();
  if (!key) return null;
  try {
    const q = query(
      collection(db, 'courses'),
      where('slug', '==', key),
      where('published', '==', true),
      limit(1)
    );
    const snap = await getDocs(q);
    return snap.empty ? null : (snap.docs[0].data() as Course);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'courses');
  }
}

export async function getCourseById(courseId: string): Promise<Course | null> {
  try {
    const snap = await getDoc(doc(db, 'courses', courseId));
    return snap.exists() ? (snap.data() as Course) : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `courses/${courseId}`);
  }
}

const ALLOWED_COURSE_KEYS = new Set([
  'courseId',
  'title',
  'subtitle',
  'slug',
  'shortDescription',
  'description',
  'thumbnail',
  'banner',
  'promoVideoUrl',
  'brochureUrl',
  'agreementTitle',
  'agreementUrl',
  'categoryId',
  'categoryName',
  'instructorId',
  'instructorUid',
  'instructorName',
  'price',
  'discountedPrice',
  'level',
  'deliveryMode',
  'batchSchedule',
  'accessValidity',
  'maxSeats',
  'enrollmentDeadline',
  'startDate',
  'endDate',
  'enrollmentOpenDate',
  'enrollmentCloseDate',
  'rescheduleNote',
  'isRescheduled',
  'duration',
  'language',
  'learningObjectives',
  'requirements',
  'targetAudience',
  'whatsIncluded',
  'topicsCovered',
  'popupSections',
  'courseStyle',
  'tags',
  'faqs',
  'featured',
  'published',
  'certificateEnabled',
  'enrollmentCount',
  'rating',
  'reviewCount',
  'seoTitle',
  'seoDescription',
  'isDemo',
]);

const ALLOWED_COURSE_LEVELS = new Set(['Beginner', 'Intermediate', 'Advanced', 'All Levels']);
const ALLOWED_DELIVERY_MODES = new Set(['Recorded', 'Live Cohort', 'Hybrid', 'Workshop']);

const utf8Encoder = new TextEncoder();

function utf8ByteLength(str: string): number {
  return utf8Encoder.encode(str).length;
}

function clampUtf8(str: string, maxBytes: number): string {
  if (utf8ByteLength(str) <= maxBytes) return str;
  // Fast conservative slice first, then trim tail chars if multi-byte pushed over maxBytes
  let out = str.slice(0, maxBytes);
  while (out.length > 0 && utf8ByteLength(out) > maxBytes) {
    out = out.slice(0, Math.max(0, out.length - Math.ceil((utf8ByteLength(out) - maxBytes) / 3)));
  }
  return out;
}

function sanitizeCoursePayload(
  course: Omit<Course, 'createdAt' | 'updatedAt'>
): Record<string, any> {
  const stripped = stripUndefinedDeep({ ...(course as Record<string, any>) });
  const clean: Record<string, any> = {};
  for (const [k, v] of Object.entries(stripped)) {
    if (ALLOWED_COURSE_KEYS.has(k) && v !== undefined) {
      clean[k] = v;
    }
  }

  const safeStr = (val: unknown, maxBytes: number, fallback = ''): string => {
    if (typeof val !== 'string') return fallback;
    const trimmed = val.trim();
    return trimmed ? clampUtf8(trimmed, maxBytes) : fallback;
  };

  clean.courseId = safeStr(clean.courseId, 128);
  clean.categoryId = safeStr(clean.categoryId, 128);
  clean.instructorId = safeStr(clean.instructorId, 128);
  clean.title = safeStr(clean.title, 180, 'Untitled Course');
  if (clean.title.length < 3) clean.title = 'Untitled Course';
  clean.slug = safeStr(clean.slug, 200, clean.courseId || 'course');
  if (clean.slug.length < 3) clean.slug = `${clean.slug}-crs`;
  clean.shortDescription = safeStr(clean.shortDescription, 400, clean.title);
  if (clean.shortDescription.length < 2) clean.shortDescription = clean.title;
  clean.description = safeStr(clean.description, 12000, clean.shortDescription);
  if (clean.description.length < 2) clean.description = clean.shortDescription;

  clean.price =
    typeof clean.price === 'number' && Number.isFinite(clean.price) && clean.price >= 0
      ? clean.price
      : 0;
  clean.discountedPrice =
    typeof clean.discountedPrice === 'number' &&
    Number.isFinite(clean.discountedPrice) &&
    clean.discountedPrice >= 0
      ? clean.discountedPrice
      : clean.price;
  if (clean.discountedPrice > clean.price) {
    clean.discountedPrice = clean.price;
  }

  clean.level = ALLOWED_COURSE_LEVELS.has(String(clean.level)) ? clean.level : 'All Levels';
  if ('deliveryMode' in clean) {
    if (ALLOWED_DELIVERY_MODES.has(String(clean.deliveryMode))) {
      clean.deliveryMode = String(clean.deliveryMode);
    } else {
      delete clean.deliveryMode;
    }
  }

  clean.duration = safeStr(clean.duration, 60, 'Self-paced');
  clean.language = safeStr(clean.language, 60, 'English');
  clean.featured = Boolean(clean.featured);
  clean.published = Boolean(clean.published);
  clean.certificateEnabled = Boolean(clean.certificateEnabled);

  if ('maxSeats' in clean) {
    if (typeof clean.maxSeats === 'number' && Number.isFinite(clean.maxSeats) && clean.maxSeats >= 0) {
      clean.maxSeats = Math.round(clean.maxSeats);
    } else if (clean.maxSeats !== null) {
      delete clean.maxSeats;
    }
  }
  for (const numKey of ['enrollmentCount', 'rating', 'reviewCount'] as const) {
    if (numKey in clean && clean[numKey] !== null) {
      if (typeof clean[numKey] !== 'number' || !Number.isFinite(clean[numKey])) {
        delete clean[numKey];
      }
    }
  }
  for (const boolKey of ['isRescheduled', 'isDemo'] as const) {
    if (boolKey in clean && clean[boolKey] !== null) {
      clean[boolKey] = Boolean(clean[boolKey]);
    }
  }

  for (const [strKey, maxBytes] of [
    ['subtitle', 200],
    ['thumbnail', 400000],
    ['banner', 400000],
    ['promoVideoUrl', 400000],
    ['brochureUrl', 400000],
    ['agreementTitle', 180],
    ['agreementUrl', 400000],
    ['categoryName', 100],
    ['instructorUid', 128],
    ['instructorName', 120],
    ['batchSchedule', 160],
    ['accessValidity', 80],
    ['enrollmentDeadline', 40],
    ['startDate', 40],
    ['endDate', 40],
    ['enrollmentOpenDate', 40],
    ['enrollmentCloseDate', 40],
    ['rescheduleNote', 300],
    ['seoTitle', 180],
    ['seoDescription', 400],
  ] as const) {
    if (strKey in clean) {
      clean[strKey] = safeStr(clean[strKey], maxBytes, '');
    }
  }

  for (const [listKey, maxItems] of [
    ['learningObjectives', 30],
    ['requirements', 30],
    ['targetAudience', 20],
    ['whatsIncluded', 20],
    ['tags', 15],
  ] as const) {
    if (listKey in clean) {
      clean[listKey] = Array.isArray(clean[listKey])
        ? clean[listKey]
            .filter((x: unknown): x is string => typeof x === 'string')
            .map((x: string) => clampUtf8(x.trim(), 300))
            .filter(Boolean)
            .slice(0, maxItems)
        : [];
    }
  }
  if ('faqs' in clean) {
    clean.faqs = Array.isArray(clean.faqs)
      ? clean.faqs
          .filter((f: unknown): f is Record<string, unknown> => Boolean(f && typeof f === 'object'))
          .map((f) => ({
            question: safeStr(f.question, 300, ''),
            answer: safeStr(f.answer, 2000, ''),
          }))
          .filter((f) => f.question && f.answer)
          .slice(0, 30)
      : [];
  }

  if ('topicsCovered' in clean) {
    clean.topicsCovered = Array.isArray(clean.topicsCovered)
      ? clean.topicsCovered
          .filter((x: unknown): x is string => typeof x === 'string')
          .map((x: string) => clampUtf8(x.trim(), 300))
          .filter(Boolean)
          .slice(0, 40)
      : [];
  }
  if ('popupSections' in clean) {
    clean.popupSections = Array.isArray(clean.popupSections)
      ? stripUndefinedDeep(sanitizePopupSections(clean.popupSections))
      : [];
  }
  if (clean.courseStyle && typeof clean.courseStyle === 'object') {
    const sanitizedStyle = sanitizeCourseStyleConfig(clean.courseStyle);
    if (sanitizedStyle) {
      clean.courseStyle = stripUndefinedDeep(sanitizedStyle);
    } else {
      delete clean.courseStyle;
    }
  }

  return clean;
}

export async function upsertCourse(
  course: Omit<Course, 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<void> {
  const ref = doc(db, 'courses', course.courseId);
  const cleanCourse = sanitizeCoursePayload(course);

  const performWrite = async (createDoc: boolean) => {
    if (createDoc) {
      await setDoc(ref, {
        ...cleanCourse,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        ...cleanCourse,
        updatedAt: serverTimestamp(),
      });
    }
  };

  try {
    await performWrite(isNew);
  } catch (err) {
    const code = (err as { code?: string })?.code || '';
    const msg = err instanceof Error ? err.message : String(err);
    const isPermDenied =
      code === 'permission-denied' || msg.includes('Missing or insufficient permissions');
    const isNotFound = code === 'not-found';

    if (isNotFound && !isNew) {
      try {
        await performWrite(true);
        return;
      } catch (createErr) {
        handleFirestoreError(createErr, OperationType.WRITE, `courses/${course.courseId}`);
      }
    }

    if (isPermDenied && auth.currentUser) {
      try {
        await auth.currentUser.getIdTokenResult(true);
        let shouldCreate = isNew;
        if (!isNew) {
          try {
            const snap = await getDoc(ref);
            shouldCreate = !snap.exists();
          } catch {
            shouldCreate = false;
          }
        }
        await performWrite(shouldCreate);
        return;
      } catch (retryErr) {
        handleFirestoreError(retryErr, OperationType.WRITE, `courses/${course.courseId}`);
      }
    }

    handleFirestoreError(err, OperationType.WRITE, `courses/${course.courseId}`);
  }
}

export async function deleteCourse(courseId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'courses', courseId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `courses/${courseId}`);
  }
}

// ---------- Course Bundles ----------
export async function getPublishedBundles(): Promise<CourseBundle[]> {
  try {
    const q = query(collection(db, 'courseBundles'), where('published', '==', true));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as CourseBundle);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'courseBundles');
  }
}

export async function getAllBundles(): Promise<CourseBundle[]> {
  try {
    const snap = await getDocs(collection(db, 'courseBundles'));
    return snap.docs.map((d) => d.data() as CourseBundle);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'courseBundles');
  }
}

export async function getBundleBySlug(slug: string): Promise<CourseBundle | null> {
  const key = (() => {
    try {
      return decodeURIComponent(slug || '').trim();
    } catch {
      return (slug || '').trim();
    }
  })();
  if (!key) return null;
  try {
    const q = query(
      collection(db, 'courseBundles'),
      where('slug', '==', key),
      where('published', '==', true),
      limit(1)
    );
    const snap = await getDocs(q);
    return snap.empty ? null : (snap.docs[0].data() as CourseBundle);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'courseBundles');
  }
}

export async function getBundleById(bundleId: string): Promise<CourseBundle | null> {
  try {
    const snap = await getDoc(doc(db, 'courseBundles', bundleId));
    return snap.exists() ? (snap.data() as CourseBundle) : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `courseBundles/${bundleId}`);
  }
}

export async function upsertBundle(
  bundle: Omit<CourseBundle, 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<void> {
  try {
    if (isNew) {
      await setDoc(doc(db, 'courseBundles', bundle.bundleId), {
        ...bundle,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'courseBundles', bundle.bundleId), {
        ...bundle,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `courseBundles/${bundle.bundleId}`);
  }
}

export async function deleteBundle(bundleId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'courseBundles', bundleId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `courseBundles/${bundleId}`);
  }
}

// ---------- Chapters, Lessons & Protected Lesson Content ----------
export async function getCourseChapters(courseId: string): Promise<Chapter[]> {
  try {
    const q = query(collection(db, 'chapters'), where('courseId', '==', courseId));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as Chapter)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'chapters');
  }
}

export async function upsertChapter(
  chapter: Omit<Chapter, 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<void> {
  try {
    if (isNew) {
      await setDoc(doc(db, 'chapters', chapter.chapterId), {
        ...chapter,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'chapters', chapter.chapterId), {
        ...chapter,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `chapters/${chapter.chapterId}`);
  }
}

export async function deleteChapter(chapterId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'chapters', chapterId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `chapters/${chapterId}`);
  }
}

export async function getCourseLessons(courseId: string, includeUnpublished = false): Promise<Lesson[]> {
  try {
    const q = includeUnpublished
      ? query(collection(db, 'lessons'), where('courseId', '==', courseId))
      : query(
          collection(db, 'lessons'),
          where('courseId', '==', courseId),
          where('published', '==', true)
        );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as Lesson)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'lessons');
  }
}

export async function upsertLessonWithContent(
  lesson: Omit<Lesson, 'createdAt' | 'updatedAt'>,
  content: Omit<LessonContent, 'updatedAt'>,
  isNew: boolean
): Promise<void> {
  try {
    if (isNew) {
      await setDoc(doc(db, 'lessons', lesson.lessonId), {
        ...lesson,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'lessons', lesson.lessonId), {
        ...lesson,
        updatedAt: serverTimestamp(),
      });
    }
    await setDoc(doc(db, 'lessonContent', lesson.lessonId), {
      ...content,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `lessons/${lesson.lessonId}`);
  }
}

export async function getProtectedLessonContent(lessonId: string): Promise<LessonContent | null> {
  try {
    const snap = await getDoc(doc(db, 'lessonContent', lessonId));
    return snap.exists() ? (snap.data() as LessonContent) : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `lessonContent/${lessonId}`);
  }
}

export async function deleteLesson(lessonId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'lessons', lessonId));
    await deleteDoc(doc(db, 'lessonContent', lessonId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `lessons/${lessonId}`);
  }
}

// ---------- Enrollments & Progress ----------
export async function getStudentEnrollments(studentId: string): Promise<Enrollment[]> {
  try {
    const q = query(collection(db, 'enrollments'), where('studentId', '==', studentId));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Enrollment);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'enrollments');
  }
}

export async function getAllEnrollments(): Promise<Enrollment[]> {
  try {
    const snap = await getDocs(collection(db, 'enrollments'));
    return snap.docs.map((d) => d.data() as Enrollment);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'enrollments');
  }
}

export async function getSingleEnrollment(
  studentId: string,
  courseId: string
): Promise<Enrollment | null> {
  const id = `${studentId}_${courseId}`;
  try {
    const snap = await getDoc(doc(db, 'enrollments', id));
    return snap.exists() ? (snap.data() as Enrollment) : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `enrollments/${id}`);
  }
}

export function isPaidActiveEnrollment(enrollment: Enrollment | null | undefined): boolean {
  return Boolean(
    enrollment &&
      enrollment.paymentStatus === 'paid' &&
      (enrollment.enrollmentStatus === 'active' || enrollment.enrollmentStatus === 'completed')
  );
}

export async function adminCreateOrActivateEnrollment(params: {
  studentId: string;
  studentName: string;
  courseId: string;
  courseTitle: string;
  orderId: string;
  paymentStatus: 'paid' | 'pending' | 'refunded';
}): Promise<void> {
  const enrollmentId = `${params.studentId}_${params.courseId}`;
  try {
    await setDoc(
      doc(db, 'enrollments', enrollmentId),
      {
        enrollmentId,
        studentId: params.studentId,
        studentName: params.studentName,
        courseId: params.courseId,
        courseTitle: params.courseTitle,
        orderId: params.orderId,
        paymentStatus: params.paymentStatus,
        enrollmentStatus: params.paymentStatus === 'refunded' ? 'suspended' : 'active',
        progress: 0,
        enrolledAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `enrollments/${enrollmentId}`);
  }
}

export async function getStudentLessonProgress(
  studentId: string,
  courseId: string
): Promise<LessonProgress[]> {
  try {
    const q = query(
      collection(db, 'lessonProgress'),
      where('studentId', '==', studentId),
      where('courseId', '==', courseId)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as LessonProgress);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'lessonProgress');
  }
}

export async function markLessonProgress(params: {
  studentId: string;
  courseId: string;
  lessonId: string;
  completed: boolean;
  totalLessonsCount: number;
  completedLessonsCountAfterToggle: number;
}): Promise<number> {
  const progressId = `${params.studentId}_${params.lessonId}`;
  const enrollmentId = `${params.studentId}_${params.courseId}`;
  const pct =
    params.totalLessonsCount > 0
      ? Math.min(
          100,
          Math.round((params.completedLessonsCountAfterToggle / params.totalLessonsCount) * 100)
        )
      : 0;

  try {
    await setDoc(doc(db, 'lessonProgress', progressId), {
      progressId,
      studentId: params.studentId,
      courseId: params.courseId,
      lessonId: params.lessonId,
      completed: params.completed,
      completedAt: serverTimestamp(),
    });

    await updateDoc(doc(db, 'enrollments', enrollmentId), {
      progress: pct,
      lastLessonId: params.lessonId,
      updatedAt: serverTimestamp(),
    });
    return pct;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `lessonProgress/${progressId}`);
  }
}

// ---------- Orders, Payments & Coupons ----------
export async function createPendingOrderAndPayment(params: {
  orderId: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  studentMobile: string;
  billingAddress: string;
  items: Order['items'];
  subtotal: number;
  discount: number;
  tax: number;
  taxableAmount?: number;
  gstRate?: number;
  gstMode?: 'inclusive' | 'exclusive';
  gstEnabled?: boolean;
  sellerGstin?: string;
  sacCode?: string;
  totalAmount: number;
  couponCode?: string;
  gateway: PaymentGatewayProvider;
  paymentMethod?: string;
  gatewayOrderId?: string;
  gatewayTransactionId?: string;
}): Promise<void> {
  const paymentId = makeId('pay');
  try {
    await setDoc(doc(db, 'orders', params.orderId), {
      orderId: params.orderId,
      studentId: params.studentId,
      studentName: params.studentName,
      studentEmail: params.studentEmail,
      studentMobile: params.studentMobile,
      billingAddress: params.billingAddress,
      items: params.items,
      subtotal: params.subtotal,
      discount: params.discount,
      tax: params.tax,
      ...(typeof params.taxableAmount === 'number' ? { taxableAmount: params.taxableAmount } : {}),
      ...(typeof params.gstRate === 'number' ? { gstRate: params.gstRate } : {}),
      ...(params.gstMode ? { gstMode: params.gstMode } : {}),
      ...(typeof params.gstEnabled === 'boolean' ? { gstEnabled: params.gstEnabled } : {}),
      ...(params.sellerGstin ? { sellerGstin: params.sellerGstin.trim().slice(0, 20) } : {}),
      ...(params.sacCode ? { sacCode: params.sacCode.trim().slice(0, 20) } : {}),
      totalAmount: params.totalAmount,
      couponCode: params.couponCode || '',
      paymentStatus: 'pending',
      orderStatus: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await setDoc(doc(db, 'payments', paymentId), {
      paymentId,
      orderId: params.orderId,
      studentId: params.studentId,
      studentName: params.studentName,
      courseNames: params.items.map((i) => i.title).join(', ').slice(0, 480),
      gateway: params.gateway,
      paymentMethod: (params.paymentMethod || '').slice(0, 60),
      gatewayOrderId: params.gatewayOrderId || '',
      gatewayTransactionId: params.gatewayTransactionId || '',
      amount: params.totalAmount,
      currency: 'INR',
      status: 'pending',
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `orders/${params.orderId}`);
  }
}

export async function getStudentOrders(studentId: string): Promise<Order[]> {
  try {
    const q = query(collection(db, 'orders'), where('studentId', '==', studentId));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Order);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'orders');
  }
}

export async function getAllOrders(): Promise<Order[]> {
  try {
    const snap = await getDocs(collection(db, 'orders'));
    return snap.docs.map((d) => d.data() as Order);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'orders');
  }
}

export async function updateOrderAndApproveEnrollments(
  order: Order,
  paymentStatus: Order['paymentStatus'],
  orderStatus: Order['orderStatus']
): Promise<void> {
  try {
    await updateDoc(doc(db, 'orders', order.orderId), {
      paymentStatus,
      orderStatus,
      updatedAt: serverTimestamp(),
    });

    // Update matching payment docs
    const paySnap = await getDocs(
      query(collection(db, 'payments'), where('orderId', '==', order.orderId))
    );
    for (const p of paySnap.docs) {
      await updateDoc(p.ref, {
        status: paymentStatus === 'cancelled' ? 'failed' : paymentStatus,
        ...(paymentStatus === 'paid' ? { verifiedAt: serverTimestamp() } : {}),
      });
    }

    if (paymentStatus === 'paid') {
      const seenCourses = new Set<string>();
      for (const item of order.items) {
        if (item.itemType === 'tutorial' || item.itemType === 'plan') {
          continue;
        }
        if (
          item.itemType === 'bundle' &&
          Array.isArray(item.includedCourseIds) &&
          item.includedCourseIds.length > 0
        ) {
          for (let idx = 0; idx < item.includedCourseIds.length; idx++) {
            const cid = item.includedCourseIds[idx];
            if (!cid || seenCourses.has(cid)) continue;
            seenCourses.add(cid);
            await adminCreateOrActivateEnrollment({
              studentId: order.studentId,
              studentName: order.studentName,
              courseId: cid,
              courseTitle: item.includedCourseTitles?.[idx] || item.title,
              orderId: order.orderId,
              paymentStatus: 'paid',
            });
          }
        } else if (!seenCourses.has(item.courseId)) {
          seenCourses.add(item.courseId);
          await adminCreateOrActivateEnrollment({
            studentId: order.studentId,
            studentName: order.studentName,
            courseId: item.courseId,
            courseTitle: item.title,
            orderId: order.orderId,
            paymentStatus: 'paid',
          });
        }
      }
      void logUserActivity({
        action: `Order Paid & Enrolled (${order.items.map((i) => i.title).join(', ').slice(0, 80)})`,
        category: 'payment',
        userId: order.studentId,
        userEmail: order.studentEmail,
        userName: order.studentName,
        resourceType: 'order',
        resourceId: order.orderId,
        details: `Total INR ${order.totalAmount}`,
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `orders/${order.orderId}`);
  }
}

export async function getStudentPayments(studentId: string): Promise<Payment[]> {
  try {
    const q = query(collection(db, 'payments'), where('studentId', '==', studentId));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Payment);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'payments');
  }
}

export async function getAllPayments(): Promise<Payment[]> {
  try {
    const snap = await getDocs(collection(db, 'payments'));
    return snap.docs.map((d) => d.data() as Payment);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'payments');
  }
}

export async function validateCouponByCode(code: string): Promise<Coupon | null> {
  const trimmed = code.trim();
  if (!trimmed) return null;
  try {
    const exactQuery = query(
      collection(db, 'coupons'),
      where('code', '==', trimmed),
      where('status', '==', 'active'),
      limit(1)
    );
    const exactSnap = await getDocs(exactQuery);
    if (!exactSnap.empty) return exactSnap.docs[0].data() as Coupon;

    const activeQuery = query(
      collection(db, 'coupons'),
      where('status', '==', 'active')
    );
    const activeSnap = await getDocs(activeQuery);
    const lowerTarget = trimmed.toLowerCase();
    const matched = activeSnap.docs
      .map((d) => d.data() as Coupon)
      .find((c) => (c.code || '').trim().toLowerCase() === lowerTarget);
    return matched || null;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'coupons');
  }
}

export async function getAllCoupons(): Promise<Coupon[]> {
  try {
    const snap = await getDocs(collection(db, 'coupons'));
    return snap.docs.map((d) => d.data() as Coupon);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'coupons');
  }
}

export async function upsertCoupon(
  coupon: Omit<Coupon, 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<void> {
  try {
    if (isNew) {
      await setDoc(doc(db, 'coupons', coupon.couponId), {
        ...coupon,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'coupons', coupon.couponId), {
        ...coupon,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `coupons/${coupon.couponId}`);
  }
}

export async function deleteCoupon(couponId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'coupons', couponId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `coupons/${couponId}`);
  }
}

// ---------- Cart & Wishlist ----------
export async function getUserCart(uid: string): Promise<Cart | null> {
  try {
    const snap = await getDoc(doc(db, 'cart', uid));
    return snap.exists() ? (snap.data() as Cart) : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `cart/${uid}`);
  }
}

export async function saveUserCart(uid: string, items: Cart['items'], couponCode = ''): Promise<void> {
  try {
    await setDoc(doc(db, 'cart', uid), {
      cartId: uid,
      studentId: uid,
      items,
      couponCode,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `cart/${uid}`);
  }
}

export async function getUserWishlist(uid: string): Promise<WishlistItem[]> {
  try {
    const q = query(collection(db, 'wishlist'), where('studentId', '==', uid));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as WishlistItem);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'wishlist');
  }
}

export async function toggleWishlistItem(
  uid: string,
  courseId: string,
  currentlySaved: boolean
): Promise<void> {
  const wishlistId = `${uid}_${courseId}`;
  try {
    if (currentlySaved) {
      await deleteDoc(doc(db, 'wishlist', wishlistId));
    } else {
      await setDoc(doc(db, 'wishlist', wishlistId), {
        wishlistId,
        studentId: uid,
        courseId,
        createdAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `wishlist/${wishlistId}`);
  }
}

// ---------- Study Materials ----------
export async function getPublicStudyMaterials(): Promise<StudyMaterial[]> {
  try {
    const q = query(
      collection(db, 'studyMaterials'),
      where('published', '==', true),
      where('accessType', '==', 'free')
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as StudyMaterial);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'studyMaterials');
  }
}

export async function getEnrolledStudyMaterials(courseIds: string[]): Promise<StudyMaterial[]> {
  if (courseIds.length === 0) return [];
  try {
    const q = query(
      collection(db, 'studyMaterials'),
      where('published', '==', true),
      where('courseId', 'in', courseIds.slice(0, 10))
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as StudyMaterial);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'studyMaterials');
  }
}

export async function getAllStudyMaterials(): Promise<StudyMaterial[]> {
  try {
    const snap = await getDocs(collection(db, 'studyMaterials'));
    return snap.docs.map((d) => d.data() as StudyMaterial);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'studyMaterials');
  }
}

export async function upsertStudyMaterial(
  mat: Omit<StudyMaterial, 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<void> {
  try {
    if (isNew) {
      await setDoc(doc(db, 'studyMaterials', mat.materialId), {
        ...mat,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'studyMaterials', mat.materialId), {
        ...mat,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `studyMaterials/${mat.materialId}`);
  }
}

export async function deleteStudyMaterial(materialId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'studyMaterials', materialId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `studyMaterials/${materialId}`);
  }
}

// ---------- Assignments, Mock Tests & Submissions ----------
export async function getAssignmentsForCourses(courseIds: string[]): Promise<Assignment[]> {
  if (courseIds.length === 0) return [];
  try {
    const q = query(
      collection(db, 'assignments'),
      where('published', '==', true),
      where('courseId', 'in', courseIds.slice(0, 10))
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Assignment);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'assignments');
  }
}

export async function getAllAssignments(): Promise<Assignment[]> {
  try {
    const snap = await getDocs(collection(db, 'assignments'));
    return snap.docs.map((d) => d.data() as Assignment);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'assignments');
  }
}

export async function upsertAssignment(
  item: Omit<Assignment, 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<void> {
  try {
    if (isNew) {
      await setDoc(doc(db, 'assignments', item.assignmentId), {
        ...item,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'assignments', item.assignmentId), {
        ...item,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `assignments/${item.assignmentId}`);
  }
}

export async function deleteAssignment(assignmentId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'assignments', assignmentId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `assignments/${assignmentId}`);
  }
}

export async function getStudentSubmissions(studentId: string): Promise<Submission[]> {
  try {
    const q = query(collection(db, 'submissions'), where('studentId', '==', studentId));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Submission);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'submissions');
  }
}

export async function getAllSubmissions(): Promise<Submission[]> {
  try {
    const snap = await getDocs(collection(db, 'submissions'));
    return snap.docs.map((d) => d.data() as Submission);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'submissions');
  }
}

export async function createSubmission(
  sub: Omit<Submission, 'submittedAt'>
): Promise<void> {
  try {
    await setDoc(doc(db, 'submissions', sub.submissionId), {
      ...sub,
      submittedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `submissions/${sub.submissionId}`);
  }
}

export async function gradeSubmission(
  submissionId: string,
  marks: number,
  feedback: string,
  status: Submission['status']
): Promise<void> {
  try {
    await updateDoc(doc(db, 'submissions', submissionId), {
      marks,
      feedback,
      status,
      gradedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `submissions/${submissionId}`);
  }
}

// ---------- Certificates ----------
export async function getStudentCertificates(studentId: string): Promise<Certificate[]> {
  try {
    const q = query(collection(db, 'certificates'), where('studentId', '==', studentId));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Certificate);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'certificates');
  }
}

export async function getAllCertificates(): Promise<Certificate[]> {
  try {
    const snap = await getDocs(collection(db, 'certificates'));
    return snap.docs.map((d) => d.data() as Certificate);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'certificates');
  }
}

export async function issueCertificate(params: {
  studentId: string;
  studentName: string;
  courseId: string;
  courseTitle: string;
}): Promise<Certificate> {
  const certificateId = `cert_${params.studentId.slice(0, 8)}_${params.courseId}`;
  const certificateNumber = `PA-${new Date().getFullYear()}-${Math.random()
    .toString(36)
    .slice(2, 8)
    .toUpperCase()}`;
  const verificationURL = `${window.location.origin}/verify-certificate/${certificateId}`;

  const cert: Certificate = {
    certificateId,
    studentId: params.studentId,
    studentName: params.studentName,
    courseId: params.courseId,
    courseTitle: params.courseTitle,
    certificateNumber,
    issueDate: serverTimestamp(),
    status: 'issued',
    verificationURL,
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'certificates', certificateId), cert);
    return cert;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `certificates/${certificateId}`);
  }
}

export async function getCertificateById(certificateId: string): Promise<Certificate | null> {
  try {
    const snap = await getDoc(doc(db, 'certificates', certificateId));
    return snap.exists() ? (snap.data() as Certificate) : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `certificates/${certificateId}`);
  }
}

export async function updateCertificateStatus(
  certificateId: string,
  status: 'issued' | 'revoked'
): Promise<void> {
  try {
    await updateDoc(doc(db, 'certificates', certificateId), { status });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `certificates/${certificateId}`);
  }
}

// ---------- Reviews ----------
export async function getCourseReviews(courseId: string): Promise<Review[]> {
  try {
    const q = query(collection(db, 'reviews'), where('courseId', '==', courseId));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Review);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'reviews');
  }
}

export async function getAllReviews(): Promise<Review[]> {
  try {
    const snap = await getDocs(collection(db, 'reviews'));
    return snap.docs.map((d) => d.data() as Review);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'reviews');
  }
}

export async function addCourseReview(review: Omit<Review, 'createdAt'>): Promise<void> {
  try {
    const clean: Record<string, unknown> = {
      reviewId: review.reviewId,
      studentId: review.studentId,
      studentName: review.studentName.trim().slice(0, 120),
      courseId: review.courseId,
      rating: Math.min(5, Math.max(1, Math.round(Number(review.rating) || 5))),
      comment: review.comment.trim().slice(0, 1500),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (review.title?.trim()) clean.title = review.title.trim().slice(0, 140);
    if (review.studentRole?.trim()) clean.studentRole = review.studentRole.trim().slice(0, 100);
    if (typeof review.verified === 'boolean') clean.verified = review.verified;
    if (typeof review.published === 'boolean') clean.published = review.published;
    if (typeof review.createdByAdmin === 'boolean') clean.createdByAdmin = review.createdByAdmin;

    await setDoc(doc(db, 'reviews', review.reviewId), clean);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `reviews/${review.reviewId}`);
  }
}

export async function updateCourseReview(
  reviewId: string,
  patch: Partial<
    Pick<
      Review,
      'studentName' | 'studentRole' | 'title' | 'rating' | 'comment' | 'verified' | 'published'
    >
  >
): Promise<void> {
  try {
    const clean: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (typeof patch.studentName === 'string') {
      clean.studentName = patch.studentName.trim().slice(0, 120);
    }
    if (typeof patch.studentRole === 'string') {
      clean.studentRole = patch.studentRole.trim().slice(0, 100);
    }
    if (typeof patch.title === 'string') {
      clean.title = patch.title.trim().slice(0, 140);
    }
    if (patch.rating !== undefined) {
      clean.rating = Math.min(5, Math.max(1, Math.round(Number(patch.rating) || 5)));
    }
    if (typeof patch.comment === 'string') {
      clean.comment = patch.comment.trim().slice(0, 1500);
    }
    if (typeof patch.verified === 'boolean') {
      clean.verified = patch.verified;
    }
    if (typeof patch.published === 'boolean') {
      clean.published = patch.published;
    }
    await updateDoc(doc(db, 'reviews', reviewId), clean);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `reviews/${reviewId}`);
  }
}

export async function updateCourseAdminRating(
  courseId: string,
  rating: number | null,
  ratingEnabled: boolean
): Promise<void> {
  try {
    const cleanRating =
      typeof rating === 'number' && Number.isFinite(rating) && rating >= 1 && rating <= 5
        ? Math.round(rating * 10) / 10
        : null;
    await updateDoc(doc(db, 'courses', courseId), {
      rating: cleanRating,
      ratingEnabled: Boolean(ratingEnabled),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `courses/${courseId}`);
  }
}

export async function syncCourseReviewStats(
  courseId: string
): Promise<{ reviewCount: number }> {
  // Only refresh reviewCount; admin-controlled course rating & visibility are never overwritten by reviews.
  const all = await getCourseReviews(courseId);
  const visible = all.filter((r) => r.published !== false);
  const reviewCount = visible.length;
  try {
    await updateDoc(doc(db, 'courses', courseId), {
      reviewCount,
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-fatal if caller lacks course update permission
  }
  return { reviewCount };
}

export async function deleteReview(reviewId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'reviews', reviewId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `reviews/${reviewId}`);
  }
}

// ---------- Notifications ----------
export function subscribeUserNotifications(
  userId: string,
  cb: (items: NotificationItem[]) => void
): Unsubscribe {
  const q = query(collection(db, 'notifications'), where('userId', '==', userId));
  return onSnapshot(
    q,
    (snap) => {
      cb(snap.docs.map((d) => d.data() as NotificationItem));
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'notifications')
  );
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'notifications', notificationId), { read: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `notifications/${notificationId}`);
  }
}

export async function sendNotification(
  item: Omit<NotificationItem, 'createdAt'>
): Promise<void> {
  try {
    await setDoc(doc(db, 'notifications', item.notificationId), {
      ...item,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `notifications/${item.notificationId}`);
  }
}

// ---------- Support Tickets & Contact Messages ----------
export async function getStudentSupportTickets(studentId: string): Promise<SupportTicket[]> {
  try {
    const q = query(collection(db, 'supportTickets'), where('studentId', '==', studentId));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as SupportTicket);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'supportTickets');
  }
}

export async function getAllSupportTickets(): Promise<SupportTicket[]> {
  try {
    const snap = await getDocs(collection(db, 'supportTickets'));
    return snap.docs.map((d) => d.data() as SupportTicket);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'supportTickets');
  }
}

export async function createSupportTicket(
  ticket: Omit<SupportTicket, 'createdAt' | 'updatedAt'>
): Promise<void> {
  try {
    await setDoc(doc(db, 'supportTickets', ticket.ticketId), {
      ...ticket,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `supportTickets/${ticket.ticketId}`);
  }
}

export async function updateSupportTicket(
  ticketId: string,
  updates: Partial<SupportTicket>
): Promise<void> {
  try {
    await updateDoc(doc(db, 'supportTickets', ticketId), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `supportTickets/${ticketId}`);
  }
}

export async function submitContactMessage(
  msg: Omit<ContactMessage, 'createdAt' | 'status'>
): Promise<void> {
  try {
    await setDoc(doc(db, 'contactMessages', msg.messageId), {
      ...msg,
      status: 'new',
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `contactMessages/${msg.messageId}`);
  }
}

export async function getAllContactMessages(): Promise<ContactMessage[]> {
  try {
    const snap = await getDocs(collection(db, 'contactMessages'));
    return snap.docs.map((d) => d.data() as ContactMessage);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'contactMessages');
  }
}

export async function updateContactMessageStatus(
  messageId: string,
  status: ContactMessage['status'],
  adminNotes = ''
): Promise<void> {
  try {
    await updateDoc(doc(db, 'contactMessages', messageId), {
      status,
      adminNotes,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `contactMessages/${messageId}`);
  }
}

// ---------- Users, Admins & Audit Logs ----------
export async function getAllUsers(): Promise<UserProfile[]> {
  try {
    const snap = await getDocs(collection(db, 'users'));
    return snap.docs.map((d) => d.data() as UserProfile);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'users');
  }
}

export async function adminUpdateUser(
  uid: string,
  updates: Partial<Pick<UserProfile, 'status' | 'role' | 'adminNotes'>>
): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function getAllAdmins(): Promise<AdminUser[]> {
  try {
    const snap = await getDocs(collection(db, 'admins'));
    return snap.docs.map((d) => d.data() as AdminUser);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'admins');
  }
}

export async function assignStaffRole(params: {
  uid: string;
  email: string;
  fullName: string;
  role: AdminUser['role'];
  status: AdminUser['status'];
}): Promise<void> {
  try {
    await setDoc(doc(db, 'admins', params.uid), {
      ...params,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'users', params.uid), {
      role: params.role,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `admins/${params.uid}`);
  }
}

export async function revokeStaffRole(uid: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'admins', uid));
    await updateDoc(doc(db, 'users', uid), {
      role: 'student',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `admins/${uid}`);
  }
}

export async function writeAuditLog(params: {
  adminId: string;
  adminEmail: string;
  action: string;
  resourceType: string;
  resourceId: string;
  details?: string;
}): Promise<void> {
  const logId = makeId('log');
  try {
    await setDoc(doc(db, 'auditLogs', logId), {
      logId,
      ...params,
      timestamp: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `auditLogs/${logId}`);
  }
}

export async function getAuditLogs(): Promise<AuditLog[]> {
  try {
    const q = query(collection(db, 'auditLogs'), orderBy('timestamp', 'desc'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as AuditLog);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'auditLogs');
  }
}

// ---------- Tutorials (Tutor Material) ----------
export async function getPublishedTutorials(): Promise<TutorialItem[]> {
  try {
    const q = query(collection(db, 'tutorials'), where('published', '==', true));
    let snap;
    try {
      snap = await getDocsFromServer(q);
    } catch {
      snap = await getDocs(q);
    }
    return snap.docs.map((d) => d.data() as TutorialItem);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'tutorials');
  }
}

export async function getAllTutorials(): Promise<TutorialItem[]> {
  try {
    const colRef = collection(db, 'tutorials');
    let snap;
    try {
      snap = await getDocsFromServer(colRef);
    } catch {
      snap = await getDocs(colRef);
    }
    return snap.docs.map((d) => d.data() as TutorialItem);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'tutorials');
  }
}

export async function getTutorialByIdFresh(tutorialId: string): Promise<TutorialItem | null> {
  const key = (tutorialId || '').trim();
  if (!key) return null;
  const ref = doc(db, 'tutorials', key);
  try {
    const snap = await getDocFromServer(ref);
    return snap.exists() ? (snap.data() as TutorialItem) : null;
  } catch {
    try {
      const snap = await getDoc(ref);
      return snap.exists() ? (snap.data() as TutorialItem) : null;
    } catch {
      return null;
    }
  }
}

export function subscribePublishedTutorials(
  onUpdate: (items: TutorialItem[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const q = query(collection(db, 'tutorials'), where('published', '==', true));
  return onSnapshot(
    q,
    (snap) => {
      onUpdate(snap.docs.map((d) => d.data() as TutorialItem));
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}

export function subscribeAllTutorials(
  onUpdate: (items: TutorialItem[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, 'tutorials'),
    (snap) => {
      onUpdate(snap.docs.map((d) => d.data() as TutorialItem));
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}

export async function getTutorialByIdOrSlug(idOrSlug: string): Promise<TutorialItem | null> {
  const key = (() => {
    try {
      return decodeURIComponent(idOrSlug || '').trim();
    } catch {
      return (idOrSlug || '').trim();
    }
  })();
  if (!key) return null;

  try {
    // Prefer single-field published query so lookup never breaks if a composite index is still building
    const published = await getPublishedTutorials();
    const match = published.find((t) => t.slug === key || t.tutorialId === key);
    if (match) return match;

    try {
      const byDocId = await getDocFromServer(doc(db, 'tutorials', key));
      if (byDocId.exists()) return byDocId.data() as TutorialItem;
    } catch {
      try {
        const byDocId = await getDoc(doc(db, 'tutorials', key));
        if (byDocId.exists()) return byDocId.data() as TutorialItem;
      } catch {
        // Ignore missing or restricted direct document reads after slug/id lookup
      }
    }

    return null;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'tutorials');
  }
}

function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (value && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return value;
}

function sanitizeTutorialPayload(
  tut: Omit<TutorialItem, 'createdAt' | 'updatedAt'>
): Record<string, any> {
  const clean = stripUndefinedDeep(tut) as Record<string, any>;

  const safeStr = (val: unknown, maxLen: number, fallback = ''): string =>
    typeof val === 'string' ? val.trim().slice(0, maxLen) : fallback;

  clean.title = safeStr(clean.title, 180, 'Untitled Tutorial');
  if (clean.title.length < 2) clean.title = 'Untitled Tutorial';

  clean.slug = safeStr(clean.slug, 200, clean.tutorialId);
  if (clean.slug.length < 2) clean.slug = clean.tutorialId;

  clean.description = safeStr(clean.description, 6000, clean.title);
  clean.thumbnailUrl = safeStr(clean.thumbnailUrl, 450000, '');
  clean.videoUrl = safeStr(clean.videoUrl, 450000, '');
  clean.price =
    typeof clean.price === 'number' && Number.isFinite(clean.price) && clean.price >= 0
      ? clean.price
      : 0;
  clean.mentorName = safeStr(clean.mentorName, 120, 'Mentor');
  clean.mentorAvatarUrl = safeStr(clean.mentorAvatarUrl, 450000, '');
  clean.mentorRole = safeStr(clean.mentorRole, 140, '');
  clean.mentorBio = safeStr(clean.mentorBio, 2000, '');
  clean.duration = safeStr(clean.duration, 60, 'Self-paced');
  clean.views =
    typeof clean.views === 'number' && Number.isFinite(clean.views) && clean.views >= 0
      ? Math.floor(clean.views)
      : 0;
  clean.likes =
    typeof clean.likes === 'number' && Number.isFinite(clean.likes) && clean.likes >= 0
      ? Math.floor(clean.likes)
      : 0;
  clean.category = safeStr(clean.category, 80, 'General');
  clean.publishedDate = safeStr(clean.publishedDate, 60, new Date().toISOString().slice(0, 10));
  clean.tags = Array.isArray(clean.tags) ? clean.tags.slice(0, 25) : [];
  clean.keyPoints = Array.isArray(clean.keyPoints) ? clean.keyPoints.slice(0, 50) : [];
  clean.prerequisites = Array.isArray(clean.prerequisites) ? clean.prerequisites.slice(0, 40) : [];
  clean.resources = Array.isArray(clean.resources) ? clean.resources.slice(0, 40) : [];
  clean.published = Boolean(clean.published);
  clean.featured = Boolean(clean.featured);

  if (clean.heroConfig && typeof clean.heroConfig === 'object') {
    const h = { ...clean.heroConfig };
    h.backgroundImageUrl = safeStr(h.backgroundImageUrl, 450000, '');
    h.backgroundColor = safeStr(h.backgroundColor, 80, '#1E293B');
    h.overlayColor = safeStr(h.overlayColor, 80, '#0B1120');
    h.titleColor = safeStr(h.titleColor, 80, '#FFFFFF');
    h.metaColor = safeStr(h.metaColor, 80, '#E2E8F0');
    h.categoryBadgeBg = safeStr(h.categoryBadgeBg, 80, '#DC2626');
    h.categoryBadgeColor = safeStr(h.categoryBadgeColor, 80, '#FFFFFF');
    h.tagBg = safeStr(h.tagBg, 80, '#4E3A0D');
    h.tagColor = safeStr(h.tagColor, 80, '#F5D061');
    h.tagBorderColor = safeStr(h.tagBorderColor, 80, '#9A781A');
    h.backButtonLabel = safeStr(h.backButtonLabel, 60, 'Back');
    h.overlayOpacity = Math.min(100, Math.max(0, Number(h.overlayOpacity) || 0));
    h.titleFontSizePx = Math.min(96, Math.max(12, Number(h.titleFontSizePx) || 36));
    if (h.bannerHeightPx !== undefined) {
      h.bannerHeightPx = Math.min(760, Math.max(180, Math.round(Number(h.bannerHeightPx) || 360)));
    }
    if (h.bannerMaxWidthPx !== undefined) {
      const mw = Math.round(Number(h.bannerMaxWidthPx) || 0);
      h.bannerMaxWidthPx = mw <= 0 ? 0 : Math.min(1600, Math.max(640, mw));
    }
    if (h.bannerPaddingY !== undefined) {
      h.bannerPaddingY = Math.min(160, Math.max(16, Math.round(Number(h.bannerPaddingY) || 56)));
    }
    if (h.bannerBorderRadiusPx !== undefined) {
      h.bannerBorderRadiusPx = Math.min(
        40,
        Math.max(0, Math.round(Number(h.bannerBorderRadiusPx) || 0))
      );
    }
    const allowedRatios = new Set(['auto', '21/9', '3/1', '8/3', '16/6', '16/9', '4/3']);
    h.bannerAspectRatio = allowedRatios.has(String(h.bannerAspectRatio))
      ? h.bannerAspectRatio
      : 'auto';
    const allowedFits = new Set(['cover', 'contain', 'auto']);
    h.backgroundImageFit = allowedFits.has(String(h.backgroundImageFit))
      ? h.backgroundImageFit
      : 'cover';
    const allowedPositions = new Set([
      'center center',
      'center top',
      'center bottom',
      'left center',
      'right center',
    ]);
    h.backgroundImagePosition = allowedPositions.has(String(h.backgroundImagePosition))
      ? h.backgroundImagePosition
      : 'center center';
    const allowedAligns = new Set(['top', 'center', 'bottom']);
    h.contentVerticalAlign = allowedAligns.has(String(h.contentVerticalAlign))
      ? h.contentVerticalAlign
      : 'bottom';
    clean.heroConfig = h;
  }

  if (clean.priceCardConfig && typeof clean.priceCardConfig === 'object') {
    clean.priceCardConfig = sanitizePriceCardConfig(clean.priceCardConfig);
  }

  if (clean.shareConfig && typeof clean.shareConfig === 'object') {
    const s = { ...clean.shareConfig };
    s.title = safeStr(s.title, 120, 'Share This Tutorial');
    s.channels = Array.isArray(s.channels) ? s.channels.slice(0, 10) : [];
    clean.shareConfig = s;
  }

  if (clean.sectionSettings && typeof clean.sectionSettings === 'object') {
    const sec = { ...clean.sectionSettings };
    sec.aboutTitle = safeStr(sec.aboutTitle, 150, 'About This Tutorial');
    sec.learnTitle = safeStr(sec.learnTitle, 150, "What You'll Learn");
    sec.prerequisitesTitle = safeStr(sec.prerequisitesTitle, 150, 'Prerequisites');
    sec.resourcesTitle = safeStr(sec.resourcesTitle, 150, 'Resources & Tools');
    sec.tagsCardTitle = safeStr(sec.tagsCardTitle, 150, 'Tags');
    sec.relatedTitlePrefix = safeStr(sec.relatedTitlePrefix, 150, 'More from');
    sec.videoFooterLeft = safeStr(sec.videoFooterLeft, 150, '');
    sec.videoFooterRightLabel = safeStr(sec.videoFooterRightLabel, 100, '');
    clean.sectionSettings = sec;
  }

  if (Array.isArray(clean.customSegments)) {
    clean.customSegments = clean.customSegments.slice(0, 25);
  }

  return clean;
}

function sanitizePriceCardConfig(raw: Record<string, any>): Record<string, any> {
  const safeStr = (val: unknown, maxLen: number, fallback = ''): string =>
    typeof val === 'string' ? val.trim().slice(0, maxLen) : fallback;
  const p = stripUndefinedDeep({ ...raw }) as Record<string, any>;
  p.subLabel = safeStr(p.subLabel, 100, 'One-time access');
  p.customPriceText = safeStr(p.customPriceText, 80, '');
  p.buttonText = safeStr(p.buttonText, 80, 'Enroll Now');
  p.secondaryButtonText = safeStr(p.secondaryButtonText, 80, 'Add to Cart');
  p.buttonUrl = safeStr(p.buttonUrl, 1000, '');
  p.buttonEnabled = p.buttonEnabled !== false;
  p.buttonDisabledMessage = safeStr(p.buttonDisabledMessage, 160, '');
  p.features = Array.isArray(p.features) ? p.features.slice(0, 20) : [];
  return p;
}

export async function updateTutorialPriceCardConfig(
  tutorialId: string,
  priceCardConfig: TutorialItem['priceCardConfig']
): Promise<void> {
  const ref = doc(db, 'tutorials', tutorialId);
  const cleanPriceCfg = sanitizePriceCardConfig((priceCardConfig || {}) as Record<string, any>);
  try {
    await updateDoc(ref, {
      priceCardConfig: cleanPriceCfg,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    const code = (err as { code?: string })?.code || '';
    const msg = err instanceof Error ? err.message : String(err);
    const isPermDenied =
      code === 'permission-denied' || msg.includes('Missing or insufficient permissions');
    if (isPermDenied && auth.currentUser) {
      try {
        await auth.currentUser.getIdTokenResult(true);
        await updateDoc(ref, {
          priceCardConfig: cleanPriceCfg,
          updatedAt: serverTimestamp(),
        });
        return;
      } catch (retryErr) {
        handleFirestoreError(retryErr, OperationType.WRITE, `tutorials/${tutorialId}`);
      }
    }
    handleFirestoreError(err, OperationType.WRITE, `tutorials/${tutorialId}`);
  }
}

export async function upsertTutorial(
  tut: Omit<TutorialItem, 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<void> {
  const ref = doc(db, 'tutorials', tut.tutorialId);
  const cleanTut = sanitizeTutorialPayload(tut);

  const performWrite = async (createDoc: boolean) => {
    if (createDoc) {
      await setDoc(ref, {
        ...cleanTut,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        ...cleanTut,
        updatedAt: serverTimestamp(),
      });
    }
  };

  try {
    await performWrite(isNew);
  } catch (err) {
    const code = (err as { code?: string })?.code || '';
    const msg = err instanceof Error ? err.message : String(err);
    const isPermDenied =
      code === 'permission-denied' || msg.includes('Missing or insufficient permissions');
    const isNotFound = code === 'not-found';

    if (isNotFound && !isNew) {
      try {
        await performWrite(true);
        return;
      } catch (createErr) {
        handleFirestoreError(createErr, OperationType.WRITE, `tutorials/${tut.tutorialId}`);
      }
    }

    // Retry once after forcing an ID token refresh (handles linked Google/Password email_verified claims)
    if (isPermDenied && auth.currentUser) {
      let tokenInfo: Record<string, unknown> = {};
      let adminInfo: Record<string, unknown> = {};
      let tutDocInfo: Record<string, unknown> = {};
      try {
        const tokenResult = await auth.currentUser.getIdTokenResult(true);
        tokenInfo = {
          email: tokenResult.claims?.email ?? null,
          email_verified: tokenResult.claims?.email_verified ?? null,
          sign_in_provider: (tokenResult.claims?.firebase as Record<string, unknown> | undefined)?.sign_in_provider ?? null,
        };
        let shouldCreate = isNew;
        if (!isNew) {
          try {
            const snap = await getDoc(ref);
            const data = snap.exists() ? snap.data() : null;
            tutDocInfo = {
              exists: snap.exists(),
              docTutorialId: data?.tutorialId ?? null,
              hasCreatedAt: Boolean(data && 'createdAt' in data),
              keys: data ? Object.keys(data) : [],
            };
            shouldCreate = !snap.exists();
          } catch (readErr) {
            tutDocInfo = { readError: readErr instanceof Error ? readErr.message : String(readErr) };
            // Keep update mode if read failed so we don't turn an update into a failing create
            shouldCreate = false;
          }
        }
        try {
          const adminSnap = await getDoc(doc(db, 'admins', auth.currentUser.uid));
          adminInfo = adminSnap.exists()
            ? { exists: true, role: adminSnap.data()?.role, status: adminSnap.data()?.status }
            : { exists: false };
        } catch (admErr) {
          adminInfo = { readError: admErr instanceof Error ? admErr.message : String(admErr) };
        }
        await performWrite(shouldCreate);
        return;
      } catch (retryErr) {
        console.error(
          `tutorials/${tut.tutorialId} write failed after token refresh.`,
          JSON.stringify({
            isNew,
            tokenInfo,
            adminInfo,
            tutDocInfo,
            keys: Object.keys(cleanTut),
            sizes: {
              thumbLen: cleanTut.thumbnailUrl?.length || 0,
              heroBgLen: cleanTut.heroConfig?.backgroundImageUrl?.length || 0,
              videoLen: cleanTut.videoUrl?.length || 0,
              avatarLen: cleanTut.mentorAvatarUrl?.length || 0,
              tagsCount: cleanTut.tags?.length || 0,
              keyPointsCount: cleanTut.keyPoints?.length || 0,
              prereqCount: cleanTut.prerequisites?.length || 0,
              resourcesCount: cleanTut.resources?.length || 0,
              customSegCount: cleanTut.customSegments?.length || 0,
            },
            payloadCheck: {
              titleLen: cleanTut.title?.length || 0,
              slugLen: cleanTut.slug?.length || 0,
              descLen: cleanTut.description?.length || 0,
              price: cleanTut.price,
              views: cleanTut.views,
              likes: cleanTut.likes,
              heroSize: cleanTut.heroConfig ? Object.keys(cleanTut.heroConfig).length : 0,
              priceCardSize: cleanTut.priceCardConfig ? Object.keys(cleanTut.priceCardConfig).length : 0,
              shareSize: cleanTut.shareConfig ? Object.keys(cleanTut.shareConfig).length : 0,
              sectionSize: cleanTut.sectionSettings ? Object.keys(cleanTut.sectionSettings).length : 0,
            },
          }),
          retryErr
        );
        handleFirestoreError(retryErr, OperationType.WRITE, `tutorials/${tut.tutorialId}`);
      }
    }

    console.error(`tutorials/${tut.tutorialId} write failed.`, {
      isNew,
      keys: Object.keys(cleanTut),
    }, err);
    handleFirestoreError(err, OperationType.WRITE, `tutorials/${tut.tutorialId}`);
  }
}

export async function deleteTutorial(tutorialId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'tutorials', tutorialId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `tutorials/${tutorialId}`);
  }
}

// ---------- School Fee Payments ----------
export async function createSchoolFeePayment(
  payment: Omit<SchoolFeePayment, 'createdAt'>
): Promise<void> {
  try {
    await setDoc(doc(db, 'feePayments', payment.feePaymentId), {
      ...payment,
      createdAt: serverTimestamp(),
    });
    if (payment.userId) {
      void logUserActivity({
        action: `School Fee Payment (${payment.schoolName})`,
        category: 'payment',
        userId: payment.userId,
        userName: payment.studentName,
        resourceType: 'feePayment',
        resourceId: payment.feePaymentId,
        details: `Student ID ${payment.studentUniqueID} · INR ${payment.totalAmount}`,
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `feePayments/${payment.feePaymentId}`);
  }
}

export async function getAllSchoolFeePayments(): Promise<SchoolFeePayment[]> {
  try {
    const snap = await getDocs(collection(db, 'feePayments'));
    return snap.docs.map((d) => d.data() as SchoolFeePayment);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'feePayments');
  }
}

export async function getMySchoolFeePayments(userId: string): Promise<SchoolFeePayment[]> {
  try {
    const q = query(collection(db, 'feePayments'), where('userId', '==', userId));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as SchoolFeePayment);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'feePayments');
  }
}

// ---------- Job Applications ----------
export async function submitJobApplication(
  app: Omit<JobApplication, 'createdAt' | 'status'>
): Promise<void> {
  try {
    await setDoc(doc(db, 'jobApplications', app.applicationId), {
      ...app,
      status: 'submitted',
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `jobApplications/${app.applicationId}`);
  }
}

export async function getAllJobApplications(): Promise<JobApplication[]> {
  try {
    const snap = await getDocs(collection(db, 'jobApplications'));
    return snap.docs.map((d) => d.data() as JobApplication);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'jobApplications');
  }
}

export async function updateJobApplicationStatus(
  applicationId: string,
  status: JobApplication['status']
): Promise<void> {
  try {
    await updateDoc(doc(db, 'jobApplications', applicationId), { status });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `jobApplications/${applicationId}`);
  }
}

// ---------- Instructor Payouts ----------
export async function getAllInstructorPayouts(): Promise<InstructorPayout[]> {
  try {
    const q = query(collection(db, 'instructorPayouts'), orderBy('createdAt', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as InstructorPayout);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'instructorPayouts');
  }
}

export async function getMyInstructorPayouts(uid: string): Promise<InstructorPayout[]> {
  try {
    const q = query(collection(db, 'instructorPayouts'), where('instructorUid', '==', uid));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as InstructorPayout);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'instructorPayouts');
  }
}

export async function createInstructorPayout(
  payout: Omit<InstructorPayout, 'createdAt' | 'updatedAt' | 'paidAt'>,
  markPaidImmediately = false
): Promise<void> {
  try {
    const cleanPayload: Record<string, unknown> = {
      payoutId: payout.payoutId,
      instructorId: payout.instructorId,
      instructorUid: payout.instructorUid || '',
      instructorName: payout.instructorName.trim().slice(0, 120),
      requestedByUid: payout.requestedByUid,
      requestedByRole: payout.requestedByRole,
      amount: Number(payout.amount),
      grossRevenueSnapshot: Number(payout.grossRevenueSnapshot),
      commissionRateSnapshot: Number(payout.commissionRateSnapshot),
      paymentMethod: payout.paymentMethod,
      accountDetails: payout.accountDetails.trim().slice(0, 300),
      status: markPaidImmediately ? 'paid' : payout.status,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (payout.notes?.trim()) {
      cleanPayload.notes = payout.notes.trim().slice(0, 1000);
    }
    if (payout.transactionRef?.trim()) {
      cleanPayload.transactionRef = payout.transactionRef.trim().slice(0, 120);
    }
    if (payout.adminRemarks?.trim()) {
      cleanPayload.adminRemarks = payout.adminRemarks.trim().slice(0, 1000);
    }
    if (markPaidImmediately) {
      cleanPayload.paidAt = serverTimestamp();
    }
    await setDoc(doc(db, 'instructorPayouts', payout.payoutId), cleanPayload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `instructorPayouts/${payout.payoutId}`);
  }
}

export async function updateInstructorPayoutStatus(
  payoutId: string,
  updates: {
    status: InstructorPayout['status'];
    transactionRef?: string;
    adminRemarks?: string;
  }
): Promise<void> {
  try {
    const payload: Record<string, unknown> = {
      status: updates.status,
      updatedAt: serverTimestamp(),
    };
    if (updates.transactionRef !== undefined && updates.transactionRef.trim()) {
      payload.transactionRef = updates.transactionRef.trim().slice(0, 120);
    }
    if (updates.adminRemarks !== undefined && updates.adminRemarks.trim()) {
      payload.adminRemarks = updates.adminRemarks.trim().slice(0, 1000);
    }
    if (updates.status === 'paid') {
      payload.paidAt = serverTimestamp();
    }
    await updateDoc(doc(db, 'instructorPayouts', payoutId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `instructorPayouts/${payoutId}`);
  }
}

// ---------- Activity Logs & Email Delivery Logs ----------
export async function logUserActivity(params: {
  action: string;
  category: ActivityLogItem['category'];
  userId?: string;
  userEmail?: string;
  userName?: string;
  resourceType?: string;
  resourceId?: string;
  details?: string;
}): Promise<void> {
  const currentUser = auth.currentUser;
  const effectiveUid = params.userId || currentUser?.uid;
  if (!effectiveUid) return;

  const logId = makeId('act');
  const payload: Record<string, unknown> = {
    logId,
    userId: effectiveUid.slice(0, 128),
    userEmail: (params.userEmail || currentUser?.email || '').trim().slice(0, 254),
    userName: (params.userName || currentUser?.displayName || '').trim().slice(0, 120),
    action: params.action.trim().slice(0, 200),
    category: params.category,
    resourceType: (params.resourceType || '').trim().slice(0, 120),
    resourceId: (params.resourceId || '').trim().slice(0, 160),
    details: (params.details || '').trim().slice(0, 2000),
    timestamp: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'activityLogs', logId), payload);
  } catch (err) {
    console.warn('Activity log write skipped:', err);
  }
}

export async function getAllActivityLogs(): Promise<ActivityLogItem[]> {
  try {
    const q = query(collection(db, 'activityLogs'), orderBy('timestamp', 'desc'), limit(250));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as ActivityLogItem);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'activityLogs');
  }
}

export async function createEmailLog(params: Omit<EmailLogItem, 'createdAt'>): Promise<void> {
  const currentUser = auth.currentUser;
  const effectiveUid = params.userId || currentUser?.uid || '';
  if (!effectiveUid) return;

  const payload: Record<string, unknown> = {
    emailId: params.emailId || makeId('eml'),
    userId: effectiveUid.slice(0, 128),
    recipientEmail: params.recipientEmail.trim().slice(0, 254),
    recipientName: (params.recipientName || '').trim().slice(0, 120),
    fromEmail: params.fromEmail.trim().slice(0, 254),
    subject: params.subject.trim().slice(0, 300),
    type: params.type,
    status: params.status,
    provider: (params.provider || 'smtp').trim().slice(0, 120),
    ...(params.errorMessage ? { errorMessage: params.errorMessage.trim().slice(0, 1000) } : {}),
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'emailLogs', String(payload.emailId)), payload);
  } catch (err) {
    console.warn('Email log write skipped:', err);
  }
}

export async function getAllEmailLogs(): Promise<EmailLogItem[]> {
  try {
    const q = query(collection(db, 'emailLogs'), orderBy('createdAt', 'desc'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as EmailLogItem);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'emailLogs');
  }
}

export async function getMyEmailLogs(uid: string): Promise<EmailLogItem[]> {
  try {
    const q = query(collection(db, 'emailLogs'), where('userId', '==', uid));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as EmailLogItem);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'emailLogs');
  }
}



