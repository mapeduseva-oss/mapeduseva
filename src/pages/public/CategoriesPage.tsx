import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen } from 'lucide-react';
import { PublicLayout } from '../../components/PublicLayout';
import { DocumentSectionsView } from '../../components/DocumentSectionsView';
import { PageHeroBanner } from '../../components/PageHeroBanner';
import { SeoHead } from '../../components/SeoHead';
import { useSettings } from '../../contexts/SettingsContext';
import { BRAND_PARENT_UNIT, DEMO_CATEGORIES } from '../../data/demoSeedData';
import { getActiveCategories } from '../../services/firestoreService';
import { getEffectiveCategoriesDocumentSections } from '../../utils/documentSectionsDefaults';
import type { Category } from '../../types/academy';

export function CategoriesPage() {
  const { settings, loading: settingsLoading } = useSettings();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const pdfSections = getEffectiveCategoriesDocumentSections(settings);

  useEffect(() => {
    getActiveCategories()
      .then((res) => setCategories(res.length > 0 ? res : (DEMO_CATEGORIES as Category[])))
      .catch(() => setCategories(DEMO_CATEGORIES as Category[]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <PublicLayout>
      <SeoHead
        title={`Course Categories | ${settings.siteName}`}
        description={`Explore structured learning tracks by exam domain and career specialization at ${settings.siteName} (${BRAND_PARENT_UNIT}).`}
        canonicalPath="/categories"
      />
      <PageHeroBanner pageKey="categories" fallbackPaddingY={40} innerClassName="space-y-2">
        <div>
          <p className="text-sm sm:text-base font-extrabold text-white tracking-tight font-display">
            {settings.siteName}
          </p>
          <p className="text-xs font-semibold text-amber-300">{BRAND_PARENT_UNIT}</p>
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold font-display">
          Course Categories
        </h1>
        <p className="text-sm text-slate-200 max-w-2xl">
          Explore structured tracks organized by examination domain and career specialization.
        </p>
      </PageHeroBanner>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-40 rounded-2xl bg-slate-100 dark:bg-slate-900 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {categories.map((cat, idx) => (
              <Link
                key={cat.categoryId}
                to={`/courses?category=${encodeURIComponent(cat.categoryId)}`}
                className="group p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-[#1D4ED8] hover:-translate-y-1 hover:shadow-lg transition-all duration-200 flex flex-col justify-between gap-5"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-[#1D4ED8] dark:text-blue-400 group-hover:bg-[#0B1F3A] group-hover:text-amber-300 transition-colors">
                      <BookOpen className="w-5 h-5" />
                    </span>
                    <span className="text-xs font-mono font-semibold text-amber-700 dark:text-amber-400 tabular-nums">
                      {String(cat.sortOrder ?? idx + 1).padStart(2, '0')}
                    </span>
                  </div>
                  <h2 className="text-lg font-bold text-[#0B1F3A] dark:text-white group-hover:text-[#1D4ED8] dark:group-hover:text-blue-400 transition-colors font-display">
                    {cat.name}
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {cat.description || 'Structured courses, study notes, and practice assessments.'}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] dark:text-blue-400">
                  Browse Courses
                  <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                </span>
              </Link>
            ))}
          </div>
        )}

        {settingsLoading ? (
          <div className="mt-14 h-36 rounded-2xl bg-slate-100 dark:bg-slate-900 animate-pulse" />
        ) : (
          pdfSections.some(
            (s) => s.enabled !== false && (s.items || []).some((it) => it.enabled !== false && it.title.trim())
          ) && (
            <div className="mt-16 pt-12 border-t border-slate-200 dark:border-slate-800">
              <DocumentSectionsView sections={pdfSections} />
            </div>
          )
        )}
      </div>
    </PublicLayout>
  );
}
