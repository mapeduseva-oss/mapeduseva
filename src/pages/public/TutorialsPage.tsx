import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, Search } from 'lucide-react';
import { PublicLayout } from '../../components/PublicLayout';
import { SeoHead } from '../../components/SeoHead';
import { TutorialCard } from '../../components/TutorialCard';
import { DocumentSectionsView } from '../../components/DocumentSectionsView';
import { useSettings } from '../../contexts/SettingsContext';
import { BRAND_PARENT_UNIT, DEMO_TUTORIALS } from '../../data/demoSeedData';
import { subscribePublishedTutorials } from '../../services/firestoreService';
import type { TutorialItem } from '../../types/academy';

export function TutorialsPage() {
  const { settings } = useSettings();
  const [tutorials, setTutorials] = useState<TutorialItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [search, setSearch] = useState('');

  useEffect(() => {
    setLoading(true);
    const unsubscribe = subscribePublishedTutorials(
      (live) => {
        setTutorials(live.length > 0 ? live : (DEMO_TUTORIALS as TutorialItem[]));
        setLoading(false);
      },
      () => {
        setTutorials(DEMO_TUTORIALS as TutorialItem[]);
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, []);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(tutorials.map((t) => t.category).filter(Boolean)));
    return ['All', ...unique];
  }, [tutorials]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tutorials.filter((t) => {
      if (selectedCategory !== 'All' && t.category !== selectedCategory) return false;
      if (q) {
        return (
          t.title.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q) ||
          t.mentorName.toLowerCase().includes(q) ||
          t.tags.some((tag) => tag.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [tutorials, selectedCategory, search]);

  return (
    <PublicLayout>
      <SeoHead
        title={`Tutor Materials & Video Tutorials | ${settings.siteName}`}
        description={`Browse mentor-led video tutorials, exam sprint workshops, downloadable handouts, and practical walkthroughs at ${settings.siteName} (${BRAND_PARENT_UNIT}).`}
        canonicalPath="/tutorials"
      />

      <section className="bg-[#0B1F3A] text-white border-b border-amber-500/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-2">
          <div>
            <p className="text-sm sm:text-base font-extrabold text-white tracking-tight font-display">
              {settings.siteName}
            </p>
            <p className="text-xs font-semibold text-amber-300">{BRAND_PARENT_UNIT}</p>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold font-display">
            Tutor Material &amp; Video Tutorials
          </h1>
          <p className="text-sm text-slate-300 max-w-2xl">
            Focused topic workshops, problem-solving sprints, and downloadable reference sheets recorded by domain faculty.
          </p>
        </div>
      </section>

      <div data-design-section="tutorials" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div className="flex flex-col md:flex-row gap-4 justify-between items-stretch md:items-center bg-slate-50/85 dark:bg-slate-900/75 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
          <div className="flex flex-wrap gap-1.5">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                  selectedCategory === cat
                    ? 'bg-[#0B1F3A] text-white'
                    : 'bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:border-[#1D4ED8]/50'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tutorials or tags..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
            />
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-96 rounded-2xl bg-slate-100 dark:bg-slate-900 animate-pulse border border-slate-200 dark:border-slate-800"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 space-y-2">
            <BookOpen className="w-8 h-8 text-slate-400 mx-auto" />
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              No tutorials match your selected category or search query.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {filtered.map((tut) => (
              <TutorialCard key={tut.tutorialId} tutorial={tut} />
            ))}
          </div>
        )}

        {/* Admin-Managed Downloadable PDF / Document Sections */}
        {(settings.tutorialDocumentSections || []).length > 0 && (
          <div className="pt-8 border-t border-slate-200 dark:border-slate-800">
            <DocumentSectionsView sections={settings.tutorialDocumentSections} />
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
