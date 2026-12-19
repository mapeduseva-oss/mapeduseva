import React from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  Briefcase,
  Building2,
  CalendarClock,
  ClipboardList,
  CreditCard,
  FileCheck2,
  FileEdit,
  FileText,
  FolderTree,
  GraduationCap,
  HelpCircle,
  History,
  IndianRupee,
  Layers,
  LayoutDashboard,
  LayoutTemplate,
  LifeBuoy,
  ListVideo,
  Lock,
  Mail,
  Newspaper,
  Package,
  Palette,
  Phone,
  Receipt,
  RotateCcw,
  Settings,
  ShieldCheck,
  Star,
  Tag,
  Timer,
  UserCheck,
  Users,
  Video,
  Wallet,
} from 'lucide-react';
import { DashboardLayout, SidebarLink } from './DashboardLayout';

export function AdminShell({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const links: SidebarLink[] = [
    { to: '/admin', label: 'Overview', icon: LayoutDashboard },
    { to: '/admin/students', label: 'Students', icon: Users },
    { to: '/admin/instructors', label: 'Instructors', icon: GraduationCap },
    { to: '/admin/courses', label: 'Courses', icon: BookOpen },
    { to: '/admin/course-dates', label: 'Course Dates', icon: CalendarClock },
    { to: '/admin/bundles', label: 'Course Bundles', icon: Package },
    { to: '/admin/tutorials', label: 'Video Tutorials', icon: Video },
    { to: '/admin/categories', label: 'Categories', icon: FolderTree },
    { to: '/admin/chapters', label: 'Chapters', icon: Layers },
    { to: '/admin/lessons', label: 'Lessons', icon: ListVideo },
    { to: '/admin/enrollments', label: 'Enrollments', icon: UserCheck },
    { to: '/admin/orders', label: 'Orders', icon: Receipt },
    { to: '/admin/payments', label: 'Payments', icon: CreditCard },
    { to: '/admin/payment-gateways', label: 'Payment Gateways', icon: Wallet },
    { to: '/admin/payouts', label: 'Instructor Payouts', icon: IndianRupee },
    { to: '/admin/coupons', label: 'Coupons', icon: Tag },
    { to: '/admin/study-materials', label: 'Study Materials', icon: FileText },
    { to: '/admin/assignments', label: 'Assignments', icon: ClipboardList },
    { to: '/admin/examinations', label: 'Mock Tests & Exams', icon: Timer },
    { to: '/admin/certificates', label: 'Certificates', icon: Award },
    { to: '/admin/reviews', label: 'Reviews', icon: Star },
    { to: '/admin/support', label: 'Support & Notices', icon: LifeBuoy },
    { to: '/admin/contact-messages', label: 'Contact Inquiries', icon: Mail },
    { to: '/admin/reports', label: 'Analytics & Reports', icon: BarChart3 },
    { to: '/admin/cms', label: 'Homepage & Banners', icon: FileEdit },
    { to: '/admin/design', label: 'Design & Typography', icon: Palette },
    { to: '/admin/design/showcase', label: 'Showcase & Image Manager', icon: LayoutTemplate },
    { to: '/admin/cms/about', label: 'About Us Page', icon: Building2 },
    { to: '/admin/cms/leadership', label: 'Leadership & Faculty', icon: Users },
    { to: '/admin/cms/contact', label: 'Contact Page', icon: Phone },
    { to: '/admin/cms/careers', label: 'Careers Page', icon: Briefcase },
    { to: '/admin/cms/blog', label: 'Blog Articles', icon: Newspaper },
    { to: '/admin/cms/faq', label: 'FAQ Manager', icon: HelpCircle },
    { to: '/admin/cms/refund-policy', label: 'Refund & Returns Policy', icon: RotateCcw },
    { to: '/admin/cms/terms', label: 'Terms & Conditions', icon: FileCheck2 },
    { to: '/admin/cms/privacy-policy', label: 'Privacy Policy', icon: Lock },
    { to: '/admin/cms/agreements', label: 'Agreements Copy', icon: FileCheck2 },
    { to: '/admin/roles', label: 'Admin Roles', icon: ShieldCheck },
    { to: '/admin/settings', label: 'Settings', icon: Settings },
    { to: '/admin/audit-logs', label: 'Audit Logs', icon: History },
  ];

  return (
    <DashboardLayout title={title} portalLabel="Academy Admin Console" links={links}>
      {children}
    </DashboardLayout>
  );
}
