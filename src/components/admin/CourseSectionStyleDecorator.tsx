import React, { useState } from 'react';
import { Eye, EyeOff, Palette, RotateCcw } from 'lucide-react';
import { ALLOWED_DESIGN_FONTS } from '../DesignStyleInjector';
import {
  COURSE_WEIGHT_OPTIONS,
  POPUP_ICON_OPTIONS,
  POPUP_STYLE_OPTIONS,
} from '../../utils/coursePopupDefaults';
import { CourseBulletGlyph, PopupSectionIcon } from '../CourseQuickViewModal';
import type {
  CoursePopupSectionIcon,
  CoursePopupSectionStyle,
  CourseSectionFontWeight,
  CourseSectionStyle,
} from '../../types/academy';

interface CourseSectionStyleDecoratorProps {
  defaultHeading: string;
  styleConfig?: CourseSectionStyle;
  onChange: (next: CourseSectionStyle | undefined) => void;
  previewItems?: string[];
  previewParagraph?: string;
  isParagraph?: boolean;
  hideBulletStyle?: boolean;
  defaultExpanded?: boolean;
}

export function CourseSectionStyleDecorator({
  defaultHeading,
  styleConfig,
  onChange,
  previewItems = [],
  previewParagraph = '',
  isParagraph = false,
  hideBulletStyle = false,
  defaultExpanded = false,
}: CourseSectionStyleDecoratorProps) {
  const [open, setOpen] = useState(defaultExpanded);
  const [showInlinePreview, setShowInlinePreview] = useState(true);
  const cfg = styleConfig || {};

  const patch = (p: Partial<CourseSectionStyle>) => {
    onChange({ ...cfg, ...p });
  };

  const hasCustom = Object.values(cfg).some((v) => v !== undefined && v !== '');
  const visible = cfg.visible !== false;
  const effectiveHeading = cfg.heading || defaultHeading;
  const bulletStyle = cfg.bulletStyle || 'check_green';

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-950/40 overflow-hidden text-[11px]">
      <div className="px-3 py-2 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200 hover:text-[#1D4ED8] cursor-pointer"
        >
          <Palette className="w-3.5 h-3.5 text-[#1D4ED8]" />
          <span>{open ? 'Hide' : 'Customize'} Heading, Bullets, Font &amp; Colors</span>
          {hasCustom && (
            <span className="w-1.5 h-1.5 rounded-full bg-[#1D4ED8]" title="Customized" />
          )}
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowInlinePreview((v) => !v)}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
          >
            {showInlinePreview ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
            Preview
          </button>
          <label className="inline-flex items-center gap-1 font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={visible}
              onChange={(e) => patch({ visible: e.target.checked })}
              className="rounded accent-[#1D4ED8]"
            />
            Show
          </label>
          {hasCustom && (
            <button
              type="button"
              onClick={() => onChange(undefined)}
              title="Reset section styling"
              className="inline-flex items-center gap-1 text-slate-400 hover:text-red-600 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {open && (
        <div className="px-3 pb-3 pt-2 border-t border-slate-200/80 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div className="sm:col-span-2">
            <label className="block text-[10px] font-semibold text-slate-500 mb-1">
              Section Heading Text
            </label>
            <input
              maxLength={120}
              value={cfg.heading || ''}
              placeholder={defaultHeading}
              onChange={(e) => patch({ heading: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold"
            />
          </div>

          <div>
            <label className="block text-[10px] font-semibold text-slate-500 mb-1">
              Heading Icon
            </label>
            <select
              value={cfg.icon || ''}
              onChange={(e) =>
                patch({ icon: (e.target.value || undefined) as CoursePopupSectionIcon | undefined })
              }
              className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
            >
              <option value="">Default Icon</option>
              {POPUP_ICON_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {!isParagraph && !hideBulletStyle && (
            <div>
              <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                Bullet / Point Style
              </label>
              <select
                value={cfg.bulletStyle || ''}
                onChange={(e) =>
                  patch({
                    bulletStyle: (e.target.value || undefined) as CoursePopupSectionStyle | undefined,
                  })
                }
                className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                <option value="">Default Style</option>
                {POPUP_STYLE_OPTIONS.filter((o) => o.value !== 'paragraph').map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-[10px] font-semibold text-slate-500 mb-1">Font Family</label>
            <select
              value={cfg.fontFamily || ''}
              onChange={(e) => patch({ fontFamily: e.target.value || undefined })}
              className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
            >
              <option value="">Theme Default</option>
              {ALLOWED_DESIGN_FONTS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-semibold text-slate-500 mb-1">
              Heading Weight
            </label>
            <select
              value={cfg.fontWeight || ''}
              onChange={(e) =>
                patch({
                  fontWeight: (e.target.value || undefined) as CourseSectionFontWeight | undefined,
                })
              }
              className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
            >
              {COURSE_WEIGHT_OPTIONS.map((w) => (
                <option key={w.value || 'def'} value={w.value}>
                  {w.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-semibold text-slate-500 mb-1">
              Heading Size (px)
            </label>
            <input
              type="number"
              min={12}
              max={44}
              placeholder="Auto"
              value={cfg.headingSizePx ?? ''}
              onChange={(e) =>
                patch({ headingSizePx: e.target.value ? Number(e.target.value) : undefined })
              }
              className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
            />
          </div>

          <div>
            <label className="block text-[10px] font-semibold text-slate-500 mb-1">
              Body Text Size (px)
            </label>
            <input
              type="number"
              min={11}
              max={24}
              placeholder="Auto"
              value={cfg.bodySizePx ?? ''}
              onChange={(e) =>
                patch({ bodySizePx: e.target.value ? Number(e.target.value) : undefined })
              }
              className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
            />
          </div>

          {(
            [
              { key: 'headingColor', label: 'Heading Color', fallback: '#0B1F3A' },
              { key: 'textColor', label: 'Body Text Color', fallback: '#334155' },
              { key: 'bulletColor', label: 'Bullet / Icon Color', fallback: '#1D4ED8' },
              { key: 'bgColor', label: 'Box Background', fallback: '#FFFFFF' },
              { key: 'borderColor', label: 'Box Border Color', fallback: '#E2E8F0' },
            ] as const
          ).map((colorField) => (
            <div key={colorField.key}>
              <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                {colorField.label}
              </label>
              <div className="flex items-center gap-1">
                <input
                  type="color"
                  value={cfg[colorField.key] || colorField.fallback}
                  onChange={(e) => patch({ [colorField.key]: e.target.value })}
                  className="w-7 h-7 rounded border border-slate-300 dark:border-slate-700 cursor-pointer shrink-0"
                />
                <input
                  type="text"
                  value={cfg[colorField.key] || ''}
                  placeholder="Auto"
                  onChange={(e) => patch({ [colorField.key]: e.target.value || undefined })}
                  className="flex-1 min-w-0 px-1.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-[10px]"
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {showInlinePreview && (
        <div
          className="px-3.5 py-3 border-t border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2"
          style={{
            ...(cfg.bgColor ? { backgroundColor: cfg.bgColor } : {}),
            ...(cfg.borderColor ? { borderColor: cfg.borderColor } : {}),
            ...(cfg.fontFamily ? { fontFamily: `"${cfg.fontFamily}", system-ui, sans-serif` } : {}),
          }}
        >
          <div className="flex items-center justify-between text-[9px] font-bold uppercase tracking-wider text-slate-400">
            <span>Inline Live Preview</span>
            {!visible && <span className="text-amber-600">Hidden on Live Page</span>}
          </div>
          <div className="flex items-center gap-1.5">
            {cfg.icon && (
              <PopupSectionIcon
                icon={cfg.icon}
                color={cfg.bulletColor || '#1D4ED8'}
                className="w-4 h-4 shrink-0"
              />
            )}
            <p
              className="font-bold text-[#0B1F3A] dark:text-white font-display"
              style={{
                ...(cfg.headingColor ? { color: cfg.headingColor } : {}),
                ...(cfg.headingSizePx ? { fontSize: `${cfg.headingSizePx}px` } : { fontSize: '13px' }),
                ...(cfg.fontWeight ? { fontWeight: cfg.fontWeight } : {}),
                ...(cfg.fontFamily ? { fontFamily: `"${cfg.fontFamily}", system-ui, sans-serif` } : {}),
              }}
            >
              {effectiveHeading}
            </p>
          </div>

          {isParagraph ? (
            <p
              className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-3 whitespace-pre-line"
              style={{
                ...(cfg.textColor ? { color: cfg.textColor } : {}),
                ...(cfg.bodySizePx ? { fontSize: `${cfg.bodySizePx}px` } : {}),
              }}
            >
              {previewParagraph || 'Your formatted description preview updates live as you edit.'}
            </p>
          ) : (
            <ul className="space-y-1.5">
              {(previewItems.filter((x) => x.trim()).length > 0
                ? previewItems.filter((x) => x.trim()).slice(0, 4)
                : ['Sample bullet item #1', 'Sample bullet item #2']
              ).map((item, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-200 leading-snug"
                  style={{
                    ...(cfg.textColor ? { color: cfg.textColor } : {}),
                    ...(cfg.bodySizePx ? { fontSize: `${cfg.bodySizePx}px` } : {}),
                  }}
                >
                  <CourseBulletGlyph
                    styleType={bulletStyle}
                    index={idx}
                    color={cfg.bulletColor}
                    accentColor={cfg.bulletColor || '#1D4ED8'}
                  />
                  <span className="truncate">{item}</span>
                </li>
              ))}
              {previewItems.filter((x) => x.trim()).length > 4 && (
                <li className="text-[10px] text-slate-400 italic">
                  + {previewItems.filter((x) => x.trim()).length - 4} more item(s)...
                </li>
              )}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
