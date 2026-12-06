import React, { useEffect, useState } from 'react';
import {
  Award,
  Bell,
  BookOpen,
  ClipboardList,
  Compass,
  CreditCard,
  FileText,
  Heart,
  LayoutDashboard,
  LifeBuoy,
  PlayCircle,
  Receipt,
  Timer,
  User,
} from 'lucide-react';
import { DashboardLayout, SidebarLink } from './DashboardLayout';
import { useAuth } from '../contexts/AuthContext';
import {
  getStudentEnrollments,
  subscribeUserNotifications,
} from '../services/firestoreService';

export function StudentShell({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const { firebaseUser } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);
  const [firstCourseId, setFirstCourseId] = useState<string | null>(null);

  useEffect(() => {
    if (!firebaseUser) return;
    const unsub = subscribeUserNotifications(firebaseUser.uid, (items) => {
      setUnreadCount(items.filter((i) => !i.read).length);
    });
    getStudentEnrollments(firebaseUser.uid)
      .then((enrolls) => {
        const active = enrolls.find(
          (e) =>
            e.paymentStatus === 'paid' &&
            (e.enrollmentStatus === 'active' || e.enrollmentStatus === 'completed')
        );
        if (active) setFirstCourseId(active.courseId);
      })
      .catch(() => {});
    return () => unsub();
  }, [firebaseUser]);

  const links: SidebarLink[] = [
    { to: '/student/dashboard', label: 'Overview', icon: LayoutDashboard },
    { to: '/student/my-courses', label: 'My Courses', icon: BookOpen },
    { to: '/courses', label: 'Browse Courses', icon: Compass },
    {
      to: firstCourseId ? `/student/learning/${firstCourseId}` : '/student/my-courses',
      label: 'My Learning',
      icon: PlayCircle,
    },
    { to: '/student/study-materials', label: 'Study Materials', icon: FileText },
    { to: '/student/assignments', label: 'Assignments', icon: ClipboardList },
    { to: '/student/mock-tests', label: 'Mock Tests', icon: Timer },
    { to: '/student/certificates', label: 'My Certificates', icon: Award },
    { to: '/student/my-orders', label: 'My Orders', icon: Receipt },
    { to: '/student/payments', label: 'Payment History', icon: CreditCard },
    { to: '/student/wishlist', label: 'Wishlist', icon: Heart },
    { to: '/student/notifications', label: 'Notifications', icon: Bell, badge: unreadCount },
    { to: '/student/profile', label: 'My Profile', icon: User },
    { to: '/student/support', label: 'Support Tickets', icon: LifeBuoy },
  ];

  return (
    <DashboardLayout title={title} portalLabel="Student Learning Portal" links={links}>
      {children}
    </DashboardLayout>
  );
}
