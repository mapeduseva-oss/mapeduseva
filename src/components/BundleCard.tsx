import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, Layers, Package, ShoppingCart } from 'lucide-react';
import { useCart } from '../contexts/CartContext';
import { formatINR } from '../services/paymentService';
import type { Course, CourseBundle } from '../types/academy';

interface BundleCardProps {
  bundle: CourseBundle;
  includedCourses?: Course[];
  enrolled?: boolean;
}

export const BundleCard: React.FC<BundleCardProps> = ({
  bundle,
  includedCourses = [],
  enrolled = false,
}) => {
  const { addBundleToCart } = useCart();
  const navigate = useNavigate();
  const [imgError, setImgError] = useState(false);

  const courseTitles =
    includedCourses.length > 0
      ? includedCourses.map((c) => c.title)
      : bundle.courseTitles || [];

  const hasDiscount = bundle.originalPrice > 0 && bundle.bundlePrice < bundle.originalPrice;
  const discountPct = hasDiscount
    ? Math.round(((bundle.originalPrice - bundle.bundlePrice) / bundle.originalPrice) * 100)
    : 0;
  const savingsAmount = Math.max(0, bundle.originalPrice - bundle.bundlePrice);

  const handleBuyBundle = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (enrolled) {
      navigate('/student/my-courses');
      return;
    }
    await addBundleToCart(bundle, includedCourses);
    navigate('/checkout');
  };

  const handleAddToCart = async (e: React.MouseEvent) => {
    e.preventDefault();
    await addBundleToCart(bundle, includedCourses);
  };

  return (
    <article className="group flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden transition-all duration-200 hover:-translate-y-1 hover:border-[#1D4ED8]/50 hover:shadow-lg">
      <Link
        to={`/bundles/${bundle.slug}`}
        className="block aspect-[4/3] w-full overflow-hidden bg-slate-100 dark:bg-slate-800 relative"
      >
        {bundle.thumbnail && !imgError ? (
          <img
            src={bundle.thumbnail}
            alt={bundle.title}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#0B1F3A] via-[#13315C] to-[#1D4ED8] text-white p-6 text-center">
            <Package className="w-10 h-10 mb-2.5 text-amber-400" />
            <span className="text-xs font-semibold text-amber-300 uppercase tracking-wider">
              {bundle.courseIds.length}-Course Bundle
            </span>
            <span className="text-sm font-bold text-white line-clamp-2 mt-1 font-display">
              {bundle.title}
            </span>
          </div>
        )}
        <div className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-[#0B1F3A]/90 backdrop-blur-sm text-amber-300 text-[11px] font-bold inline-flex items-center gap-1.5 border border-amber-400/30">
          <Layers className="w-3.5 h-3.5" />
          {bundle.courseIds.length} Courses Included
        </div>
      </Link>

      <div className="flex-1 flex flex-col p-5 gap-3">
        <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
          <span className="text-[#1D4ED8] dark:text-blue-400 font-semibold">
            Course Bundle
          </span>
          {hasDiscount && (
            <span className="font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
              Save {formatINR(savingsAmount)} ({discountPct}%)
            </span>
          )}
        </div>

        <Link to={`/bundles/${bundle.slug}`} className="block">
          <h3 className="text-base font-bold text-[#0B1F3A] dark:text-slate-100 leading-snug line-clamp-2 group-hover:text-[#1D4ED8] dark:group-hover:text-blue-400 transition-colors font-display">
            {bundle.title}
          </h3>
        </Link>

        <p className="text-sm text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
          {bundle.shortDescription}
        </p>

        {courseTitles.length > 0 && (
          <ul className="space-y-1.5 pt-1 text-xs text-slate-600 dark:text-slate-300">
            {courseTitles.slice(0, 3).map((title, idx) => (
              <li key={idx} className="flex items-start gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0 mt-0.5" />
                <span className="line-clamp-1">{title}</span>
              </li>
            ))}
            {courseTitles.length > 3 && (
              <li className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 pl-5">
                +{courseTitles.length - 3} more courses included
              </li>
            )}
          </ul>
        )}

        <div className="mt-auto pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-baseline gap-2 tabular-nums">
            {bundle.bundlePrice === 0 ? (
              <span className="text-lg font-bold text-emerald-700 dark:text-emerald-400">
                Free
              </span>
            ) : (
              <>
                <span className="text-lg font-bold text-[#0B1F3A] dark:text-slate-100">
                  {formatINR(bundle.bundlePrice)}
                </span>
                {hasDiscount && (
                  <span className="text-xs text-slate-400 line-through">
                    {formatINR(bundle.originalPrice)}
                  </span>
                )}
              </>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!enrolled && (
              <button
                type="button"
                onClick={handleAddToCart}
                aria-label={`Add ${bundle.title} bundle to cart`}
                className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 hover:border-[#1D4ED8]/50 transition-all duration-200"
              >
                <ShoppingCart className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={handleBuyBundle}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#0B1F3A] text-white hover:bg-[#1D4ED8] hover:shadow-sm transition-all duration-200 whitespace-nowrap shrink-0"
            >
              {enrolled
                ? 'Enrolled'
                : bundle.bundlePrice === 0
                ? 'Enroll Free'
                : 'Buy Bundle'}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
};
