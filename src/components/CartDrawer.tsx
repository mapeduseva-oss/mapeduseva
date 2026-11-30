import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ShoppingBag, Trash2, X } from 'lucide-react';
import { useCart } from '../contexts/CartContext';
import { formatINR } from '../services/paymentService';

export function CartDrawer() {
  const { items, isDrawerOpen, setDrawerOpen, removeFromCart, subtotal } = useCart();
  const navigate = useNavigate();

  if (!isDrawerOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-slate-950/40 backdrop-blur-[1px]"
        onClick={() => setDrawerOpen(false)}
      />
      <aside className="relative w-full max-w-md bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 h-full flex flex-col shadow-xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#1D4ED8]" />
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Course Cart ({items.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Close cart"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {items.length === 0 ? (
            <div className="text-center py-16 space-y-4">
              <ShoppingBag className="w-10 h-10 text-slate-300 dark:text-slate-700 mx-auto" />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Your cart is empty
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Browse our catalog to enroll in courses and certification tracks.
                </p>
              </div>
              <Link
                to="/courses"
                onClick={() => setDrawerOpen(false)}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-[#0B1F3A] text-white hover:bg-[#1D4ED8] transition-colors"
              >
                Explore Courses
              </Link>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.courseId}
                className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800"
              >
                <div className="min-w-0 flex-1">
                  <Link
                    to={
                      item.itemType === 'bundle'
                        ? `/bundles/${item.slug}`
                        : item.itemType === 'tutorial'
                        ? `/tutorials/${item.slug}`
                        : `/courses/${item.slug}`
                    }
                    onClick={() => setDrawerOpen(false)}
                    className="text-sm font-semibold text-slate-900 dark:text-slate-100 hover:text-[#1D4ED8] line-clamp-2"
                  >
                    {item.title}
                  </Link>
                  {item.itemType === 'bundle' && (
                    <p className="text-[11px] font-medium text-[#1D4ED8] dark:text-blue-400 mt-0.5">
                      Course Bundle · {(item.includedCourseIds || []).length} courses included
                    </p>
                  )}
                  {item.itemType === 'tutorial' && (
                    <p className="text-[11px] font-medium text-[#1D4ED8] dark:text-blue-400 mt-0.5">
                      Tutor Material · One-time video &amp; resource access
                    </p>
                  )}
                  {item.itemType === 'plan' && (
                    <p className="text-[11px] font-medium text-[#1D4ED8] dark:text-blue-400 mt-0.5">
                      Academy Membership Pass
                    </p>
                  )}
                  <div className="mt-1 flex items-center gap-2 text-xs tabular-nums">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {item.discountedPrice === 0 ? 'Free' : formatINR(item.discountedPrice)}
                    </span>
                    {item.price > item.discountedPrice && (
                      <span className="text-slate-400 line-through">{formatINR(item.price)}</span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => removeFromCart(item.courseId)}
                  className="p-1.5 text-slate-400 hover:text-red-600 transition-colors"
                  aria-label={`Remove ${item.title}`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && (
          <div className="p-6 border-t border-slate-200 dark:border-slate-800 space-y-4 bg-slate-50 dark:bg-slate-900/50">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-600 dark:text-slate-400">Subtotal</span>
              <span className="text-lg font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatINR(subtotal)}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setDrawerOpen(false);
                navigate('/checkout');
              }}
              className="w-full flex items-center justify-center gap-2 px-5 py-3 rounded-lg text-sm font-semibold bg-[#1D4ED8] text-white hover:bg-[#1E40AF] transition-colors"
            >
              Proceed to Checkout
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
