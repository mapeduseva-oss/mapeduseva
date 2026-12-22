import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  ExternalLink,
  FileText,
  Gift,
  GraduationCap,
  List,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Star,
  Target,
  User,
  X,
} from 'lucide-react';
import { useCart } from '../contexts/CartContext';
import { useSettings } from '../contexts/SettingsContext';
import { getCourseReviews } from '../services/firestoreService';
import { formatINR } from '../services/paymentService';
import {
  resolveCourseQuickViewConfig,
  resolveEffectivePopupSections,
} from '../utils/coursePopupDefaults';
import { StarRating, isCourseRatingVisible } from './StarRating';
import type {
  Course,
  CoursePopupSection,
  CoursePopupSectionIcon,
  CoursePopupSectionStyle,
  Review,
} from '../types/academy';

export function PopupSectionIcon({
  icon,
  color,
  className = 'w-4 h-4 shrink-0',
}: {
  icon?: CoursePopupSectionIcon;
  color?: string;
  className?: string;
}) {
  const style = color ? { color } : undefined;
  switch (icon) {
    case 'graduation':
      return <GraduationCap className={className} style={style} />;
    case 'list':
      return <List className={className} style={style} />;
    case 'gift':
      return <Gift className={className} style={style} />;
    case 'award':
      return <Award className={className} style={style} />;
    case 'sparkles':
      return <Sparkles className={className} style={style} />;
    case 'shield':
      return <ShieldCheck className={className} style={style} />;
    case 'target':
      return <Target className={className} style={style} />;
    case 'check':
      return <CheckCircle2 className={className} style={style} />;
    case 'file':
      return <FileText className={className} style={style} />;
    case 'book':
    default:
      return <BookOpen className={className} style={style} />;
  }
}

export function CourseBulletGlyph({
  styleType = 'check_green',
  index = 0,
  color,
  checkGreenColor = '#16A34A',
  checkAmberColor = '#D97706',
  accentColor = '#B91C1C',
}: {
  styleType?: CoursePopupSectionStyle;
  index?: number;
  color?: string;
  checkGreenColor?: string;
  checkAmberColor?: string;
  accentColor?: string;
}) {
  const resolved = color || accentColor;
  switch (styleType) {
    case 'check_green':
      return <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" style={{ color: color || checkGreenColor }} />;
    case 'chevron_accent':
      return <ChevronRight className="w-4 h-4 shrink-0 mt-0.5" style={{ color: resolved }} />;
    case 'check_amber':
      return <Check className="w-4 h-4 shrink-0 mt-0.5" style={{ color: color || checkAmberColor }} />;
    case 'square':
      return (
        <span
          aria-hidden="true"
          className="w-2 h-2 shrink-0 mt-2 rounded-[1px]"
          style={{ backgroundColor: resolved }}
        />
      );
    case 'diamond':
      return (
        <span
          aria-hidden="true"
          className="w-2 h-2 shrink-0 mt-2 rotate-45 inline-block"
          style={{ backgroundColor: resolved }}
        />
      );
    case 'star':
      return <Star className="w-3.5 h-3.5 shrink-0 mt-1 fill-current" style={{ color: resolved }} />;
    case 'arrow':
      return <ArrowRight className="w-3.5 h-3.5 shrink-0 mt-1" style={{ color: resolved }} />;
    case 'dash':
      return (
        <span aria-hidden="true" className="font-bold shrink-0 leading-none mt-1.5" style={{ color: resolved }}>
          —
        </span>
      );
    case 'numbered':
      return (
        <span
          className="text-xs font-bold font-mono shrink-0 mt-0.5 tabular-nums"
          style={{ color: resolved }}
        >
          {String(index + 1).padStart(2, '0')}.
        </span>
      );
    case 'bullet':
    default:
      return (
        <span
          aria-hidden="true"
          className="w-1.5 h-1.5 rounded-full shrink-0 mt-2"
          style={{ backgroundColor: resolved }}
        />
      );
  }
}

export function PopupSectionRenderer({
  section,
  accentColor,
  checkGreenColor,
  checkAmberColor,
}: {
  section: CoursePopupSection;
  accentColor: string;
  checkGreenColor: string;
  checkAmberColor: string;
}) {
  const sectionColor = section.accentColor || accentColor;
  const hasBoxStyle = Boolean(section.bgColor || section.borderColor);
  const boxStyle: React.CSSProperties = {
    ...(section.fontFamily ? { fontFamily: `"${section.fontFamily}", system-ui, sans-serif` } : {}),
    ...(section.bgColor ? { backgroundColor: section.bgColor } : {}),
    ...(section.borderColor ? { borderColor: section.borderColor, borderWidth: '1px', borderStyle: 'solid' } : {}),
    ...(section.borderRadiusPx !== undefined ? { borderRadius: `${section.borderRadiusPx}px` } : {}),
  };

  const headingStyle: React.CSSProperties = {
    ...(section.headingColor ? { color: section.headingColor } : {}),
    ...(section.headingSizePx ? { fontSize: `${section.headingSizePx}px`, lineHeight: 1.25 } : {}),
    ...(section.fontWeight ? { fontWeight: section.fontWeight } : {}),
    ...(section.fontFamily ? { fontFamily: `"${section.fontFamily}", system-ui, sans-serif` } : {}),
  };

  const bodyStyle: React.CSSProperties = {
    ...(section.textColor ? { color: section.textColor } : {}),
    ...(section.bodySizePx ? { fontSize: `${section.bodySizePx}px`, lineHeight: 1.5 } : {}),
    ...(section.fontFamily ? { fontFamily: `"${section.fontFamily}", system-ui, sans-serif` } : {}),
  };

  return (
    <div
      style={boxStyle}
      className={`space-y-3 ${hasBoxStyle ? 'p-4 rounded-xl' : ''}`}
    >
      <div
        className="flex items-center gap-2 pb-2 border-b border-slate-200 dark:border-slate-800"
        style={section.borderColor ? { borderColor: section.borderColor } : undefined}
      >
        <PopupSectionIcon icon={section.icon} color={sectionColor} className="w-4 h-4 shrink-0" />
        <h3
          style={headingStyle}
          className="text-sm font-bold text-[#0B1F3A] dark:text-white font-display"
        >
          {section.heading}
        </h3>
      </div>

      {section.style === 'paragraph' ? (
        <p
          style={bodyStyle}
          className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line"
        >
          {section.body}
        </p>
      ) : (
        <ul className="space-y-2.5">
          {(section.items || []).map((item, idx) => (
            <li
              key={`${section.id}_${idx}`}
              style={bodyStyle}
              className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-200 leading-snug"
            >
              <CourseBulletGlyph
                styleType={section.style}
                index={idx}
                color={section.accentColor}
                accentColor={accentColor}
                checkGreenColor={checkGreenColor}
                checkAmberColor={checkAmberColor}
              />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

interface CourseQuickViewModalProps {
  course: Course | null;
  enrolled?: boolean;
  onClose: () => void;
}

export function CourseQuickViewModal({
  course,
  enrolled = false,
  onClose,
}: CourseQuickViewModalProps) {
  const { items, addToCart } = useCart();
  const { settings } = useSettings();
  const navigate = useNavigate();
  const [reviews, setReviews] = useState<Review[]>([]);

  useEffect(() => {
    if (!course) {
      setReviews([]);
      return;
    }
    let active = true;
    getCourseReviews(course.courseId)
      .then((list) => {
        if (!active) return;
        setReviews(list.filter((r) => r.published !== false).slice(0, 6));
      })
      .catch(() => {
        if (active) setReviews([]);
      });
    return () => {
      active = false;
    };
  }, [course]);

  useEffect(() => {
    if (!course) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [course, onClose]);

  if (!course) return null;

  const cfg = resolveCourseQuickViewConfig(settings.courseQuickViewConfig);
  const sections = resolveEffectivePopupSections(course, cfg, 'popup');
  const cs = course.courseStyle;
  const isInCart = items.some((i) => i.courseId === course.courseId);
  const hasDiscount = course.price > 0 && course.discountedPrice < course.price;

  const handlePrimaryAction = async () => {
    if (enrolled) {
      onClose();
      navigate(`/student/learning/${course.courseId}`);
      return;
    }
    if (!isInCart) {
      await addToCart(course);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-view-course-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/70 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: `${cfg.modalMaxWidthPx}px`,
          ...(cs?.bodyFontFamily ? { fontFamily: `"${cs.bodyFontFamily}", system-ui, sans-serif` } : {}),
        }}
        className="relative w-full max-h-[90vh] flex flex-col rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
      >
        {/* Top Hero Image Header */}
        <div
          className="relative w-full shrink-0 overflow-hidden bg-[#0B1F3A]"
          style={{
            height: `${cfg.headerHeightPx}px`,
            ...(cs?.heroBgColor ? { backgroundColor: cs.heroBgColor } : {}),
          }}
        >
          {course.thumbnail ? (
            <img
              src={course.thumbnail}
              alt={course.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#0B1F3A] to-[#1D4ED8] text-amber-300">
              <BookOpen className="w-12 h-12" />
            </div>
          )}

          {/* Smooth dark gradient scrim matching video */}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/55 to-slate-950/15" />

          {/* Close Button */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close course details"
            className="absolute top-3 right-3 z-20 w-8 h-8 rounded-full bg-white/90 hover:bg-white text-slate-900 flex items-center justify-center shadow-md transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Badges + Title + Meta overlaid at bottom */}
          <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6 space-y-2 z-10">
            <div className="flex flex-wrap items-center gap-2">
              {cfg.showLevelBadge && (
                <span
                  className="px-2.5 py-0.5 rounded-full text-[11px] font-bold text-white shadow-xs"
                  style={{ backgroundColor: cfg.accentColor }}
                >
                  {course.level}
                </span>
              )}
              {cfg.showCertificateBadge && course.certificateEnabled && (
                <span className="px-2.5 py-0.5 rounded-full bg-amber-400 text-[#0B1120] text-[11px] font-bold inline-flex items-center gap-1 shadow-xs">
                  <Award className="w-3 h-3" />
                  Certificate of Completion
                </span>
              )}
            </div>

            <h2
              id="quick-view-course-title"
              style={{
                ...(cs?.titleFontFamily ? { fontFamily: `"${cs.titleFontFamily}", system-ui, sans-serif` } : {}),
                ...(cs?.titleWeight ? { fontWeight: cs.titleWeight } : {}),
              }}
              className="text-xl sm:text-2xl font-extrabold text-white font-display leading-tight line-clamp-2"
            >
              {course.title}
            </h2>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-200 font-medium">
              {cfg.showInstructor && (
                <span className="inline-flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-slate-300" />
                  {course.instructorName || 'Faculty Instructor'}
                </span>
              )}
              {cfg.showDuration && course.duration && (
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <Clock className="w-3.5 h-3.5 text-slate-300" />
                  {course.duration}
                </span>
              )}
              {cfg.showRating && isCourseRatingVisible(course) && typeof course.rating === 'number' && (
                <StarRating
                  value={course.rating}
                  sizeClass="w-3.5 h-3.5"
                  valueClassName="text-white font-semibold"
                  emptyClassName="text-white/35"
                  filledClassName="text-amber-400 fill-amber-400"
                />
              )}
            </div>
          </div>
        </div>

        {/* Scrollable Sections Body */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-6">
          {sections.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-6">
              {course.description || course.shortDescription}
            </p>
          ) : (
            sections.map((sec) => (
              <PopupSectionRenderer
                key={sec.id}
                section={sec}
                accentColor={cfg.accentColor}
                checkGreenColor={cfg.checkGreenColor}
                checkAmberColor={cfg.checkAmberColor}
              />
            ))
          )}

          {reviews.length > 0 && (
            <section className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-[#0B1F3A] dark:text-white flex items-center gap-1.5">
                  <Star className="w-4 h-4 text-amber-500 fill-current" />
                  Student Reviews ({reviews.length})
                </h4>
                <span className="text-xs font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                  {(
                    reviews.reduce((s, r) => s + (Number(r.rating) || 5), 0) / reviews.length
                  ).toFixed(1)}{' '}
                  / 5
                </span>
              </div>
              <div className="space-y-2.5">
                {reviews.slice(0, 3).map((rev) => (
                  <div
                    key={rev.reviewId}
                    className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-1 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900 dark:text-white inline-flex items-center gap-1">
                        {rev.studentName}
                        {rev.verified && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        )}
                      </span>
                      <span className="inline-flex items-center gap-0.5 text-amber-500 font-semibold tabular-nums">
                        {rev.rating}
                        <Star className="w-3 h-3 fill-current" />
                      </span>
                    </div>
                    {rev.title && (
                      <p className="font-semibold text-slate-800 dark:text-slate-100">
                        {rev.title}
                      </p>
                    )}
                    <p className="text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-3">
                      {rev.comment}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {cfg.showFullPageLink && (
            <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs font-semibold">
              <Link
                to={`/courses/${course.slug}`}
                onClick={onClose}
                className="inline-flex items-center gap-1.5 hover:underline"
                style={{ color: cfg.accentColor }}
              >
                <ExternalLink className="w-3.5 h-3.5" />
                {cfg.fullPageLinkLabel}
              </Link>
            </div>
          )}
        </div>

        {/* Sticky Footer Bar */}
        <div className="shrink-0 px-5 sm:px-6 py-4 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-baseline gap-2 tabular-nums">
            <span
              className="text-xl font-extrabold text-[#B45309] dark:text-amber-400"
              style={cs?.priceColor ? { color: cs.priceColor } : undefined}
            >
              {formatINR(course.discountedPrice)}
            </span>
            {hasDiscount && (
              <span className="text-xs text-slate-400 line-through">
                {formatINR(course.price)}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handlePrimaryAction}
            className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold shadow-sm transition-opacity hover:opacity-90 cursor-pointer"
            style={
              enrolled
                ? { backgroundColor: '#0B1F3A', color: '#FFFFFF' }
                : isInCart
                ? { backgroundColor: cfg.addedBg, color: cfg.addedText }
                : {
                    backgroundColor: cs?.primaryBtnBg || cfg.addToCartBg,
                    color: cs?.primaryBtnText || cfg.addToCartText,
                  }
            }
          >
            {enrolled ? (
              'Continue Learning'
            ) : isInCart ? (
              <>
                <Check className="w-4 h-4" />
                {cfg.addedLabel}
              </>
            ) : (
              <>
                <ShoppingCart className="w-4 h-4" />
                {cs?.primaryBtnLabel || cfg.addToCartLabel}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
