import React, { useEffect, useMemo, useState } from 'react';
import {
  Download,
  ExternalLink,
  FileText,
  LayoutGrid,
  List,
} from 'lucide-react';
import {
  resolveDocumentSections,
  triggerDocumentDownload,
} from '../utils/documentSectionsDefaults';
import { sanitizeSafeDocHref } from '../utils/safeUrl';
import type { DocumentSectionConfig } from '../types/academy';

interface DocumentSectionsViewProps {
  sections?: DocumentSectionConfig[] | null;
  className?: string;
}

function SingleDocumentSection({ section }: { section: DocumentSectionConfig }) {
  const [viewMode, setViewMode] = useState<'grid' | 'list'>(
    section.defaultView === 'list' ? 'list' : 'grid'
  );
  const [activeCategory, setActiveCategory] = useState<string>('All');

  useEffect(() => {
    setViewMode(section.defaultView === 'list' ? 'list' : 'grid');
  }, [section.defaultView]);

  const visibleItems = useMemo(
    () => (section.items || []).filter((it) => it.enabled !== false && it.title.trim()),
    [section.items]
  );

  const categories = useMemo(() => {
    const uniq = Array.from(
      new Set(visibleItems.map((it) => (it.category || '').trim()).filter(Boolean))
    );
    return uniq.length > 0 ? ['All', ...uniq] : [];
  }, [visibleItems]);

  const filteredItems = useMemo(() => {
    if (!section.showCategoryFilter || activeCategory === 'All') return visibleItems;
    return visibleItems.filter(
      (it) => (it.category || '').trim().toLowerCase() === activeCategory.toLowerCase()
    );
  }, [visibleItems, activeCategory, section.showCategoryFilter]);

  if (visibleItems.length === 0) return null;

  const accent = section.accentColor || '#D4AF37';
  const iconBg = section.iconBgColor || '#FEE2E2';
  const iconColor = section.iconColor || '#B91C1C';
  const categoryColor = section.categoryColor || '#B8860B';
  const openLabel = section.openButtonLabel || 'Open';
  const downloadLabel = section.downloadButtonLabel || 'Download';

  const gridColsClass =
    section.columns === 2
      ? 'grid-cols-1 sm:grid-cols-2'
      : section.columns === 3
      ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
      : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4';

  return (
    <section className="space-y-6">
      {/* Section Header matching reference screenshot */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-2xl sm:text-3xl font-extrabold font-display text-slate-900 dark:text-white tracking-tight">
            {section.heading}
          </h2>
          {section.subtitle && (
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {section.subtitle}
            </p>
          )}
        </div>

        {/* Grid / List View Switcher */}
        <div className="inline-flex items-center p-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 shrink-0 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
              viewMode === 'grid'
                ? 'text-slate-950 shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
            style={viewMode === 'grid' ? { backgroundColor: accent } : undefined}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            Grid
          </button>
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
              viewMode === 'list'
                ? 'text-slate-950 shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
            style={viewMode === 'list' ? { backgroundColor: accent } : undefined}
          >
            <List className="w-3.5 h-3.5" />
            List
          </button>
        </div>
      </div>

      {/* Optional Category Filter Chips */}
      {section.showCategoryFilter && categories.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => {
            const isActive = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                  isActive
                    ? 'text-slate-950 border-transparent shadow-xs'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-400'
                }`}
                style={isActive ? { backgroundColor: accent } : undefined}
              >
                {cat}
              </button>
            );
          })}
        </div>
      )}

      {/* Grid or List View */}
      {viewMode === 'grid' ? (
        <div className={`grid ${gridColsClass} gap-5`}>
          {filteredItems.map((item) => {
            const safeFileUrl = sanitizeSafeDocHref(item.fileUrl);
            const hasUrl = Boolean(safeFileUrl);
            const metaLine =
              item.subtitle || (item.fileType ? item.fileType.toUpperCase() : 'PDF');
            return (
              <article
                key={item.id}
                className="flex flex-col p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs hover:shadow-md transition-shadow"
              >
                <div
                  className="w-11 h-11 rounded-lg flex items-center justify-center shrink-0 mb-4"
                  style={{ backgroundColor: iconBg, color: iconColor }}
                >
                  <FileText className="w-5 h-5" />
                </div>

                {item.category && (
                  <p
                    className="text-[11px] font-bold uppercase tracking-wider mb-1"
                    style={{ color: categoryColor }}
                  >
                    {item.category}
                  </p>
                )}

                <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-snug line-clamp-2">
                  {item.title}
                </h3>

                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
                  {metaLine}
                </p>

                {item.description && (
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-2 line-clamp-2">
                    {item.description}
                  </p>
                )}

                {hasUrl && (section.showOpenButton !== false || section.showDownloadButton !== false) && (
                  <div className="flex flex-wrap items-center gap-4 pt-4 mt-auto">
                    {section.showOpenButton !== false && (
                      <a
                        href={safeFileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold hover:underline"
                        style={{ color: iconColor }}
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        {openLabel}
                      </a>
                    )}
                    {section.showDownloadButton !== false && (
                      <button
                        type="button"
                        onClick={() => triggerDocumentDownload(item)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:underline cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        {downloadLabel}
                      </button>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      ) : (
        <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-xs">
          {filteredItems.map((item) => {
            const safeFileUrl = sanitizeSafeDocHref(item.fileUrl);
            const hasUrl = Boolean(safeFileUrl);
            const metaLine =
              item.subtitle || (item.fileType ? item.fileType.toUpperCase() : 'PDF');
            return (
              <div
                key={item.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-5 py-4 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div
                    className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
                    style={{ backgroundColor: iconBg, color: iconColor }}
                  >
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    {item.category && (
                      <p
                        className="text-[10px] font-bold uppercase tracking-wider"
                        style={{ color: categoryColor }}
                      >
                        {item.category}
                      </p>
                    )}
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                      {item.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {metaLine}
                    </p>
                  </div>
                </div>

                {hasUrl && (section.showOpenButton !== false || section.showDownloadButton !== false) && (
                  <div className="flex items-center gap-3 shrink-0 self-end sm:self-center">
                    {section.showOpenButton !== false && (
                      <a
                        href={safeFileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
                        style={{ color: iconColor }}
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        {openLabel}
                      </a>
                    )}
                    {section.showDownloadButton !== false && (
                      <button
                        type="button"
                        onClick={() => triggerDocumentDownload(item)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-950 hover:opacity-90 cursor-pointer"
                        style={{ backgroundColor: accent }}
                      >
                        <Download className="w-3.5 h-3.5" />
                        {downloadLabel}
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export function DocumentSectionsView({
  sections,
  className = '',
}: DocumentSectionsViewProps) {
  const resolved = useMemo(
    () => resolveDocumentSections(sections, []).filter((s) => s.enabled !== false),
    [sections]
  );

  const nonEmpty = useMemo(
    () =>
      resolved.filter((s) =>
        (s.items || []).some((it) => it.enabled !== false && it.title.trim())
      ),
    [resolved]
  );

  if (nonEmpty.length === 0) return null;

  return (
    <div className={`space-y-12 ${className}`}>
      {nonEmpty.map((sec) => (
        <SingleDocumentSection key={sec.id} section={sec} />
      ))}
    </div>
  );
}
