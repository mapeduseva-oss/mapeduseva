import React, { useEffect, useMemo, useState } from 'react';
import {
  Download,
  Eye,
  FileText,
  LayoutGrid,
  List,
  Lock,
  X,
} from 'lucide-react';
import {
  dataUrlToBlob,
  formatDocUploadDate,
  formatFileSize,
  isItemDownloadable,
  resolveDocumentSections,
  triggerDocumentDownload,
} from '../utils/documentSectionsDefaults';
import { sanitizeSafeDocHref } from '../utils/safeUrl';
import type { DocumentCardItem, DocumentSectionConfig } from '../types/academy';

interface DocumentSectionsViewProps {
  sections?: DocumentSectionConfig[] | null;
  className?: string;
}

export function DocumentPreviewModal({
  item,
  onClose,
}: {
  item: DocumentCardItem | null;
  onClose: () => void;
}) {
  const [viewerUrl, setViewerUrl] = useState<string>('');
  const [downloading, setDownloading] = useState(false);
  const [frameLoading, setFrameLoading] = useState(true);
  const [actionError, setActionError] = useState<string | null>(null);

  const safeHref = item ? sanitizeSafeDocHref(item.fileUrl) : '';
  const isImage =
    item?.fileType === 'IMG' ||
    (safeHref && /^data:image\//i.test(safeHref)) ||
    (safeHref && /\.(png|jpe?g|webp|gif)(\?|$)/i.test(safeHref));
  const isPdf =
    item?.fileType === 'PDF' ||
    (safeHref && /^data:application\/pdf/i.test(safeHref)) ||
    (safeHref && /\.pdf(\?|$)/i.test(safeHref));
  const canDownload = isItemDownloadable(item);

  useEffect(() => {
    setActionError(null);
    setFrameLoading(true);
    if (!item || !safeHref) {
      setViewerUrl('');
      setFrameLoading(false);
      return;
    }

    let revokeUrl = '';
    if (safeHref.toLowerCase().startsWith('data:')) {
      const blob = dataUrlToBlob(safeHref);
      if (blob) {
        revokeUrl = URL.createObjectURL(blob);
        setViewerUrl(canDownload ? revokeUrl : `${revokeUrl}#toolbar=0&navpanes=0`);
      } else {
        setViewerUrl(safeHref);
      }
    } else if (isPdf && !canDownload && !safeHref.includes('#')) {
      setViewerUrl(`${safeHref}#toolbar=0&navpanes=0`);
    } else {
      setViewerUrl(safeHref);
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
      if (revokeUrl) {
        window.setTimeout(() => URL.revokeObjectURL(revokeUrl), 500);
      }
    };
  }, [item, safeHref, canDownload, isPdf, onClose]);

  if (!item || !safeHref) return null;

  const handleDownload = async () => {
    setActionError(null);
    setDownloading(true);
    try {
      const ok = await triggerDocumentDownload(item);
      if (!ok) {
        setActionError('Download is unavailable or disabled for this document.');
      }
    } catch {
      setActionError('Unable to download this document right now.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={item.title}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/75 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        onContextMenu={!canDownload ? (e) => e.preventDefault() : undefined}
        className="w-full max-w-5xl h-[88vh] flex flex-col rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
      >
        <div className="shrink-0 flex items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                {item.title}
              </h3>
              {!canDownload && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
                  <Lock className="w-2.5 h-2.5" />
                  View Only
                </span>
              )}
            </div>
            {(item.category || item.subtitle || item.fileSizeBytes || item.uploadedAt) && (
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {[
                  item.category,
                  item.subtitle,
                  formatFileSize(item.fileSizeBytes),
                  formatDocUploadDate(item.uploadedAt),
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {canDownload && (
              <button
                type="button"
                disabled={downloading}
                onClick={handleDownload}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#1D4ED8] disabled:opacity-50 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                {downloading ? 'Downloading...' : 'Download'}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close document preview"
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {actionError && (
          <div className="shrink-0 px-5 py-2 bg-red-50 dark:bg-red-950/50 border-b border-red-200 dark:border-red-900 text-xs font-medium text-red-700 dark:text-red-300">
            {actionError}
          </div>
        )}

        <div className="flex-1 bg-slate-100 dark:bg-slate-950 relative overflow-hidden">
          {frameLoading && (
            <div className="absolute inset-0 flex items-center justify-center bg-slate-100/85 dark:bg-slate-950/85 z-10 text-xs font-medium text-slate-500">
              Loading document preview...
            </div>
          )}
          {isImage ? (
            <div className="w-full h-full flex items-center justify-center p-4 overflow-auto">
              <img
                src={viewerUrl}
                alt={item.title}
                referrerPolicy="no-referrer"
                draggable={canDownload}
                onLoad={() => setFrameLoading(false)}
                onError={() => {
                  setFrameLoading(false);
                  setActionError('Unable to load preview image.');
                }}
                className="max-w-full max-h-full object-contain rounded-lg shadow-sm"
              />
            </div>
          ) : (
            <iframe
              src={viewerUrl}
              title={item.title}
              onLoad={() => setFrameLoading(false)}
              onError={() => {
                setFrameLoading(false);
                setActionError('Unable to render PDF preview in this browser.');
              }}
              className="w-full h-full border-0 bg-white"
            />
          )}
        </div>
      </div>
    </div>
  );
}

function SingleDocumentSection({
  section,
  onPreview,
}: {
  section: DocumentSectionConfig;
  onPreview: (item: DocumentCardItem) => void;
}) {
  const [viewMode, setViewMode] = useState<'grid' | 'list'>(
    section.defaultView === 'list' ? 'list' : 'grid'
  );
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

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
  const openLabel = section.openButtonLabel || 'View';
  const downloadLabel = section.downloadButtonLabel || 'Download';

  const gridColsClass =
    section.columns === 2
      ? 'grid-cols-1 sm:grid-cols-2'
      : section.columns === 3
      ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
      : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4';

  const handleDownload = async (item: DocumentCardItem) => {
    setDownloadingId(item.id);
    try {
      await triggerDocumentDownload(item);
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <section className="space-y-6">
      {/* Section Header */}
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
            const allowDownload = isItemDownloadable(item);
            const canDownload = section.showDownloadButton !== false && allowDownload;
            const canView = section.showOpenButton !== false || !allowDownload;
            const metaParts = [
              item.subtitle || (item.fileType ? item.fileType.toUpperCase() : 'PDF'),
              formatFileSize(item.fileSizeBytes),
              formatDocUploadDate(item.uploadedAt),
            ].filter(Boolean);
            return (
              <article
                key={item.id}
                className="flex flex-col p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between gap-2 mb-4">
                  <div
                    className="w-11 h-11 rounded-lg flex items-center justify-center shrink-0"
                    style={{ backgroundColor: iconBg, color: iconColor }}
                  >
                    <FileText className="w-5 h-5" />
                  </div>
                  {!allowDownload && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
                      <Lock className="w-2.5 h-2.5" />
                      View Only
                    </span>
                  )}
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
                  {metaParts.join(' · ')}
                </p>

                {item.description && (
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-2 line-clamp-2">
                    {item.description}
                  </p>
                )}

                {hasUrl && (canView || canDownload) && (
                  <div className="flex flex-wrap items-center gap-4 pt-4 mt-auto">
                    {canView && (
                      <button
                        type="button"
                        onClick={() => onPreview(item)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold hover:underline cursor-pointer"
                        style={{ color: iconColor }}
                      >
                        <Eye className="w-3.5 h-3.5" />
                        {!allowDownload ? 'View Only' : openLabel}
                      </button>
                    )}
                    {canDownload && (
                      <button
                        type="button"
                        disabled={downloadingId === item.id}
                        onClick={() => handleDownload(item)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:underline disabled:opacity-50 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        {downloadingId === item.id ? 'Downloading...' : downloadLabel}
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
            const allowDownload = isItemDownloadable(item);
            const canDownload = section.showDownloadButton !== false && allowDownload;
            const canView = section.showOpenButton !== false || !allowDownload;
            const metaParts = [
              item.subtitle || (item.fileType ? item.fileType.toUpperCase() : 'PDF'),
              formatFileSize(item.fileSizeBytes),
              formatDocUploadDate(item.uploadedAt),
            ].filter(Boolean);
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
                    <div className="flex flex-wrap items-center gap-2">
                      {item.category && (
                        <p
                          className="text-[10px] font-bold uppercase tracking-wider"
                          style={{ color: categoryColor }}
                        >
                          {item.category}
                        </p>
                      )}
                      {!allowDownload && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
                          <Lock className="w-2.5 h-2.5" />
                          View Only
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                      {item.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {metaParts.join(' · ')}
                    </p>
                  </div>
                </div>

                {hasUrl && (canView || canDownload) && (
                  <div className="flex items-center gap-3 shrink-0 self-end sm:self-center">
                    {canView && (
                      <button
                        type="button"
                        onClick={() => onPreview(item)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        style={{ color: iconColor }}
                      >
                        <Eye className="w-3.5 h-3.5" />
                        {!allowDownload ? 'View Only' : openLabel}
                      </button>
                    )}
                    {canDownload && (
                      <button
                        type="button"
                        disabled={downloadingId === item.id}
                        onClick={() => handleDownload(item)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-950 hover:opacity-90 disabled:opacity-50 cursor-pointer"
                        style={{ backgroundColor: accent }}
                      >
                        <Download className="w-3.5 h-3.5" />
                        {downloadingId === item.id ? 'Downloading...' : downloadLabel}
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
  const [previewItem, setPreviewItem] = useState<DocumentCardItem | null>(null);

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
    <>
      <div className={`space-y-12 ${className}`}>
        {nonEmpty.map((sec) => (
          <SingleDocumentSection
            key={sec.id}
            section={sec}
            onPreview={(it) => setPreviewItem(it)}
          />
        ))}
      </div>

      <DocumentPreviewModal item={previewItem} onClose={() => setPreviewItem(null)} />
    </>
  );
}
