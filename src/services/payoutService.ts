import type { Course, CourseBundle, Enrollment, Instructor, InstructorPayout, Order } from '../types/academy';

export const DEFAULT_COMMISSION_RATE = 70;

export interface InstructorEarningsSummary {
  instructor: Instructor;
  commissionRate: number;
  coursesCount: number;
  paidSalesCount: number;
  grossRevenue: number;
  totalEarned: number;
  platformShare: number;
  totalPaid: number;
  pendingHold: number;
  availableBalance: number;
  defaultAccountDetails: string;
}

export function resolveDefaultAccountDetails(inst: Instructor): {
  method: InstructorPayout['paymentMethod'];
  details: string;
} {
  if (inst.payoutUpiId?.trim()) {
    const holder = inst.payoutAccountName?.trim() ? `${inst.payoutAccountName.trim()} · ` : '';
    return {
      method: 'upi',
      details: `${holder}UPI: ${inst.payoutUpiId.trim()}`,
    };
  }
  if (inst.payoutBankDetails?.trim()) {
    const holder = inst.payoutAccountName?.trim() ? `${inst.payoutAccountName.trim()} · ` : '';
    return {
      method: 'bank_transfer',
      details: `${holder}${inst.payoutBankDetails.trim()}`,
    };
  }
  return {
    method: 'bank_transfer',
    details: `${inst.name} — Verify bank/UPI details before disbursement`,
  };
}

/**
 * Calculates realized instructor commission earnings from paid, non-refunded orders
 * (distributing bundle sales proportionally across included courses), and reconciles
 * them against requested, approved, and paid payout records.
 */
export function computeInstructorEarningsLedger({
  instructors,
  courses,
  bundles,
  orders,
  payouts,
}: {
  instructors: Instructor[];
  courses: Course[];
  bundles: CourseBundle[];
  orders: Order[];
  payouts: InstructorPayout[];
}): InstructorEarningsSummary[] {
  const courseMap = new Map<string, Course>(courses.map((c) => [c.courseId, c]));
  const bundleMap = new Map<string, CourseBundle>(bundles.map((b) => [b.bundleId, b]));

  const grossByInstructor = new Map<string, number>();
  const salesCountByInstructor = new Map<string, number>();
  const courseCountByInstructor = new Map<string, number>();

  for (const c of courses) {
    courseCountByInstructor.set(
      c.instructorId,
      (courseCountByInstructor.get(c.instructorId) || 0) + 1
    );
  }

  for (const order of orders) {
    if (order.paymentStatus !== 'paid' || order.orderStatus === 'refunded') continue;
    const rawSubtotal = order.subtotal > 0 ? order.subtotal : order.items.reduce((s, it) => s + (it.discountedPrice || 0), 0);
    const netOrderRevenue = Math.max(0, rawSubtotal - (order.discount || 0));
    const discountRatio = rawSubtotal > 0 ? Math.min(1, netOrderRevenue / rawSubtotal) : 1;

    for (const item of order.items) {
      const itemNet = Math.max(0, (item.discountedPrice || 0) * discountRatio);
      if (itemNet <= 0) continue;

      if (item.itemType === 'bundle' || (item.includedCourseIds && item.includedCourseIds.length > 0)) {
        const bundleCourseIds =
          item.includedCourseIds && item.includedCourseIds.length > 0
            ? item.includedCourseIds
            : bundleMap.get(item.courseId)?.courseIds || [];
        const includedCourses = bundleCourseIds
          .map((id) => courseMap.get(id))
          .filter((c): c is Course => Boolean(c));

        if (includedCourses.length > 0) {
          const weightTotal = includedCourses.reduce((s, c) => s + Math.max(1, c.discountedPrice || 0), 0);
          for (const c of includedCourses) {
            const share = itemNet * (Math.max(1, c.discountedPrice || 0) / weightTotal);
            grossByInstructor.set(
              c.instructorId,
              (grossByInstructor.get(c.instructorId) || 0) + share
            );
            salesCountByInstructor.set(
              c.instructorId,
              (salesCountByInstructor.get(c.instructorId) || 0) + 1
            );
          }
        }
      } else {
        const course = courseMap.get(item.courseId);
        if (course) {
          grossByInstructor.set(
            course.instructorId,
            (grossByInstructor.get(course.instructorId) || 0) + itemNet
          );
          salesCountByInstructor.set(
            course.instructorId,
            (salesCountByInstructor.get(course.instructorId) || 0) + 1
          );
        }
      }
    }
  }

  return instructors.map((instructor) => {
    const commissionRate =
      typeof instructor.commissionRate === 'number'
        ? Math.min(100, Math.max(0, instructor.commissionRate))
        : DEFAULT_COMMISSION_RATE;
    const grossRevenue = Math.round(grossByInstructor.get(instructor.instructorId) || 0);
    const totalEarned = Math.round((grossRevenue * commissionRate) / 100);
    const platformShare = Math.max(0, grossRevenue - totalEarned);

    const myPayouts = payouts.filter((p) => p.instructorId === instructor.instructorId);
    const totalPaid = myPayouts
      .filter((p) => p.status === 'paid')
      .reduce((s, p) => s + p.amount, 0);
    const pendingHold = myPayouts
      .filter((p) => p.status === 'requested' || p.status === 'approved')
      .reduce((s, p) => s + p.amount, 0);

    const availableBalance = Math.max(0, totalEarned - totalPaid - pendingHold);
    const def = resolveDefaultAccountDetails(instructor);

    return {
      instructor,
      commissionRate,
      coursesCount: courseCountByInstructor.get(instructor.instructorId) || 0,
      paidSalesCount: salesCountByInstructor.get(instructor.instructorId) || 0,
      grossRevenue,
      totalEarned,
      platformShare,
      totalPaid,
      pendingHold,
      availableBalance,
      defaultAccountDetails: def.details,
    };
  });
}

/**
 * Estimates instructor earnings using paid enrollments when order documents are restricted
 * (e.g., inside the Instructor Portal view).
 */
export function computeInstructorEstimatedEarningsFromEnrollments({
  instructor,
  courses,
  enrollments,
  payouts,
}: {
  instructor: Instructor;
  courses: Course[];
  enrollments: Enrollment[];
  payouts: InstructorPayout[];
}): InstructorEarningsSummary {
  const myCourseMap = new Map(
    courses.filter((c) => c.instructorId === instructor.instructorId).map((c) => [c.courseId, c])
  );
  let grossRevenue = 0;
  let paidSalesCount = 0;

  for (const enr of enrollments) {
    if (enr.paymentStatus !== 'paid' || enr.enrollmentStatus === 'suspended') continue;
    const c = myCourseMap.get(enr.courseId);
    if (c) {
      grossRevenue += c.discountedPrice || 0;
      paidSalesCount += 1;
    }
  }

  const commissionRate =
    typeof instructor.commissionRate === 'number'
      ? Math.min(100, Math.max(0, instructor.commissionRate))
      : DEFAULT_COMMISSION_RATE;
  const totalEarned = Math.round((grossRevenue * commissionRate) / 100);
  const platformShare = Math.max(0, grossRevenue - totalEarned);

  const myPayouts = payouts.filter((p) => p.instructorId === instructor.instructorId);
  const totalPaid = myPayouts
    .filter((p) => p.status === 'paid')
    .reduce((s, p) => s + p.amount, 0);
  const pendingHold = myPayouts
    .filter((p) => p.status === 'requested' || p.status === 'approved')
    .reduce((s, p) => s + p.amount, 0);

  return {
    instructor,
    commissionRate,
    coursesCount: myCourseMap.size,
    paidSalesCount,
    grossRevenue,
    totalEarned,
    platformShare,
    totalPaid,
    pendingHold,
    availableBalance: Math.max(0, totalEarned - totalPaid - pendingHold),
    defaultAccountDetails: resolveDefaultAccountDetails(instructor).details,
  };
}
