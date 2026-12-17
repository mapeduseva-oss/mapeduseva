import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  GripVertical,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Trash2,
} from 'lucide-react';
import type { PublicStatItem } from '../../types/academy';
import { createStatItemId, formatStatDisplayValue } from '../../utils/publicStats';

interface PublicStatsManagerProps {
  items: PublicStatItem[];
  onChange: (items: PublicStatItem[]) => void;
  onSave?: (items: PublicStatItem[]) => Promise<void> | void;
  onResetLive?: () => Promise<void> | void;
  saving?: boolean;
  resetting?: boolean;
  statusMessage?: string | null;
  errorMessage?: string | null;
  title?: string;
  subtitle?: string;
  saveButtonLabel?: string;
  variant?: 'card' | 'embedded';
}

export function PublicStatsManager({
  items,
  onChange,
  onSave,
  onResetLive,
  saving = false,
  resetting = false,
  statusMessage,
  errorMessage,
  title = 'Public Homepage Impact Counters',
  subtitle = 'Add, rename, edit, delete, or reorder dashboard statistics. Values accept numbers, letters, and symbols (e.g. 500+, 10K, 98.5%, Level 5).',
  saveButtonLabel = 'Save Changes',
  variant = 'card',
}: PublicStatsManagerProps) {
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const labelRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const reindex = (next: PublicStatItem[]): PublicStatItem[] =>
    next.map((item, idx) => ({ ...item, order: idx }));

  const handleFieldChange = (id: string, patch: Partial<PublicStatItem>) => {
    setLocalError(null);
    onChange(
      items.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  };

  const handleAddField = () => {
    if (items.length >= 100) {
      setLocalError('Maximum of 100 dashboard statistic fields reached.');
      return;
    }
    setLocalError(null);
    const newId = createStatItemId();
    const next = reindex([
      ...items,
      {
        id: newId,
        label: '',
        value: '',
        order: items.length,
      },
    ]);
    onChange(next);
    window.setTimeout(() => {
      labelRefs.current[newId]?.focus();
    }, 30);
  };

  const handleDeleteField = (id: string) => {
    setLocalError(null);
    onChange(reindex(items.filter((item) => item.id !== id)));
  };

  const handleMove = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    onChange(reindex(next));
  };

  const handleDropOn = (targetId: string) => {
    if (!draggedId || draggedId === targetId) {
      setDraggedId(null);
      setDragOverId(null);
      return;
    }
    const fromIndex = items.findIndex((i) => i.id === draggedId);
    const toIndex = items.findIndex((i) => i.id === targetId);
    if (fromIndex === -1 || toIndex === -1) {
      setDraggedId(null);
      setDragOverId(null);
      return;
    }
    const next = [...items];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    onChange(reindex(next));
    setDraggedId(null);
    setDragOverId(null);
  };

  const handleSaveClick = async () => {
    const emptyLabelItem = items.find((item) => !item.label.trim());
    if (emptyLabelItem) {
      setLocalError('Please enter a Field Name for every statistic before saving.');
      labelRefs.current[emptyLabelItem.id]?.focus();
      return;
    }
    setLocalError(null);
    if (onSave) {
      await onSave(reindex(items));
    }
  };

  const wrapperClass =
    variant === 'card'
      ? 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4 text-xs'
      : 'p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 space-y-4 text-xs';

  const displayedError = localError || errorMessage;

  return (
    <div className={wrapperClass}>
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white font-display">
            {title}
          </h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            {subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleAddField}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 text-[#1D4ED8] dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Add New Field
          </button>

          {onResetLive && (
            <button
              type="button"
              onClick={onResetLive}
              disabled={resetting || saving}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${resetting ? 'animate-spin' : ''}`} />
              Reset to Live DB Counts
            </button>
          )}

          {onSave && (
            <button
              type="button"
              onClick={handleSaveClick}
              disabled={saving || resetting}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg font-semibold bg-[#1D4ED8] text-white hover:bg-[#1E40AF] disabled:opacity-50 transition-colors"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Saving...' : saveButtonLabel}
            </button>
          )}
        </div>
      </div>

      {/* Editable Fields List */}
      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center space-y-3 bg-white/60 dark:bg-slate-900/60">
          <p className="text-slate-600 dark:text-slate-400">
            No homepage statistics configured. Add a custom field or restore live database counters.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={handleAddField}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold bg-[#1D4ED8] text-white hover:bg-[#1E40AF]"
            >
              <Plus className="w-3.5 h-3.5" />
              Add First Field
            </button>
            {onResetLive && (
              <button
                type="button"
                onClick={onResetLive}
                disabled={resetting}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Restore Live DB Counters
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-2.5">
          {items.map((item, idx) => {
            const isDragging = draggedId === item.id;
            const isDropTarget = dragOverId === item.id && draggedId !== item.id;
            return (
              <div
                key={item.id}
                draggable
                onDragStart={() => setDraggedId(item.id)}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (dragOverId !== item.id) setDragOverId(item.id);
                }}
                onDragLeave={() => {
                  if (dragOverId === item.id) setDragOverId(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  handleDropOn(item.id);
                }}
                onDragEnd={() => {
                  setDraggedId(null);
                  setDragOverId(null);
                }}
                className={`grid grid-cols-1 md:grid-cols-12 gap-3 items-end p-3 rounded-xl border transition-colors bg-white dark:bg-slate-900 ${
                  isDropTarget
                    ? 'border-[#1D4ED8] ring-2 ring-[#1D4ED8]/20'
                    : 'border-slate-200 dark:border-slate-800'
                } ${isDragging ? 'opacity-60' : ''}`}
              >
                {/* Order + Drag Handle */}
                <div className="md:col-span-1 flex md:flex-col items-center justify-between md:justify-center gap-1 self-center">
                  <div
                    title="Drag to reorder"
                    className="inline-flex items-center gap-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 cursor-grab active:cursor-grabbing select-none"
                  >
                    <GripVertical className="w-4 h-4" />
                    <span className="text-[11px] font-bold tabular-nums">#{idx + 1}</span>
                  </div>
                </div>

                {/* Field Name */}
                <div className="md:col-span-5">
                  <label className="flex items-center justify-between font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    <span>Field Name</span>
                    <button
                      type="button"
                      onClick={() => labelRefs.current[item.id]?.focus()}
                      title="Rename field"
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1D4ED8] dark:text-blue-400 hover:underline"
                    >
                      <Pencil className="w-3 h-3" />
                      Rename
                    </button>
                  </label>
                  <input
                    ref={(el) => {
                      labelRefs.current[item.id] = el;
                    }}
                    type="text"
                    maxLength={120}
                    value={item.label}
                    onChange={(e) => handleFieldChange(item.id, { label: e.target.value })}
                    placeholder="e.g. Professional Courses"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                  />
                </div>

                {/* Field Value */}
                <div className="md:col-span-4">
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Displayed Value
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    value={item.value}
                    onChange={(e) => handleFieldChange(item.id, { value: e.target.value })}
                    placeholder="e.g. 500+, 10K, 98.5%, Level 5"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                  />
                </div>

                {/* Reorder & Delete Actions */}
                <div className="md:col-span-2 flex items-center justify-end gap-1.5 pb-0.5">
                  <button
                    type="button"
                    onClick={() => handleMove(idx, -1)}
                    disabled={idx === 0}
                    title="Move up"
                    aria-label={`Move ${item.label || 'statistic'} up`}
                    className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 disabled:cursor-not-allowed"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMove(idx, 1)}
                    disabled={idx === items.length - 1}
                    title="Move down"
                    aria-label={`Move ${item.label || 'statistic'} down`}
                    className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 disabled:cursor-not-allowed"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteField(item.id)}
                    title="Delete field"
                    aria-label={`Delete ${item.label || 'statistic'}`}
                    className="p-2 rounded-lg border border-red-200 dark:border-red-900/60 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Live Website Preview Strip */}
      {items.length > 0 && (
        <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Public Website Strip Preview
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-xl bg-[#FAFAFA] dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 text-center font-['Inter',system-ui,sans-serif]">
            {items.map((item) => (
              <div key={item.id} className="space-y-1 px-2 py-1">
                <p className="text-xl font-bold text-[#CFA229] dark:text-amber-400 break-words">
                  {formatStatDisplayValue(item.value)}
                </p>
                <p className="text-[11px] font-medium text-slate-600 dark:text-slate-400 break-words">
                  {item.label.trim() || 'Untitled Statistic'}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {displayedError && (
        <p className="text-red-600 dark:text-red-400 font-semibold">{displayedError}</p>
      )}
      {statusMessage && !displayedError && (
        <p className="text-emerald-600 dark:text-emerald-400 font-semibold">{statusMessage}</p>
      )}
    </div>
  );
}
