import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, CheckCircle2, Clock, Eye, Heart, Play, User } from 'lucide-react';
import { formatINR } from '../services/paymentService';
import { formatCompactNumber } from '../utils/numberFormat';
import { resolvePriceCardConfig } from '../utils/tutorialDefaults';
import type { TutorialItem } from '../types/academy';

interface TutorialCardProps {
  tutorial: TutorialItem;
}

export const TutorialCard: React.FC<TutorialCardProps> = ({ tutorial }) => {
  const [imgError, setImgError] = useState(false);
  const detailPath = `/tutorials/${tutorial.slug || tutorial.tutorialId}`;
  const priceCfg = resolvePriceCardConfig(tutorial);
  const displayPrice =
    (priceCfg.customPriceText || '').trim() ||
    (tutorial.price === 0 ? 'Free' : formatINR(tutorial.price, { exact: true }));

  return (
    <article
      data-showcase-card="tutorials"
      className="group flex flex-col bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl overflow-hidden shadow-md hover:-translate-y-1 hover:shadow-xl transition-all duration-200"
    >
      <Link
        to={detailPath}
        data-showcase-media="tutorials"
        className="block aspect-[16/9] w-full overflow-hidden bg-slate-100 dark:bg-slate-800 relative"
      >
        {tutorial.thumbnailUrl && !imgError ? (
          <img
            src={tutorial.thumbnailUrl}
            alt={tutorial.title}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#0B1F3A] to-[#1D4ED8] text-white">
            <Play className="w-10 h-10 text-amber-400" />
          </div>
        )}

        <div className="absolute inset-0 bg-[#0B1F3A]/15 group-hover:bg-[#0B1F3A]/35 transition-colors flex items-center justify-center">
          <span className="w-10 h-10 rounded-full bg-white/95 text-[#0B1F3A] flex items-center justify-center shadow-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200">
            <Play className="w-4 h-4 fill-current ml-0.5" />
          </span>
        </div>

        <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded bg-[#DC2626] text-white text-[10px] font-bold uppercase tracking-wider shadow-sm max-w-[60%] truncate">
          {tutorial.category}
        </span>

        <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded bg-[#0B1F3A]/85 text-white text-[11px] font-mono tabular-nums inline-flex items-center gap-1">
          <Clock className="w-3 h-3 text-amber-300" />
          {tutorial.duration}
        </span>
      </Link>

      {/* Overlapping circular instructor avatar */}
      <div className="px-4 -mt-6 relative z-10 flex items-end justify-between">
        <div className="w-12 h-12 rounded-full ring-[3px] ring-white dark:ring-slate-900 shadow-md overflow-hidden bg-slate-100 dark:bg-slate-800 shrink-0 flex items-center justify-center">
          {tutorial.mentorAvatarUrl ? (
            <img
              src={tutorial.mentorAvatarUrl}
              alt={tutorial.mentorName}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            <User className="w-5 h-5 text-slate-500" />
          )}
        </div>
      </div>

      <div className="flex-1 flex flex-col px-4 pt-2.5 pb-4 gap-2.5">
        <div className="min-w-0">
          <p className="text-xs font-bold text-[#0B1F3A] dark:text-slate-100 flex items-center gap-1 truncate">
            <span className="truncate">{tutorial.mentorName}</span>
            <CheckCircle2 className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
            {tutorial.mentorRole}
          </p>
        </div>

        <Link to={detailPath} className="block">
          <h3 className="text-sm sm:text-[15px] font-bold text-[#0B1F3A] dark:text-white leading-snug line-clamp-2 group-hover:text-[#1D4ED8] dark:group-hover:text-blue-400 transition-colors font-display">
            {tutorial.title}
          </h3>
        </Link>

        <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
          {tutorial.description}
        </p>

        {Array.isArray(tutorial.tags) && tutorial.tags.length > 0 && (
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
            {tutorial.tags.slice(0, 3).join(' · ')}
          </p>
        )}

        {/* Warm Amber Price Highlight Box */}
        {priceCfg.enabled && (
          <div className="mt-auto rounded-lg bg-amber-50 dark:bg-amber-950/35 border border-amber-200/70 dark:border-amber-800/40 px-3 py-2 flex items-center justify-between gap-2">
            <span className="text-sm font-extrabold text-[#B45309] dark:text-amber-300 tabular-nums">
              {displayPrice}
            </span>
            {priceCfg.subLabel && (
              <span className="text-[11px] font-medium text-amber-800/80 dark:text-amber-200/80">
                {priceCfg.subLabel}
              </span>
            )}
          </div>
        )}

        <div className="pt-1 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
            <span className="inline-flex items-center gap-1">
              <Eye className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              {formatCompactNumber(tutorial.views)}
            </span>
            <span className="inline-flex items-center gap-1">
              <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
              {formatCompactNumber(tutorial.likes)}
            </span>
          </div>

          <Link
            to={detailPath}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-400 hover:bg-amber-300 text-[#0B1F3A] transition-colors whitespace-nowrap shrink-0 shadow-xs"
          >
            <BookOpen className="w-3.5 h-3.5" />
            View Detail
          </Link>
        </div>
      </div>
    </article>
  );
};
