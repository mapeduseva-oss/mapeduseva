import {
  collection,
  doc,
  getDoc,
  getDocs,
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

export async function upsertCourse(
  course: Omit<Course, 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<void> {
  try {
    if (isNew) {
      await setDoc(doc(db, 'courses', course.courseId), {
        ...course,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'courses', course.courseId), {
        ...course,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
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
    await setDoc(doc(db, 'reviews', review.reviewId), {
      ...review,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `reviews/${review.reviewId}`);
  }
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
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as TutorialItem);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'tutorials');
  }
}

export async function getAllTutorials(): Promise<TutorialItem[]> {
  try {
    const snap = await getDocs(collection(db, 'tutorials'));
    return snap.docs.map((d) => d.data() as TutorialItem);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'tutorials');
  }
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
    const bySlug = query(
      collection(db, 'tutorials'),
      where('slug', '==', key),
      where('published', '==', true),
      limit(1)
    );
    const slugSnap = await getDocs(bySlug);
    if (!slugSnap.empty) return slugSnap.docs[0].data() as TutorialItem;

    const byFieldId = query(
      collection(db, 'tutorials'),
      where('tutorialId', '==', key),
      where('published', '==', true),
      limit(1)
    );
    const fieldIdSnap = await getDocs(byFieldId);
    if (!fieldIdSnap.empty) return fieldIdSnap.docs[0].data() as TutorialItem;

    try {
      const byDocId = await getDoc(doc(db, 'tutorials', key));
      if (byDocId.exists()) return byDocId.data() as TutorialItem;
    } catch {
      // Ignore missing or restricted direct document reads after slug/id queries
    }

    return null;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'tutorials');
  }
}

export async function upsertTutorial(
  tut: Omit<TutorialItem, 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<void> {
  try {
    if (isNew) {
      await setDoc(doc(db, 'tutorials', tut.tutorialId), {
        ...tut,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'tutorials', tut.tutorialId), {
        ...tut,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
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



