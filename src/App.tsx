/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useEffect, useState } from 'react';
import { BrowserRouter, HashRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { AlertTriangle, X } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ThemeProvider } from './contexts/ThemeContext';
import { AuthProvider } from './contexts/AuthContext';
import { SettingsProvider } from './contexts/SettingsContext';
import { CartProvider } from './contexts/CartContext';
import {
  ProtectedAdminRoute,
  ProtectedInstructorRoute,
  ProtectedStudentRoute,
} from './components/RouteGuards';

// Public & Auth Pages
import { HomePage } from './pages/public/HomePage';
import { CoursesPage } from './pages/public/CoursesPage';
import { CourseDetailPage } from './pages/public/CourseDetailPage';
import { BundleDetailPage } from './pages/public/BundleDetailPage';
import { TutorialsPage } from './pages/public/TutorialsPage';
import { TutorialDetailPage } from './pages/public/TutorialDetailPage';
import { SchoolFeesPage } from './pages/public/SchoolFeesPage';
import { CategoriesPage } from './pages/public/CategoriesPage';
import { StudyMaterialsPage } from './pages/public/StudyMaterialsPage';
import { AboutPage } from './pages/public/AboutPage';
import { ContactPage } from './pages/public/ContactPage';
import { CareersPage } from './pages/public/CareersPage';
import { BlogPage } from './pages/public/BlogPage';
import { CheckoutPage } from './pages/public/CheckoutPage';
import {
  CheckoutConfirmationPage,
  CheckoutPaymentPage,
} from './pages/public/CheckoutPaymentPage';
import {
  FaqPage,
  LegalPolicyPage,
  NotFoundPage,
  VerifyCertificatePage,
} from './pages/public/InfoPages';
import {
  AdminLoginPage,
  ForgotPasswordPage,
  LoginPage,
  RegisterPage,
} from './pages/auth/AuthPages';
import { ResetPasswordPage } from './pages/public/ResetPasswordPage';
import { AuthModalProvider } from './contexts/AuthModalContext';
import { AuthModal } from './components/AuthModal';
import { PopupBannerModal } from './components/PopupBannerModal';
import { DesignStyleInjector } from './components/DesignStyleInjector';

// Student Portal Pages
import { StudentDashboardPage } from './pages/student/StudentDashboardPage';
import { StudentMyCoursesPage, StudentWishlistPage } from './pages/student/StudentMyCoursesPage';
import { StudentLearningPlayerPage } from './pages/student/StudentLearningPlayerPage';
import {
  StudentAssignmentsPage,
  StudentMockTestsPage,
  StudentStudyMaterialsPage,
} from './pages/student/StudentAssessmentsPage';
import {
  StudentCertificatesPage,
  StudentNotificationsPage,
  StudentOrdersPage,
  StudentPaymentsPage,
  StudentProfilePage,
  StudentSupportPage,
} from './pages/student/StudentAccountPages';

// Admin Portal Pages
import { AdminOverviewPage, AdminReportsPage } from './pages/admin/AdminOverviewAndReports';
import {
  AdminCategoriesPage,
  AdminCoursesPage,
  AdminCurriculumPage,
} from './pages/admin/AdminCatalogPages';
import { AdminBundlesPage } from './pages/admin/AdminBundlesPage';
import {
  AdminAuditLogsPage,
  AdminInstructorsPage,
  AdminRolesPage,
  AdminStudentsPage,
} from './pages/admin/AdminUsersAndRolesPages';
import {
  AdminCouponsPage,
  AdminEnrollmentsPage,
  AdminOrdersAndPaymentsPage,
} from './pages/admin/AdminCommercePages';
import { AdminInstructorPayoutsPage } from './pages/admin/AdminInstructorPayoutsPage';
import {
  AdminAssignmentsAndExamsPage,
  AdminCertificatesPage,
  AdminReviewsPage,
  AdminStudyMaterialsPage,
} from './pages/admin/AdminAcademicsPages';
import {
  AdminCmsPage,
  AdminPaymentGatewaysPage,
  AdminSettingsPage,
  AdminSupportAndContactsPage,
} from './pages/admin/AdminCmsSupportSettingsPages';
import {
  AdminSchoolFeesPage,
  AdminTutorialsPage,
} from './pages/admin/AdminTutorialsAndFeesPages';
import { AdminDesignStudioPage } from './pages/admin/AdminDesignStudioPage';
import { AdminShowcaseManagerPage } from './pages/admin/AdminShowcaseManagerPage';
import { AdminCheckoutDesignerPage } from './pages/admin/AdminCheckoutDesignerPage';
import { AdminCourseDatesPage } from './pages/admin/AdminCourseDatesPage';

// Instructor Portal Pages
import {
  InstructorAssignmentsPage,
  InstructorCoursesPage,
  InstructorDashboardPage,
  InstructorPayoutsPage,
  InstructorProfilePage,
  InstructorStudentsPage,
} from './pages/instructor/InstructorPortalPages';

function FirebaseActionHandler() {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const mode = params.get('mode');
    const oobCode = params.get('oobCode');
    if (
      oobCode &&
      (mode === 'resetPassword' || mode === 'verifyEmail') &&
      location.pathname !== '/reset-password'
    ) {
      navigate(`/reset-password${window.location.search}`, { replace: true });
    }
  }, [location.pathname, navigate]);

  return null;
}

export default function App() {
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);

  const rawBase = import.meta.env.BASE_URL || '/';
  const useHashRouter =
    import.meta.env.VITE_HASH_ROUTER === 'true' ||
    rawBase === './' ||
    (typeof window !== 'undefined' &&
      window.location.hostname.endsWith('.github.io') &&
      rawBase === '/');
  const routerBasename =
    rawBase === '/' || rawBase === './' ? '/' : rawBase.replace(/\/+$/, '');

  useEffect(() => {
    const handler = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handler);
    return () => window.removeEventListener('gmp-quota-exceeded', handler);
  }, []);

  const RouterComponent = useHashRouter ? HashRouter : BrowserRouter;
  const routerProps = useHashRouter ? {} : { basename: routerBasename };

  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <SettingsProvider>
            <CartProvider>
              {gmpQuotaExceeded && (
                <div
                  role="alert"
                  className="bg-amber-50 border-b border-amber-200 text-amber-950 px-4 py-2.5 text-xs flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2 max-w-5xl mx-auto">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>
                      The Google Maps Platform Demo Key has exceeded its temporary preview quota.{' '}
                      <a
                        href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                        target="_blank"
                        rel="noreferrer"
                        className="underline font-semibold"
                      >
                        Learn how to attach your own Google Cloud billing key
                      </a>
                      .
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setGmpQuotaExceeded(false)}
                    aria-label="Dismiss map quota warning"
                    className="p-1 text-amber-800 hover:text-amber-950"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              <RouterComponent {...routerProps}>
                <FirebaseActionHandler />
                <DesignStyleInjector />
                <AuthModalProvider>
                  <PopupBannerModal />
                  <AuthModal />
                  <Routes>
                  {/* Public Routes */}
                  <Route path="/" element={<HomePage />} />
                  <Route path="/courses" element={<CoursesPage />} />
                  <Route path="/courses/:slug" element={<CourseDetailPage />} />
                  <Route path="/bundles/:slug" element={<BundleDetailPage />} />
                  <Route path="/tutorials" element={<TutorialsPage />} />
                  <Route path="/tutorials/:id" element={<TutorialDetailPage />} />
                  <Route path="/school-fees" element={<SchoolFeesPage />} />
                  <Route path="/categories" element={<CategoriesPage />} />
                  <Route path="/study-materials" element={<StudyMaterialsPage />} />
                  <Route path="/about" element={<AboutPage />} />
                  <Route path="/contact" element={<ContactPage />} />
                  <Route path="/careers" element={<CareersPage />} />
                  <Route path="/blog" element={<BlogPage />} />
                  <Route path="/blog/:slug" element={<BlogPage />} />
                  <Route path="/faq" element={<FaqPage />} />
                  <Route path="/privacy-policy" element={<LegalPolicyPage type="privacy" />} />
                  <Route path="/terms" element={<LegalPolicyPage type="terms" />} />
                  <Route path="/refund-policy" element={<LegalPolicyPage type="refund" />} />
                  <Route path="/refund-returns-policy" element={<LegalPolicyPage type="refund" />} />
                  <Route path="/agreements" element={<LegalPolicyPage type="agreements" />} />
                  <Route path="/verify-certificate/:certificateId" element={<VerifyCertificatePage />} />

                  {/* Auth & Checkout */}
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/admin/login" element={<AdminLoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                  <Route path="/reset-password" element={<ResetPasswordPage />} />
                  <Route path="/checkout" element={<CheckoutPage />} />
                  <Route path="/checkout/payment" element={<CheckoutPaymentPage />} />
                  <Route path="/checkout/confirmation" element={<CheckoutConfirmationPage />} />

                  {/* Student Portal */}
                  <Route
                    path="/student/dashboard"
                    element={
                      <ProtectedStudentRoute>
                        <StudentDashboardPage />
                      </ProtectedStudentRoute>
                    }
                  />
                  <Route
                    path="/student/my-courses"
                    element={
                      <ProtectedStudentRoute>
                        <StudentMyCoursesPage />
                      </ProtectedStudentRoute>
                    }
                  />
                  <Route
                    path="/student/learning/:courseId"
                    element={
                      <ProtectedStudentRoute>
                        <StudentLearningPlayerPage />
                      </ProtectedStudentRoute>
                    }
                  />
                  <Route
                    path="/student/study-materials"
                    element={
                      <ProtectedStudentRoute>
                        <StudentStudyMaterialsPage />
                      </ProtectedStudentRoute>
                    }
                  />
                  <Route
                    path="/student/assignments"
                    element={
                      <ProtectedStudentRoute>
                        <StudentAssignmentsPage />
                      </ProtectedStudentRoute>
                    }
                  />
                  <Route
                    path="/student/mock-tests"
                    element={
                      <ProtectedStudentRoute>
                        <StudentMockTestsPage />
                      </ProtectedStudentRoute>
                    }
                  />
                  <Route
                    path="/student/certificates"
                    element={
                      <ProtectedStudentRoute>
                        <StudentCertificatesPage />
                      </ProtectedStudentRoute>
                    }
                  />
                  <Route
                    path="/student/my-orders"
                    element={
                      <ProtectedStudentRoute>
                        <StudentOrdersPage />
                      </ProtectedStudentRoute>
                    }
                  />
                  <Route
                    path="/student/payments"
                    element={
                      <ProtectedStudentRoute>
                        <StudentPaymentsPage />
                      </ProtectedStudentRoute>
                    }
                  />
                  <Route
                    path="/student/wishlist"
                    element={
                      <ProtectedStudentRoute>
                        <StudentWishlistPage />
                      </ProtectedStudentRoute>
                    }
                  />
                  <Route
                    path="/student/notifications"
                    element={
                      <ProtectedStudentRoute>
                        <StudentNotificationsPage />
                      </ProtectedStudentRoute>
                    }
                  />
                  <Route
                    path="/student/profile"
                    element={
                      <ProtectedStudentRoute>
                        <StudentProfilePage />
                      </ProtectedStudentRoute>
                    }
                  />
                  <Route
                    path="/student/support"
                    element={
                      <ProtectedStudentRoute>
                        <StudentSupportPage />
                      </ProtectedStudentRoute>
                    }
                  />

                  {/* Admin Portal */}
                  <Route
                    path="/admin"
                    element={
                      <ProtectedAdminRoute>
                        <AdminOverviewPage />
                      </ProtectedAdminRoute>
                    }
                  />
                  <Route
                    path="/admin/students"
                    element={
                      <ProtectedAdminRoute allowedRoles={['super_admin', 'admin', 'support_staff']}>
                        <AdminStudentsPage />
                      </ProtectedAdminRoute>
                    }
                  />
                  <Route
                    path="/admin/instructors"
                    element={
                      <ProtectedAdminRoute allowedRoles={['super_admin', 'admin', 'course_manager']}>
                        <AdminInstructorsPage />
                      </ProtectedAdminRoute>
                    }
                  />
                  <Route
                    path="/admin/courses"
                    element={
                      <ProtectedAdminRoute allowedRoles={['super_admin', 'admin', 'course_manager']}>
                        <AdminCoursesPage />
                      </ProtectedAdminRoute>
                    }
                  />
                  <Route
                    path="/admin/course-dates"
                    element={
                      <ProtectedAdminRoute allowedRoles={['super_admin', 'admin', 'course_manager']}>
                        <AdminCourseDatesPage />
                      </ProtectedAdminRoute>
                    }
                  />
                  <Route
                    path="/admin/bundles"
                    element={
                      <ProtectedAdminRoute allowedRoles={['super_admin', 'admin', 'course_manager']}>
                        <AdminBundlesPage />
                      </ProtectedAdminRoute>
                    }
                  />
                  <Route
                    path="/admin/tutorials"
                    element={
                      <ProtectedAdminRoute allowedRoles={['super_admin', 'admin', 'course_manager']}>
                        <AdminTutorialsPage />
                      </ProtectedAdminRoute>
                    }
                  />
                  <Route
                    path="/admin/school-fees"
                    element={
                      <ProtectedAdminRoute allowedRoles={['super_admin', 'admin']}>
                        <AdminSchoolFeesPage />
                      </ProtectedAdminRoute>
                    }
                  />
                  <Route
                    path="/admin/categories"
                    element={
                      <ProtectedAdminRoute allowedRoles={['super_admin', 'admin', 'course_manager']}>
                        <AdminCategoriesPage />
                      </ProtectedAdminRoute>
                    }
                  />
                  <Route
                    path="/admin/chapters"
                    element={
                      <ProtectedAdminRoute allowedRoles={['super_admin', 'admin', 'course_manager', 'instructor']}>
                        <AdminCurriculumPage mode="chapters" />
                      </ProtectedAdminRoute>
                    }
                  />
                  <Route
                    path="/admin/lessons"
                    element={
                      <ProtectedAdminRoute allowedRoles={['super_admin', 'admin', 'course_manager', 'instructor']}>
                        <AdminCurriculumPage mode="lessons" />
                      </ProtectedAdminRoute>
                    }
                  />
                  <Route
                    path="/admin/enrollments"
                    element={
                      <ProtectedAdminRoute allowedRoles={['super_admin', 'admin']}>
                        <AdminEnrollmentsPage />
                      </ProtectedAdminRoute>
                    }
                  />
                  <Route
                    path="/admin/orders"
                    element={
                      <ProtectedAdminRoute allowedRoles={['super_admin', 'admin']}>
                        <AdminOrdersAndPaymentsPage mode="orders" />
                      </ProtectedAdminRoute>
                    }
                  />
                  <Route
                    path="/admin/payments"
                    element={
                      <ProtectedAdminRoute allowedRoles={['super_admin', 'admin']}>
                        <AdminOrdersAndPaymentsPage mode="payments" />
                      </ProtectedAdminRoute>
                    }
                  />
                  <Route
                    path="/admin/payment-gateways"
                    element={
                      <ProtectedAdminRoute allowedRoles={['super_admin', 'admin']}>
                        <AdminPaymentGatewaysPage />
                      </ProtectedAdminRoute>
                    }
                  />
                  <Route
                    path="/admin/payouts"
                    element={
                      <ProtectedAdminRoute allowedRoles={['super_admin', 'admin']}>
                        <AdminInstructorPayoutsPage />
                      </ProtectedAdminRoute>
                    }
                  />
                  <Route
                    path="/admin/coupons"
                    element={
                      <ProtectedAdminRoute allowedRoles={['super_admin', 'admin']}>
                        <AdminCouponsPage />
                      </ProtectedAdminRoute>
                    }
                  />
                  <Route
                    path="/admin/study-materials"
                    element={
                      <ProtectedAdminRoute allowedRoles={['super_admin', 'admin', 'course_manager', 'instructor']}>
                        <AdminStudyMaterialsPage />
                      </ProtectedAdminRoute>
                    }
                  />
                  <Route
                    path="/admin/assignments"
                    element={
                      <ProtectedAdminRoute allowedRoles={['super_admin', 'admin', 'course_manager', 'instructor']}>
                        <AdminAssignmentsAndExamsPage mode="assignments" />
                      </ProtectedAdminRoute>
                    }
                  />
                  <Route
                    path="/admin/examinations"
                    element={
                      <ProtectedAdminRoute allowedRoles={['super_admin', 'admin', 'course_manager', 'instructor']}>
                        <AdminAssignmentsAndExamsPage mode="examinations" />
                      </ProtectedAdminRoute>
                    }
                  />
                  <Route
                    path="/admin/certificates"
                    element={
                      <ProtectedAdminRoute allowedRoles={['super_admin', 'admin']}>
                        <AdminCertificatesPage />
                      </ProtectedAdminRoute>
                    }
                  />
                  <Route
                    path="/admin/reviews"
                    element={
                      <ProtectedAdminRoute allowedRoles={['super_admin', 'admin', 'support_staff']}>
                        <AdminReviewsPage />
                      </ProtectedAdminRoute>
                    }
                  />
                  <Route
                    path="/admin/support"
                    element={
                      <ProtectedAdminRoute allowedRoles={['super_admin', 'admin', 'support_staff']}>
                        <AdminSupportAndContactsPage mode="support" />
                      </ProtectedAdminRoute>
                    }
                  />
                  <Route
                    path="/admin/contact-messages"
                    element={
                      <ProtectedAdminRoute allowedRoles={['super_admin', 'admin', 'support_staff']}>
                        <AdminSupportAndContactsPage mode="contacts" />
                      </ProtectedAdminRoute>
                    }
                  />
                  <Route
                    path="/admin/reports"
                    element={
                      <ProtectedAdminRoute allowedRoles={['super_admin', 'admin']}>
                        <AdminReportsPage />
                      </ProtectedAdminRoute>
                    }
                  />
                  <Route
                    path="/admin/cms"
                    element={
                      <ProtectedAdminRoute allowedRoles={['super_admin', 'admin']}>
                        <AdminCmsPage section="homepage" />
                      </ProtectedAdminRoute>
                    }
                  />
                  <Route
                    path="/admin/design"
                    element={
                      <ProtectedAdminRoute allowedRoles={['super_admin', 'admin']}>
                        <AdminDesignStudioPage />
                      </ProtectedAdminRoute>
                    }
                  />
                  <Route
                    path="/admin/design/showcase"
                    element={
                      <ProtectedAdminRoute allowedRoles={['super_admin']}>
                        <AdminShowcaseManagerPage />
                      </ProtectedAdminRoute>
                    }
                  />
                  <Route
                    path="/admin/design/checkout"
                    element={
                      <ProtectedAdminRoute allowedRoles={['super_admin', 'admin']}>
                        <AdminCheckoutDesignerPage />
                      </ProtectedAdminRoute>
                    }
                  />
                  <Route
                    path="/admin/cms/about"
                    element={
                      <ProtectedAdminRoute allowedRoles={['super_admin', 'admin']}>
                        <AdminCmsPage section="about" />
                      </ProtectedAdminRoute>
                    }
                  />
                  <Route
                    path="/admin/cms/leadership"
                    element={
                      <ProtectedAdminRoute allowedRoles={['super_admin', 'admin']}>
                        <AdminCmsPage section="leadership" />
                      </ProtectedAdminRoute>
                    }
                  />
                  <Route
                    path="/admin/cms/contact"
                    element={
                      <ProtectedAdminRoute allowedRoles={['super_admin', 'admin']}>
                        <AdminCmsPage section="contact" />
                      </ProtectedAdminRoute>
                    }
                  />
                  <Route
                    path="/admin/cms/careers"
                    element={
                      <ProtectedAdminRoute allowedRoles={['super_admin', 'admin']}>
                        <AdminCmsPage section="careers" />
                      </ProtectedAdminRoute>
                    }
                  />
                  <Route
                    path="/admin/cms/blog"
                    element={
                      <ProtectedAdminRoute allowedRoles={['super_admin', 'admin']}>
                        <AdminCmsPage section="blog" />
                      </ProtectedAdminRoute>
                    }
                  />
                  <Route
                    path="/admin/cms/faq"
                    element={
                      <ProtectedAdminRoute allowedRoles={['super_admin', 'admin']}>
                        <AdminCmsPage section="faq" />
                      </ProtectedAdminRoute>
                    }
                  />
                  <Route
                    path="/admin/cms/refund-policy"
                    element={
                      <ProtectedAdminRoute allowedRoles={['super_admin', 'admin']}>
                        <AdminCmsPage section="refund-policy" />
                      </ProtectedAdminRoute>
                    }
                  />
                  <Route
                    path="/admin/cms/terms"
                    element={
                      <ProtectedAdminRoute allowedRoles={['super_admin', 'admin']}>
                        <AdminCmsPage section="terms" />
                      </ProtectedAdminRoute>
                    }
                  />
                  <Route
                    path="/admin/cms/privacy-policy"
                    element={
                      <ProtectedAdminRoute allowedRoles={['super_admin', 'admin']}>
                        <AdminCmsPage section="privacy-policy" />
                      </ProtectedAdminRoute>
                    }
                  />
                  <Route
                    path="/admin/cms/agreements"
                    element={
                      <ProtectedAdminRoute allowedRoles={['super_admin', 'admin']}>
                        <AdminCmsPage section="agreements" />
                      </ProtectedAdminRoute>
                    }
                  />
                  <Route
                    path="/admin/roles"
                    element={
                      <ProtectedAdminRoute allowedRoles={['super_admin', 'admin']}>
                        <AdminRolesPage />
                      </ProtectedAdminRoute>
                    }
                  />
                  <Route
                    path="/admin/settings"
                    element={
                      <ProtectedAdminRoute allowedRoles={['super_admin', 'admin']}>
                        <AdminSettingsPage />
                      </ProtectedAdminRoute>
                    }
                  />
                  <Route
                    path="/admin/audit-logs"
                    element={
                      <ProtectedAdminRoute allowedRoles={['super_admin', 'admin']}>
                        <AdminAuditLogsPage />
                      </ProtectedAdminRoute>
                    }
                  />

                  {/* Instructor Portal */}
                  <Route
                    path="/instructor/dashboard"
                    element={
                      <ProtectedInstructorRoute>
                        <InstructorDashboardPage />
                      </ProtectedInstructorRoute>
                    }
                  />
                  <Route
                    path="/instructor/courses"
                    element={
                      <ProtectedInstructorRoute>
                        <InstructorCoursesPage />
                      </ProtectedInstructorRoute>
                    }
                  />
                  <Route
                    path="/instructor/students"
                    element={
                      <ProtectedInstructorRoute>
                        <InstructorStudentsPage />
                      </ProtectedInstructorRoute>
                    }
                  />
                  <Route
                    path="/instructor/assignments"
                    element={
                      <ProtectedInstructorRoute>
                        <InstructorAssignmentsPage />
                      </ProtectedInstructorRoute>
                    }
                  />
                  <Route
                    path="/instructor/payouts"
                    element={
                      <ProtectedInstructorRoute>
                        <InstructorPayoutsPage />
                      </ProtectedInstructorRoute>
                    }
                  />
                  <Route
                    path="/instructor/profile"
                    element={
                      <ProtectedInstructorRoute>
                        <InstructorProfilePage />
                      </ProtectedInstructorRoute>
                    }
                  />

                  {/* Fallback 404 */}
                  <Route path="*" element={<NotFoundPage />} />
                </Routes>
                </AuthModalProvider>
              </RouterComponent>
            </CartProvider>
          </SettingsProvider>
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
