import React, { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Camera, ExternalLink, LogOut, Menu, Moon, Sun, Upload, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { logoutUser, updateOwnProfile } from '../services/firebaseAuth';
import { uploadCmsImageWithFallback } from '../services/storageService';
import { BrandLockup } from './BrandLockup';

export interface SidebarLink {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}

interface DashboardLayoutProps {
  title: string;
  portalLabel: string;
  links: SidebarLink[];
  children: React.ReactNode;
}

export function DashboardLayout({
  title,
  portalLabel,
  links,
  children,
}: DashboardLayoutProps) {
  const { profile, firebaseUser, role, refreshProfile } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const [photoModalOpen, setPhotoModalOpen] = useState(false);
  const [draftPhotoUrl, setDraftPhotoUrl] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [savingPhoto, setSavingPhoto] = useState(false);
  const [photoMsg, setPhotoMsg] = useState<string | null>(null);
  const navigate = useNavigate();

  const displayName = profile?.fullName || firebaseUser?.displayName || 'User';
  const initials = (profile?.fullName || firebaseUser?.email || 'U').slice(0, 2).toUpperCase();
  const activePhotoUrl = (profile?.photoURL || firebaseUser?.photoURL || '').trim();

  useEffect(() => {
    setAvatarError(false);
  }, [activePhotoUrl]);

  const openPhotoModal = () => {
    setDraftPhotoUrl(activePhotoUrl);
    setPhotoMsg(null);
    setPhotoModalOpen(true);
  };

  const handlePhotoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !firebaseUser) return;
    setUploadingPhoto(true);
    setPhotoMsg(null);
    try {
      const { url } = await uploadCmsImageWithFallback(
        `users/${firebaseUser.uid}/avatar`,
        file,
        undefined,
        { maxWidth: 512, maxHeight: 512, maxChars: 120_000 }
      );
      setDraftPhotoUrl(url);
      setPhotoMsg('Photo uploaded. Click Save Photo to apply it to your dashboard.');
    } catch (err) {
      setPhotoMsg(err instanceof Error ? err.message : 'Unable to upload photo.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSavePhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setSavingPhoto(true);
    setPhotoMsg(null);
    try {
      await updateOwnProfile(firebaseUser.uid, {
        fullName: profile?.fullName || firebaseUser.displayName || 'Learner',
        mobile: profile?.mobile || '',
        photoURL: draftPhotoUrl.trim(),
      });
      await refreshProfile();
      setAvatarError(false);
      setPhotoModalOpen(false);
    } catch (err) {
      setPhotoMsg(err instanceof Error ? err.message : 'Unable to update profile picture.');
    } finally {
      setSavingPhoto(false);
    }
  };

  const handleLogout = async () => {
    await logoutUser();
    navigate('/');
  };

  const renderAvatar = (sizeClass: string, textClass: string) => {
    if (activePhotoUrl && !avatarError) {
      return (
        <img
          src={activePhotoUrl}
          alt={displayName}
          referrerPolicy="no-referrer"
          onError={() => setAvatarError(true)}
          className={`${sizeClass} rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0`}
        />
      );
    }
    return (
      <div
        className={`${sizeClass} rounded-full bg-[#0B1F3A] text-white flex items-center justify-center ${textClass} font-bold shrink-0`}
      >
        {initials}
      </div>
    );
  };

  const navContent = (
    <div className="flex flex-col h-full">
      <div className="h-[76px] px-4 pr-10 lg:pr-4 border-b border-slate-200 dark:border-slate-800 flex flex-col justify-center gap-0.5">
        <Link to="/" className="block min-w-0">
          <BrandLockup size="xs" />
        </Link>
        <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 pl-[50px] truncate">
          {portalLabel}
        </p>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {links.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={
                item.to === '/admin' ||
                item.to === '/admin/cms' ||
                item.to === '/student/dashboard' ||
                item.to === '/instructor/dashboard'
              }
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#0B1F3A] text-white dark:bg-[#1D4ED8]'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white'
                }`
              }
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {typeof item.badge === 'number' && item.badge > 0 && (
                <span className="text-xs font-mono font-semibold tabular-nums px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-700 dark:text-amber-300">
                  {item.badge}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={openPhotoModal}
            title="Update Profile Picture"
            className="relative group shrink-0 rounded-full focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
          >
            {renderAvatar('w-10 h-10', 'text-xs')}
            <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#1D4ED8] text-white flex items-center justify-center border border-white dark:border-slate-900">
              <Camera className="w-2.5 h-2.5" />
            </span>
          </button>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
              {displayName}
            </p>
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate capitalize">
                {(role || 'student').replace(/_/g, ' ')}
              </p>
              <button
                type="button"
                onClick={openPhotoModal}
                className="text-[11px] font-semibold text-[#1D4ED8] dark:text-blue-400 hover:underline shrink-0"
              >
                {activePhotoUrl ? 'Edit Photo' : 'Add Photo'}
              </button>
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-72 shrink-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 sticky top-0 h-screen">
        {navContent}
      </aside>

      {/* Mobile Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-white dark:bg-slate-900 h-full border-r border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="absolute top-4 right-4 p-1.5 text-slate-500"
              aria-label="Close menu"
            >
              <X className="w-5 h-5" />
            </button>
            {navContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-[76px] bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Open sidebar"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 truncate font-display">
              {title}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <Link
              to="/courses"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              Public Site
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
            <button
              type="button"
              onClick={openPhotoModal}
              title="Profile Picture Options"
              className="inline-flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 hover:border-[#1D4ED8] transition-colors shrink-0"
            >
              {renderAvatar('w-7 h-7', 'text-[11px]')}
              <span className="hidden sm:inline text-xs font-semibold text-slate-700 dark:text-slate-200 max-w-[120px] truncate">
                {displayName}
              </span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1400px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Profile Picture Updater Modal */}
      {photoModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
          onClick={() => setPhotoModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#0B1F3A] dark:text-white font-display">
                Dashboard Profile Picture
              </h2>
              <button
                type="button"
                onClick={() => setPhotoModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Close profile picture modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-4">
              {draftPhotoUrl ? (
                <img
                  src={draftPhotoUrl}
                  alt={displayName}
                  referrerPolicy="no-referrer"
                  className="w-16 h-16 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                />
              ) : (
                <div className="w-16 h-16 rounded-full bg-[#0B1F3A] text-white flex items-center justify-center text-lg font-bold shrink-0">
                  {initials}
                </div>
              )}
              <div className="space-y-1.5 text-xs">
                <p className="font-semibold text-slate-900 dark:text-white">{displayName}</p>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold bg-[#1D4ED8] text-white hover:bg-[#1E40AF] cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  {uploadingPhoto ? 'Uploading...' : 'Upload Photo'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handlePhotoFileChange}
                  />
                </label>
              </div>
            </div>

            <form onSubmit={handleSavePhoto} className="space-y-4">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Or paste image URL
                </label>
                <input
                  type="url"
                  value={draftPhotoUrl}
                  onChange={(e) => setDraftPhotoUrl(e.target.value)}
                  placeholder="https://example.com/photo.jpg"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                />
              </div>

              {photoMsg && (
                <p className="text-xs font-medium text-[#1D4ED8] dark:text-blue-400">{photoMsg}</p>
              )}

              <div className="flex items-center justify-between gap-2 pt-1">
                {draftPhotoUrl ? (
                  <button
                    type="button"
                    onClick={() => setDraftPhotoUrl('')}
                    className="px-3 py-2 rounded-lg text-xs font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                  >
                    Remove Photo
                  </button>
                ) : (
                  <span />
                )}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPhotoModalOpen(false)}
                    className="px-3 py-2 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingPhoto || uploadingPhoto}
                    className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#0B1F3A] text-white hover:bg-[#1D4ED8] disabled:opacity-50"
                  >
                    {savingPhoto ? 'Saving...' : 'Save Photo'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
