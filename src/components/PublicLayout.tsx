import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, Moon, ShoppingCart, Sun, User as UserIcon, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useAuthModal } from '../contexts/AuthModalContext';
import { useCart } from '../contexts/CartContext';
import { useSettings } from '../contexts/SettingsContext';
import { useTheme } from '../contexts/ThemeContext';
import { BRAND_PARENT_UNIT } from '../data/demoSeedData';
import { BrandLockup } from './BrandLockup';
import { CartDrawer } from './CartDrawer';
import { SocialLinksRow } from './SocialLinksRow';
import { resolveHeaderBrandConfig } from '../utils/headerAndHeroDefaults';

export function PublicLayout({ children }: { children: React.ReactNode }) {
  const { firebaseUser, profile, isStaff, isInstructor, role } = useAuth();
  const { openAuthModal } = useAuthModal();
  const { items, setDrawerOpen } = useCart();
  const { settings } = useSettings();
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const dashboardPath = isStaff
    ? isInstructor && !['super_admin', 'admin', 'course_manager', 'support_staff'].includes(role)
      ? '/instructor/dashboard'
      : '/admin'
    : '/student/dashboard';

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium whitespace-nowrap shrink-0 transition-colors pb-1 border-b-2 ${
      isActive
        ? 'text-[#0B1F3A] dark:text-white border-amber-500'
        : 'text-slate-600 dark:text-slate-300 border-transparent hover:text-[#0B1F3A] dark:hover:text-white hover:border-[#1D4ED8]/50'
    }`;

  const headerBrand = resolveHeaderBrandConfig(settings.headerBrandConfig);

  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {settings.promoBanner && (
        <div className="bg-[#0B1F3A] text-amber-300 text-xs font-medium py-2 px-4 text-center border-b border-amber-500/20">
          {settings.promoBanner}
        </div>
      )}

      {/* Top Bar Contract: Zone 1 (Brand Lockup) — Zone 2 (5 concise links) — Zone 3 (Transparent hover auth triggers + utility) */}
      <header data-design-section="header" className="sticky top-0 z-40 bg-white/85 dark:bg-slate-950/85 backdrop-blur-xl border-b border-slate-200/80 dark:border-slate-800/80">
        <div
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex items-center justify-between gap-6"
          style={{ minHeight: `${headerBrand.headerHeightPx}px` }}
        >
          {/* Zone 1: Emblem + Professional's Academy + A Unit of M.A.P. Enterprises */}
          <Link to="/" className="shrink-0 group">
            <BrandLockup
              size="sm"
              useHeaderConfig
              className="transition-transform duration-200 group-hover:scale-[1.01]"
            />
          </Link>

          {/* Zone 2: Concise single-line navigation links */}
          <nav className="hidden lg:flex items-center gap-5" aria-label="Primary">
            <NavLink to="/courses" className={navLinkClass}>
              All Courses
            </NavLink>
            <NavLink to="/tutorials" className={navLinkClass}>
              Tutorials
            </NavLink>
            <NavLink to="/categories" className={navLinkClass}>
              Categories
            </NavLink>
            <NavLink to="/about" className={navLinkClass}>
              About Us
            </NavLink>
            <NavLink to="/contact" className={navLinkClass}>
              Contact Us
            </NavLink>
          </nav>

          {/* Zone 3: Transparent hover auth pop-up triggers & essential utility */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle light and dark theme"
              className="p-2 rounded-xl text-slate-600 dark:text-slate-300 bg-transparent hover:bg-slate-100/80 dark:hover:bg-slate-800/80 transition-all duration-200"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open course cart"
              className="relative p-2 rounded-xl text-slate-600 dark:text-slate-300 bg-transparent hover:bg-slate-100/80 dark:hover:bg-slate-800/80 transition-all duration-200"
            >
              <ShoppingCart className="w-4 h-4" />
              {items.length > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#1D4ED8] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {items.length}
                </span>
              )}
            </button>

            {firebaseUser ? (
              <button
                type="button"
                onClick={() => navigate(dashboardPath)}
                className="hidden sm:inline-flex items-center gap-2 pl-2 pr-3.5 py-1.5 rounded-xl text-xs font-semibold bg-[#0B1F3A] text-white border border-amber-400/30 hover:bg-[#1D4ED8] hover:-translate-y-0.5 hover:shadow-md transition-all duration-200 whitespace-nowrap shrink-0"
              >
                {profile?.photoURL || firebaseUser?.photoURL ? (
                  <img
                    src={profile?.photoURL || firebaseUser?.photoURL || ''}
                    alt={profile?.fullName || firebaseUser?.displayName || 'Profile'}
                    referrerPolicy="no-referrer"
                    className="w-5 h-5 rounded-full object-cover border border-white/40"
                  />
                ) : (
                  <UserIcon className="w-3.5 h-3.5" />
                )}
                {isStaff ? 'Portal' : 'Dashboard'}
              </button>
            ) : (
              <div className="hidden sm:flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openAuthModal('login')}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-white/30 dark:bg-slate-900/30 backdrop-blur-md text-[#0B1F3A] dark:text-white border border-[#0B1F3A]/20 dark:border-white/20 hover:bg-[#0B1F3A]/10 dark:hover:bg-white/15 hover:border-[#1D4ED8]/60 hover:-translate-y-0.5 hover:shadow-sm transition-all duration-200 whitespace-nowrap shrink-0"
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => openAuthModal('register')}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#0B1F3A]/90 backdrop-blur-md text-white border border-amber-400/40 hover:bg-[#1D4ED8] hover:border-amber-300 hover:-translate-y-0.5 hover:shadow-md transition-all duration-200 whitespace-nowrap shrink-0"
                >
                  Register
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Toggle mobile navigation"
              className="lg:hidden p-2 rounded-xl text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile navigation drawer */}
        {mobileOpen && (
          <div className="lg:hidden border-t border-slate-200/80 dark:border-slate-800/80 bg-white/95 dark:bg-slate-950/95 backdrop-blur-xl px-4 py-4 space-y-2">
            {[
              { to: '/', label: 'Home' },
              { to: '/courses', label: 'All Courses' },
              { to: '/tutorials', label: 'Tutorials' },
              { to: '/categories', label: 'Categories' },
              { to: '/about', label: 'About Us' },
              { to: '/contact', label: 'Contact Us' },
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className="block py-2 px-3 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900"
              >
                {item.label}
              </Link>
            ))}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center gap-3">
              {firebaseUser ? (
                <Link
                  to={dashboardPath}
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center py-2.5 rounded-xl text-sm font-semibold bg-[#0B1F3A] text-white"
                >
                  Open Dashboard
                </Link>
              ) : (
                <div className="w-full space-y-2">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setMobileOpen(false);
                        openAuthModal('login');
                      }}
                      className="flex-1 text-center py-2.5 rounded-xl text-sm font-semibold bg-white/40 dark:bg-slate-900/40 backdrop-blur-md border border-slate-300 dark:border-slate-700 hover:border-[#1D4ED8] transition-colors"
                    >
                      Login
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileOpen(false);
                        openAuthModal('register');
                      }}
                      className="flex-1 text-center py-2.5 rounded-xl text-sm font-semibold bg-[#0B1F3A] text-white border border-amber-400/30 hover:bg-[#1D4ED8] transition-colors"
                    >
                      Register
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer data-design-section="footer" className="bg-[#0B1F3A] text-slate-200 border-t-2 border-amber-500/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          <div className="space-y-4">
            <BrandLockup
              size="md"
              tone="dark"
              useHeaderConfig={headerBrand.applyToFooter}
            />
            <p className="text-sm text-slate-300 leading-relaxed">
              Structured courses, curated study materials, mock tests, and QR-verified certification for learners and working professionals.
            </p>
            <SocialLinksRow platforms={settings.socialPlatforms} tone="dark" variant="icon" className="pt-1" />
          </div>

          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-white">Academics</h4>
            <ul className="space-y-2 text-sm text-slate-300">
              <li><Link to="/courses" className="hover:text-amber-300 transition-colors">All Courses</Link></li>
              <li><Link to="/tutorials" className="hover:text-amber-300 transition-colors">Video Tutorials</Link></li>
              <li><Link to="/categories" className="hover:text-amber-300 transition-colors">Course Categories</Link></li>
              <li><Link to="/blog" className="hover:text-amber-300 transition-colors">Blog &amp; Insights</Link></li>
              <li><Link to="/student/dashboard" className="hover:text-amber-300 transition-colors">Student Portal</Link></li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-white">Institution &amp; Policies</h4>
            <ul className="space-y-2 text-sm text-slate-300">
              <li><Link to="/about" className="hover:text-amber-300 transition-colors">About Us</Link></li>
              <li><Link to="/careers" className="hover:text-amber-300 transition-colors">Careers</Link></li>
              <li><Link to="/faq" className="hover:text-amber-300 transition-colors">Frequently Asked Questions</Link></li>
              <li><Link to="/privacy-policy" className="hover:text-amber-300 transition-colors">Privacy Policy</Link></li>
              <li><Link to="/terms" className="hover:text-amber-300 transition-colors">Terms &amp; Conditions</Link></li>
              <li><Link to="/refund-policy" className="hover:text-amber-300 transition-colors">Refund &amp; Returns Policy</Link></li>
              <li><Link to="/agreements" className="hover:text-amber-300 transition-colors">Agreements</Link></li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-white">Admissions &amp; Support</h4>
            <p className="text-sm text-slate-300">{settings.address}</p>
            <p className="text-sm text-slate-300">{settings.contactEmail}</p>
            <p className="text-sm text-slate-300">
              {settings.enquiryEmail || 'enquiry@mapeduseva.co.in'}
            </p>
            <p className="text-sm text-slate-300 tabular-nums">{settings.contactPhone}</p>
            <div className="pt-2 text-xs text-slate-300">
              <Link to="/contact" className="text-amber-400 hover:text-amber-300 font-semibold">
                Send an Inquiry - {settings.inquiryEmail || 'info@mapeduseva.co.in'}
              </Link>
            </div>
          </div>
        </div>
        <div className="border-t border-slate-800/80 py-5 px-4 text-center text-xs text-slate-400">
          {(
            (settings.footerCopyright ?? '').trim() ||
            `© ${new Date().getFullYear()} ${settings.siteName} · ${BRAND_PARENT_UNIT}. All rights reserved.`
          ).replace(/\{year\}/gi, String(new Date().getFullYear()))}
        </div>
      </footer>

      <CartDrawer />
    </div>
  );
}
