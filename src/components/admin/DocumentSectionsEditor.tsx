import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  Copy,
  Eye,
  EyeOff,
  FilePlus2,
  FileText,
  FolderPlus,
  GripVertical,
  Lock,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  deleteFileFromStorageByPath,
  deleteServerPdfByUrl,
  updateServerPdfAccessMode,
  uploadPdfWithAccessControl,
} from '../../services/storageService';
import {
  createEmptyDocumentSection,
  formatDocUploadDate,
  formatFileSize,
  inferFileType,
  isItemDownloadable,
  isServerProtectedPdfUrl,
  makeDocId,
} from '../../utils/documentSectionsDefaults';
import { DocumentPreviewModal } from '../DocumentSectionsView';
import type { DocumentCardItem, DocumentSectionConfig } from '../../types/academy';

interface DocumentSectionsEditorProps {
  title: string;
  description: string;
  storageFolder: string;
  sections: DocumentSectionConfig[];
  onChange: (next: DocumentSectionConfig[]) => void;
  defaultNewSectionHeading?: string;
  defaultNewSectionSubtitle?: string;
}

export function DocumentSectionsEditor({
  title,
  description,
  storageFolder,
  sections,
  onChange,
  defaultNewSectionHeading = 'PDF Documents',
  defaultNewSectionSubtitle = 'Click any document to preview or download.',
}: DocumentSectionsEditorProps) {
  const [openIds, setOpenIds] = useState<Record<string, boolean>>({});
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadNote, setUploadNote] = useState<string | null>(null);
  const [previewItem, setPreviewItem] = useState<DocumentCardItem | null>(null);

  // Drag-and-drop state
  const [dragSectionIdx, setDragSectionIdx] = useState<number | null>(null);
  const [dragItemState, setDragItemState] = useState<{ secIdx: number; itemIdx: number } | null>(null);

  const toggleOpen = (id: string) =>
    setOpenIds((prev) => ({ ...prev, [id]: prev[id] === false ? true : !(prev[id] ?? true) }));

  const addSection = () => {
    if (sections.length >= 12) return;
    const created = createEmptyDocumentSection(
      sections.length === 0 ? defaultNewSectionHeading : `${defaultNewSectionHeading} ${sections.length + 1}`,
      defaultNewSectionSubtitle
    );
    setOpenIds((prev) => ({ ...prev, [created.id]: true }));
    onChange([...sections, created]);
  };

  const updateSection = (idx: number, patch: Partial<DocumentSectionConfig>) => {
    onChange(sections.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
  };

  const reorderSections = (fromIdx: number, toIdx: number) => {
    if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0 || fromIdx >= sections.length || toIdx >= sections.length) {
      return;
    }
    const next = [...sections];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    onChange(next);
  };

  const moveSection = (idx: number, dir: -1 | 1) => reorderSections(idx, idx + dir);

  const duplicateSection = (idx: number) => {
    if (sections.length >= 12) return;
    const src = sections[idx];
    const copy: DocumentSectionConfig = {
      ...src,
      id: makeDocId('dsec'),
      heading: `${src.heading} (Copy)`,
      items: (src.items || []).map((it) => ({ ...it, id: makeDocId('doc') })),
    };
    const next = [...sections];
    next.splice(idx + 1, 0, copy);
    setOpenIds((prev) => ({ ...prev, [copy.id]: true }));
    onChange(next);
  };

  const removeSection = async (idx: number) => {
    const target = sections[idx];
    onChange(sections.filter((_, i) => i !== idx));
    if (target?.items?.length) {
      for (const it of target.items) {
        if (it.fileUrl && isServerProtectedPdfUrl(it.fileUrl)) {
          await deleteServerPdfByUrl(it.fileUrl);
        }
        if (it.storagePath) {
          await deleteFileFromStorageByPath(it.storagePath);
        }
      }
    }
  };

  const addItem = (secIdx: number) => {
    const sec = sections[secIdx];
    if (!sec || (sec.items || []).length >= 40) return;
    const nextNum = String((sec.items || []).length + 1).padStart(2, '0');
    const created: DocumentCardItem = {
      id: makeDocId('doc'),
      title: '',
      category: '',
      subtitle: `Document No. ${nextNum} · PDF`,
      description: '',
      fileUrl: '',
      fileName: '',
      fileType: 'PDF',
      accessMode: 'view_download',
      downloadable: true,
      enabled: true,
    };
    updateSection(secIdx, { items: [...(sec.items || []), created] });
  };

  const updateItem = (secIdx: number, itemIdx: number, patch: Partial<DocumentCardItem>) => {
    const sec = sections[secIdx];
    if (!sec) return;
    updateSection(secIdx, {
      items: (sec.items || []).map((it, i) => (i === itemIdx ? { ...it, ...patch } : it)),
    });
  };

  const reorderItems = (secIdx: number, fromIdx: number, toIdx: number) => {
    const sec = sections[secIdx];
    if (!sec) return;
    const arr = [...(sec.items || [])];
    if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0 || fromIdx >= arr.length || toIdx >= arr.length) return;
    const [moved] = arr.splice(fromIdx, 1);
    arr.splice(toIdx, 0, moved);
    updateSection(secIdx, { items: arr });
  };

  const moveItem = (secIdx: number, itemIdx: number, dir: -1 | 1) =>
    reorderItems(secIdx, itemIdx, itemIdx + dir);

  const removeItem = async (secIdx: number, itemIdx: number) => {
    const sec = sections[secIdx];
    if (!sec) return;
    const existing = sec.items?.[itemIdx];
    updateSection(secIdx, {
      items: (sec.items || []).filter((_, i) => i !== itemIdx),
    });
    if (existing?.fileUrl && isServerProtectedPdfUrl(existing.fileUrl)) {
      await deleteServerPdfByUrl(existing.fileUrl);
    }
    if (existing?.storagePath) {
      await deleteFileFromStorageByPath(existing.storagePath);
    }
  };

  const handleUploadFile = async (secIdx: number, itemIdx: number, file: File) => {
    const key = `${secIdx}_${itemIdx}`;
    setUploadingKey(key);
    setUploadError(null);
    setUploadNote(null);
    try {
      const existing = sections[secIdx]?.items?.[itemIdx];
      const mode: 'view_only' | 'view_download' = isItemDownloadable(existing)
        ? 'view_download'
        : 'view_only';

      const result = await uploadPdfWithAccessControl(storageFolder, file, mode);

      // Clean up replaced previous file
      if (existing?.fileUrl && existing.fileUrl !== result.url && isServerProtectedPdfUrl(existing.fileUrl)) {
        await deleteServerPdfByUrl(existing.fileUrl);
      }
      if (existing?.storagePath && existing.storagePath !== result.storagePath) {
        await deleteFileFromStorageByPath(existing.storagePath);
      }

      const cleanTitle = existing?.title?.trim()
        ? existing.title
        : file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ');
      const fileType = inferFileType(file.name);
      updateItem(secIdx, itemIdx, {
        title: cleanTitle,
        fileUrl: result.url,
        fileName: result.fileName || file.name,
        fileType,
        fileSizeBytes: result.fileSizeBytes,
        uploadedAt: result.uploadedAt,
        storagePath: result.storagePath,
        accessMode: result.accessMode,
        downloadable: result.accessMode === 'view_download',
        subtitle:
          existing?.subtitle?.trim() ||
          `Document No. ${String(itemIdx + 1).padStart(2, '0')} · ${fileType}`,
      });
      setUploadNote(
        result.storageMode === 'server'
          ? `Uploaded "${file.name}" (${formatFileSize(result.fileSizeBytes)}) with backend access enforcement. Click Save PDF Sections to publish.`
          : result.storageMode === 'inline'
          ? `Uploaded "${file.name}" (inline fallback). Click Save PDF Sections to publish.`
          : `Uploaded "${file.name}" to Storage. Click Save PDF Sections to publish.`
      );
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to upload document.');
    } finally {
      setUploadingKey(null);
    }
  };

  const handleMultiPdfUpload = async (secIdx: number, files: FileList) => {
    const sec = sections[secIdx];
    if (!sec) return;
    const available = Math.max(0, 40 - (sec.items || []).length);
    const chosen = Array.from(files).slice(0, available);
    if (chosen.length === 0) {
      setUploadError('Maximum 40 documents reached for this section.');
      return;
    }

    setUploadingKey(`${secIdx}_multi`);
    setUploadError(null);
    setUploadNote(null);
    const appended: DocumentCardItem[] = [];
    const errors: string[] = [];

    for (let i = 0; i < chosen.length; i += 1) {
      const f = chosen[i];
      try {
        const res = await uploadPdfWithAccessControl(storageFolder, f, 'view_download');
        const nextNum = String((sec.items || []).length + appended.length + 1).padStart(2, '0');
        const fileType = inferFileType(f.name);
        appended.push({
          id: makeDocId('doc'),
          title: f.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' '),
          category: '',
          subtitle: `Document No. ${nextNum} · ${fileType}`,
          description: '',
          fileUrl: res.url,
          fileName: res.fileName || f.name,
          fileType,
          fileSizeBytes: res.fileSizeBytes,
          uploadedAt: res.uploadedAt,
          storagePath: res.storagePath,
          accessMode: res.accessMode,
          downloadable: true,
          enabled: true,
        });
      } catch (err) {
        errors.push(`${f.name}: ${err instanceof Error ? err.message : 'Failed'}`);
      }
    }

    if (appended.length > 0) {
      updateSection(secIdx, { items: [...(sec.items || []), ...appended] });
      setUploadNote(`Uploaded ${appended.length} PDF${appended.length === 1 ? '' : 's'}. Click Save PDF Sections to publish.`);
    }
    if (errors.length > 0) {
      setUploadError(errors.join(' | '));
    }
    setUploadingKey(null);
  };

  const handleAccessModeChange = async (
    secIdx: number,
    itemIdx: number,
    item: DocumentCardItem,
    mode: 'view_only' | 'view_download'
  ) => {
    updateItem(secIdx, itemIdx, {
      accessMode: mode,
      downloadable: mode === 'view_download',
    });
    if (item.fileUrl && isServerProtectedPdfUrl(item.fileUrl)) {
      const ok = await updateServerPdfAccessMode(item.fileUrl, mode);
      if (ok) {
        setUploadNote(
          mode === 'view_only'
            ? `Updated "${item.title || item.fileName}" to View Only (backend downloads blocked).`
            : `Updated "${item.title || item.fileName}" to View & Download.`
        );
      } else {
        setUploadError('Access mode updated locally, but server permission sync failed. Check admin login.');
      }
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h4 className="text-sm font-bold font-display text-slate-900 dark:text-white flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#D4AF37]" />
            {title} ({sections.length})
          </h4>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {description} Drag handles to reorder sections or PDFs.
          </p>
        </div>
        <button
          type="button"
          disabled={sections.length >= 12}
          onClick={addSection}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold hover:bg-[#1E40AF] disabled:opacity-40 cursor-pointer"
        >
          <FolderPlus className="w-3.5 h-3.5" />
          Add PDF Section
        </button>
      </div>

      {uploadError && (
        <div className="p-2.5 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 text-xs text-red-700 dark:text-red-300 font-medium">
          {uploadError}
        </div>
      )}
      {uploadNote && (
        <div className="p-2.5 rounded-lg border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/30 text-xs text-emerald-700 dark:text-emerald-300 font-medium">
          {uploadNote}
        </div>
      )}

      {sections.length === 0 ? (
        <div className="p-6 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-2 bg-slate-50/50 dark:bg-slate-950/40">
          <FileText className="w-7 h-7 text-slate-400 mx-auto" />
          <p className="text-xs text-slate-500">
            No custom PDF sections created yet.
          </p>
          <button
            type="button"
            onClick={addSection}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer"
          >
            <FolderPlus className="w-3.5 h-3.5" /> Create First Section
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {sections.map((sec, sIdx) => {
            const isOpen = openIds[sec.id] !== false;
            return (
              <div
                key={sec.id}
                draggable
                onDragStart={() => setDragSectionIdx(sIdx)}
                onDragOver={(e) => {
                  if (dragSectionIdx !== null && dragSectionIdx !== sIdx) e.preventDefault();
                }}
                onDrop={() => {
                  if (dragSectionIdx !== null && dragSectionIdx !== sIdx) {
                    reorderSections(dragSectionIdx, sIdx);
                  }
                  setDragSectionIdx(null);
                }}
                onDragEnd={() => setDragSectionIdx(null)}
                className={`rounded-xl border overflow-hidden transition-opacity ${
                  dragSectionIdx === sIdx ? 'opacity-50 ring-2 ring-[#1D4ED8]' : ''
                } ${
                  sec.enabled === false
                    ? 'border-dashed border-slate-300 dark:border-slate-700 bg-slate-100/60 dark:bg-slate-900/40 opacity-80'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                }`}
              >
                {/* Section Header Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800">
                  <div className="flex items-center gap-2 text-left min-w-0 flex-1">
                    <span
                      title="Drag to reorder section"
                      className="text-slate-400 hover:text-slate-600 cursor-grab active:cursor-grabbing shrink-0"
                    >
                      <GripVertical className="w-4 h-4" />
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleOpen(sec.id)}
                      className="flex items-center gap-2 text-left min-w-0 flex-1 cursor-pointer"
                    >
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                      )}
                      <span className="font-bold text-sm text-slate-900 dark:text-white truncate">
                        {sec.heading || 'Untitled Section'}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-500 shrink-0">
                        ({(sec.items || []).length} PDFs)
                      </span>
                      {sec.enabled === false && (
                        <span className="px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-800 text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                          Hidden
                        </span>
                      )}
                    </button>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => updateSection(sIdx, { enabled: sec.enabled === false })}
                      title={sec.enabled === false ? 'Show section publicly' : 'Hide section publicly'}
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-800 cursor-pointer"
                    >
                      {sec.enabled === false ? (
                        <EyeOff className="w-3.5 h-3.5" />
                      ) : (
                        <Eye className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => duplicateSection(sIdx)}
                      title="Duplicate section"
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={sIdx === 0}
                      onClick={() => moveSection(sIdx, -1)}
                      title="Move section up"
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-35 cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={sIdx === sections.length - 1}
                      onClick={() => moveSection(sIdx, 1)}
                      title="Move section down"
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-35 cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeSection(sIdx)}
                      title="Delete section"
                      className="p-1.5 rounded-lg border border-red-200 dark:border-red-900/60 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {isOpen && (
                  <div className="p-4 space-y-4">
                    {/* Section Customization */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                          Section Title
                        </label>
                        <input
                          value={sec.heading}
                          onChange={(e) => updateSection(sIdx, { heading: e.target.value })}
                          placeholder="e.g. Study Materials, Agreements, Brochures"
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-semibold"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                          Section Description
                        </label>
                        <input
                          value={sec.subtitle || ''}
                          onChange={(e) => updateSection(sIdx, { subtitle: e.target.value })}
                          placeholder="Short description under heading"
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs">
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                          Default View
                        </label>
                        <select
                          value={sec.defaultView || 'grid'}
                          onChange={(e) =>
                            updateSection(sIdx, {
                              defaultView: e.target.value === 'list' ? 'list' : 'grid',
                            })
                          }
                          className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        >
                          <option value="grid">Grid</option>
                          <option value="list">List</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                          Grid Columns
                        </label>
                        <select
                          value={sec.columns || 4}
                          onChange={(e) =>
                            updateSection(sIdx, {
                              columns: Number(e.target.value) as 2 | 3 | 4,
                            })
                          }
                          className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        >
                          <option value={2}>2 Columns</option>
                          <option value={3}>3 Columns</option>
                          <option value={4}>4 Columns</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                          Toggle Accent
                        </label>
                        <input
                          type="color"
                          value={sec.accentColor || '#D4AF37'}
                          onChange={(e) => updateSection(sIdx, { accentColor: e.target.value })}
                          className="w-full h-8 rounded border border-slate-300 dark:border-slate-700 cursor-pointer"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                          PDF Icon BG
                        </label>
                        <input
                          type="color"
                          value={sec.iconBgColor || '#FEE2E2'}
                          onChange={(e) => updateSection(sIdx, { iconBgColor: e.target.value })}
                          className="w-full h-8 rounded border border-slate-300 dark:border-slate-700 cursor-pointer"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                          PDF Icon / View
                        </label>
                        <input
                          type="color"
                          value={sec.iconColor || '#B91C1C'}
                          onChange={(e) => updateSection(sIdx, { iconColor: e.target.value })}
                          className="w-full h-8 rounded border border-slate-300 dark:border-slate-700 cursor-pointer"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                          Category Text
                        </label>
                        <input
                          type="color"
                          value={sec.categoryColor || '#B8860B'}
                          onChange={(e) => updateSection(sIdx, { categoryColor: e.target.value })}
                          className="w-full h-8 rounded border border-slate-300 dark:border-slate-700 cursor-pointer"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-[11px] font-semibold">
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(sec.showCategoryFilter)}
                          onChange={(e) =>
                            updateSection(sIdx, { showCategoryFilter: e.target.checked })
                          }
                        />
                        Show Category Filter Chips
                      </label>
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={sec.showOpenButton !== false}
                          onChange={(e) =>
                            updateSection(sIdx, { showOpenButton: e.target.checked })
                          }
                        />
                        Show View Button
                      </label>
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={sec.showDownloadButton !== false}
                          onChange={(e) =>
                            updateSection(sIdx, { showDownloadButton: e.target.checked })
                          }
                        />
                        Allow Download Buttons
                      </label>
                      <input
                        value={sec.openButtonLabel || 'View'}
                        onChange={(e) => updateSection(sIdx, { openButtonLabel: e.target.value })}
                        placeholder="View label"
                        className="w-24 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-normal"
                      />
                      <input
                        value={sec.downloadButtonLabel || 'Download'}
                        onChange={(e) =>
                          updateSection(sIdx, { downloadButtonLabel: e.target.value })
                        }
                        placeholder="Download label"
                        className="w-28 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-normal"
                      />
                    </div>

                    {/* Documents List */}
                    <div className="space-y-2.5 pt-3 border-t border-slate-200 dark:border-slate-800">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                          PDF Documents ({(sec.items || []).length}/40)
                        </span>
                        <div className="flex flex-wrap items-center gap-2">
                          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#1D4ED8] text-[#1D4ED8] dark:text-blue-400 text-[11px] font-semibold hover:bg-blue-50 dark:hover:bg-blue-950/30 cursor-pointer">
                            <Upload className="w-3.5 h-3.5" />
                            {uploadingKey === `${sIdx}_multi` ? 'Uploading PDFs...' : 'Upload Multiple PDFs'}
                            <input
                              type="file"
                              accept=".pdf,application/pdf"
                              multiple
                              className="hidden"
                              disabled={(sec.items || []).length >= 40 || uploadingKey !== null}
                              onChange={(e) => {
                                const files = e.target.files;
                                if (files && files.length > 0) {
                                  handleMultiPdfUpload(sIdx, files);
                                }
                                e.target.value = '';
                              }}
                            />
                          </label>
                          <button
                            type="button"
                            disabled={(sec.items || []).length >= 40}
                            onClick={() => addItem(sIdx)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B1F3A] text-white text-[11px] font-semibold hover:bg-[#1D4ED8] disabled:opacity-40 cursor-pointer"
                          >
                            <FilePlus2 className="w-3.5 h-3.5" /> Add PDF Entry
                          </button>
                        </div>
                      </div>

                      {(sec.items || []).length === 0 ? (
                        <p className="text-[11px] text-slate-500 py-4 text-center rounded-lg border border-dashed border-slate-300 dark:border-slate-700">
                          No PDFs in this section yet. Click &ldquo;Upload Multiple PDFs&rdquo; or &ldquo;Add PDF Entry&rdquo;.
                        </p>
                      ) : (
                        <div className="space-y-2.5">
                          {(sec.items || []).map((item, iIdx) => {
                            const busy = uploadingKey === `${sIdx}_${iIdx}`;
                            const allowDownload = isItemDownloadable(item);
                            const hasFile = Boolean(item.fileUrl && item.fileUrl.trim());
                            const isProtectedBackend = isServerProtectedPdfUrl(item.fileUrl);
                            const sizeText = formatFileSize(item.fileSizeBytes);
                            const dateText = formatDocUploadDate(item.uploadedAt);

                            return (
                              <div
                                key={item.id}
                                draggable
                                onDragStart={(e) => {
                                  e.stopPropagation();
                                  setDragItemState({ secIdx: sIdx, itemIdx: iIdx });
                                }}
                                onDragOver={(e) => {
                                  if (dragItemState && dragItemState.secIdx === sIdx && dragItemState.itemIdx !== iIdx) {
                                    e.preventDefault();
                                    e.stopPropagation();
                                  }
                                }}
                                onDrop={(e) => {
                                  if (dragItemState && dragItemState.secIdx === sIdx && dragItemState.itemIdx !== iIdx) {
                                    e.stopPropagation();
                                    reorderItems(sIdx, dragItemState.itemIdx, iIdx);
                                  }
                                  setDragItemState(null);
                                }}
                                onDragEnd={() => setDragItemState(null)}
                                className={`p-3 rounded-lg border space-y-2 text-xs ${
                                  dragItemState?.secIdx === sIdx && dragItemState?.itemIdx === iIdx
                                    ? 'opacity-50 ring-2 ring-[#1D4ED8]'
                                    : ''
                                } ${
                                  item.enabled === false
                                    ? 'border-dashed border-slate-300 dark:border-slate-700 opacity-70 bg-slate-100/50 dark:bg-slate-950/30'
                                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50'
                                }`}
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex items-center gap-2 min-w-0">
                                    <GripVertical className="w-3.5 h-3.5 text-slate-400 cursor-grab shrink-0" />
                                    <span className="font-bold text-slate-700 dark:text-slate-200 truncate">
                                      #{iIdx + 1} · {item.title || 'New PDF Document'}
                                    </span>
                                    {!allowDownload && (
                                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
                                        <Lock className="w-2.5 h-2.5" /> View Only
                                      </span>
                                    )}
                                    {isProtectedBackend && (
                                      <span className="px-1.5 py-0.5 rounded-full text-[9px] font-semibold bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300">
                                        Backend Secured
                                      </span>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-1 shrink-0">
                                    {hasFile && (
                                      <button
                                        type="button"
                                        onClick={() => setPreviewItem(item)}
                                        className="px-2 py-1 rounded border border-[#1D4ED8]/40 text-[#1D4ED8] dark:text-blue-400 text-[10px] font-semibold hover:bg-blue-50 dark:hover:bg-blue-950/30 inline-flex items-center gap-1 cursor-pointer"
                                        title="Preview PDF before publishing"
                                      >
                                        <Eye className="w-3 h-3" /> Preview
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateItem(sIdx, iIdx, { enabled: item.enabled === false })
                                      }
                                      className="p-1 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                                      title={item.enabled === false ? 'Show PDF' : 'Hide PDF'}
                                    >
                                      {item.enabled === false ? (
                                        <EyeOff className="w-3 h-3" />
                                      ) : (
                                        <Eye className="w-3 h-3" />
                                      )}
                                    </button>
                                    <button
                                      type="button"
                                      disabled={iIdx === 0}
                                      onClick={() => moveItem(sIdx, iIdx, -1)}
                                      className="p-1 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-35 cursor-pointer"
                                    >
                                      <ArrowUp className="w-3 h-3" />
                                    </button>
                                    <button
                                      type="button"
                                      disabled={iIdx === (sec.items || []).length - 1}
                                      onClick={() => moveItem(sIdx, iIdx, 1)}
                                      className="p-1 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-35 cursor-pointer"
                                    >
                                      <ArrowDown className="w-3 h-3" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => removeItem(sIdx, iIdx)}
                                      className="p-1 rounded border border-red-200 dark:border-red-900/60 text-red-600 cursor-pointer"
                                      title="Delete PDF"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  </div>
                                </div>

                                {(item.fileName || sizeText || dateText) && (
                                  <p className="text-[10px] text-slate-500 dark:text-slate-400">
                                    {[
                                      item.fileName ? `File: ${item.fileName}` : '',
                                      sizeText ? `Size: ${sizeText}` : '',
                                      dateText ? `Uploaded: ${dateText}` : '',
                                    ]
                                      .filter(Boolean)
                                      .join(' · ')}
                                  </p>
                                )}

                                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                                  <input
                                    value={item.title}
                                    onChange={(e) =>
                                      updateItem(sIdx, iIdx, { title: e.target.value })
                                    }
                                    placeholder="PDF title"
                                    className="sm:col-span-2 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-semibold"
                                  />
                                  <input
                                    value={item.category || ''}
                                    onChange={(e) =>
                                      updateItem(sIdx, iIdx, { category: e.target.value })
                                    }
                                    placeholder="Category chip (optional)"
                                    className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                                  />
                                  <input
                                    value={item.subtitle || ''}
                                    onChange={(e) =>
                                      updateItem(sIdx, iIdx, { subtitle: e.target.value })
                                    }
                                    placeholder="Subtitle (e.g. PDF · 2026)"
                                    className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                                  />
                                </div>

                                <div className="flex flex-wrap items-center gap-2">
                                  <input
                                    value={item.fileUrl}
                                    onChange={(e) =>
                                      updateItem(sIdx, iIdx, {
                                        fileUrl: e.target.value,
                                        fileType: inferFileType(e.target.value),
                                      })
                                    }
                                    placeholder="Upload PDF or paste HTTPS PDF URL"
                                    className="flex-1 min-w-[200px] px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                                  />
                                  <input
                                    value={item.fileType || 'PDF'}
                                    onChange={(e) =>
                                      updateItem(sIdx, iIdx, {
                                        fileType: e.target.value.toUpperCase().slice(0, 8),
                                      })
                                    }
                                    placeholder="PDF"
                                    className="w-16 px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-center font-semibold uppercase"
                                  />
                                  <label className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 cursor-pointer inline-flex items-center gap-1.5 font-semibold shrink-0">
                                    {hasFile ? (
                                      <RefreshCw className="w-3.5 h-3.5" />
                                    ) : (
                                      <Upload className="w-3.5 h-3.5" />
                                    )}
                                    {busy ? 'Uploading...' : hasFile ? 'Replace PDF' : 'Upload PDF'}
                                    <input
                                      type="file"
                                      accept=".pdf,application/pdf"
                                      className="hidden"
                                      onChange={(e) => {
                                        const f = e.target.files?.[0];
                                        e.target.value = '';
                                        if (f) handleUploadFile(sIdx, iIdx, f);
                                      }}
                                    />
                                  </label>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-center">
                                  <input
                                    value={item.description || ''}
                                    onChange={(e) =>
                                      updateItem(sIdx, iIdx, { description: e.target.value })
                                    }
                                    placeholder="Short description (optional)"
                                    className="sm:col-span-2 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                                  />
                                  <select
                                    value={allowDownload ? 'view_download' : 'view_only'}
                                    onChange={(e) =>
                                      handleAccessModeChange(
                                        sIdx,
                                        iIdx,
                                        item,
                                        e.target.value === 'view_only'
                                          ? 'view_only'
                                          : 'view_download'
                                      )
                                    }
                                    aria-label="PDF access mode"
                                    className={`px-2.5 py-1.5 rounded-lg border font-semibold ${
                                      !allowDownload
                                        ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200'
                                        : 'border-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200'
                                    }`}
                                  >
                                    <option value="view_download">View &amp; Download</option>
                                    <option value="view_only">View Only (No Download)</option>
                                  </select>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <DocumentPreviewModal item={previewItem} onClose={() => setPreviewItem(null)} />
    </div>
  );
}
