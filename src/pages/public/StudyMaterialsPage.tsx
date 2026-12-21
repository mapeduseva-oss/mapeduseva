import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, FileText, Lock, Search } from 'lucide-react';
import { PublicLayout } from '../../components/PublicLayout';
import { PageHeroBanner } from '../../components/PageHeroBanner';
import { SeoHead } from '../../components/SeoHead';
import { useAuth } from '../../contexts/AuthContext';
import { useAuthModal } from '../../contexts/AuthModalContext';
import { useSettings } from '../../contexts/SettingsContext';
import { BRAND_PARENT_UNIT, DEMO_STUDY_MATERIALS } from '../../data/demoSeedData';
import {
  getEnrolledStudyMaterials,
  getPublicStudyMaterials,
  getStudentEnrollments,
} from '../../services/firestoreService';
import { sanitizeSafeDocHref } from '../../utils/safeUrl';
import type { StudyMaterial } from '../../types/academy';

const TYPES = [
  'All',
  'Study Notes',
  'PDF Document',
  'Video Tutorial',
  'Practice Material',
  'Worksheet',
  'Sample Paper',
] as const;

export function StudyMaterialsPage() {
  const { firebaseUser, role, isEmailVerified } = useAuth();
  const { openAuthModal } = useAuthModal();
  const { settings } = useSettings();
  const [materials, setMaterials] = useState<StudyMaterial[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedType, setSelectedType] = useState<string>('All');

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const publicMats = await getPublicStudyMaterials();
        let enrolledMats: StudyMaterial[] = [];
        if (firebaseUser && (role !== 'student' || isEmailVerified)) {
          const enrollments = await getStudentEnrollments(firebaseUser.uid);
          const courseIds = enrollments.map((e) => e.courseId);
          if (courseIds.length > 0) {
            enrolledMats = await getEnrolledStudyMaterials(courseIds);
          }
        }
        const combined = [...publicMats];
        for (const m of enrolledMats) {
          if (!combined.some((x) => x.materialId === m.materialId)) combined.push(m);
        }
        setMaterials(combined.length > 0 ? combined : (DEMO_STUDY_MATERIALS as StudyMaterial[]));
      } catch {
        setMaterials(DEMO_STUDY_MATERIALS as StudyMaterial[]);
      } finally {
        setLoading(false);
      }
    })();
  }, [firebaseUser, role, isEmailVerified]);

  const filtered = useMemo(() => {
    return materials.filter((m) => {
      if (selectedType !== 'All' && m.materialType !== selectedType) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          m.title.toLowerCase().includes(q) || m.description.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [materials, selectedType, search]);

  return (
    <PublicLayout>
      <SeoHead
        title={`Study Materials & Notes | ${settings.siteName}`}
        description={`Download curated study notes, formula handbooks, worksheets, and sample papers at ${settings.siteName} (${BRAND_PARENT_UNIT}).`}
        canonicalPath="/study-materials"
      />
      <PageHeroBanner pageKey="studyMaterials" fallbackPaddingY={40} innerClassName="space-y-2">
        <div>
          <p className="text-sm sm:text-base font-extrabold text-white tracking-tight font-display">
            {settings.siteName}
          </p>
          <p className="text-xs font-semibold text-amber-300">{BRAND_PARENT_UNIT}</p>
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold font-display">
          Study Materials &amp; Learning Resources
        </h1>
        <p className="text-sm text-slate-200 max-w-2xl">
          Access open study notes, formula handbooks, worksheets, and sample papers. Course-exclusive materials unlock automatically upon enrollment.
        </p>
      </PageHeroBanner>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div className="flex flex-col md:flex-row gap-4 justify-between items-stretch md:items-center bg-slate-50/85 dark:bg-slate-900/75 backdrop-blur-md p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
          <div className="flex flex-wrap gap-1.5">
            {TYPES.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setSelectedType(t)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all duration-200 whitespace-nowrap shrink-0 ${
                  selectedType === t
                    ? 'bg-[#0B1F3A] text-white shadow-xs'
                    : 'bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:border-[#1D4ED8]/50'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search study materials..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
            />
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-44 rounded-2xl bg-slate-100 dark:bg-slate-900 animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center border border-dashed border-slate-300 dark:border-slate-700 rounded-2xl text-sm text-slate-500">
            No study materials match your current filter.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((mat) => (
              <article
                key={mat.materialId}
                className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-[#1D4ED8]/50 hover:-translate-y-0.5 hover:shadow-md transition-all duration-200 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-semibold text-[#1D4ED8] dark:text-blue-400">
                      {mat.materialType}
                    </span>
                    <span>
                      {mat.accessType === 'free' ? 'Open Access' : 'Enrolled Only'} · {mat.fileType}
                    </span>
                  </div>
                  <h2 className="text-base font-bold text-[#0B1F3A] dark:text-white leading-snug font-display">
                    {mat.title}
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {mat.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  {mat.accessType === 'enrolled' && !firebaseUser ? (
                    <button
                      type="button"
                      onClick={() => openAuthModal('login', '/study-materials')}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400 hover:underline"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      Sign in &amp; enroll to unlock
                    </button>
                  ) : mat.accessType === 'enrolled' && role === 'student' && !isEmailVerified ? (
                    <Link
                      to="/student/dashboard"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400 hover:underline"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      Verify email to access enrolled material
                    </Link>
                  ) : !sanitizeSafeDocHref(mat.fileURL) ? (
                    <span className="text-xs text-slate-400">Resource link unavailable</span>
                  ) : mat.downloadable ? (
                    <a
                      href={sanitizeSafeDocHref(mat.fileURL)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B1F3A] dark:text-blue-400 hover:text-[#1D4ED8] hover:underline"
                    >
                      <Download className="w-4 h-4" />
                      Download {mat.fileType}
                    </a>
                  ) : (
                    <a
                      href={sanitizeSafeDocHref(mat.fileURL)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B1F3A] dark:text-blue-400 hover:text-[#1D4ED8] hover:underline"
                    >
                      <FileText className="w-4 h-4" />
                      View Resource
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
