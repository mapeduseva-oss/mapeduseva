import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Clock, Eye, Heart, Play, User } from 'lucide-react';
import { formatINR } from '../services/paymentService';
import type { TutorialItem } from '../types/academy';

interface TutorialCardProps {
  tutorial: TutorialItem;
}

export const TutorialCard: React.FC<TutorialCardProps> = ({ tutorial }) => {
  const [imgError, setImgError] = useState(false);
  const detailPath = `/tutorials/${tutorial.slug || tutorial.tutorialId}`;

  return (
    <article className="group flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden transition-all duration-200 hover:-translate-y-1 hover:border-[#1D4ED8]/50 hover:shadow-lg">
      <Link
        to={detailPath}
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
        <div className="absolute inset-0 bg-[#0B1F3A]/20 group-hover:bg-[#0B1F3A]/35 transition-colors flex items-center justify-center">
          <span className="w-11 h-11 rounded-full bg-white/95 text-[#0B1F3A] flex items-center justify-center shadow-lg transition-transform duration-200 group-hover:scale-110">
            <Play className="w-4 h-4 fill-current ml-0.5" />
          </span>
        </div>
        <span className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded bg-[#0B1F3A]/85 text-white text-[11px] font-mono tabular-nums inline-flex items-center gap-1">
          <Clock className="w-3 h-3 text-amber-300" />
          {tutorial.duration}
        </span>
      </Link>

      <div className="flex-1 flex flex-col p-5 gap-3">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-[#1D4ED8] dark:text-blue-400 truncate">
            {tutorial.category}
          </span>
          <div className="flex items-center gap-3 text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
            <span className="inline-flex items-center gap-1">
              <Eye className="w-3.5 h-3.5" />
              {tutorial.views.toLocaleString('en-IN')}
            </span>
            <span className="inline-flex items-center gap-1">
              <Heart className="w-3.5 h-3.5 text-rose-500" />
              {tutorial.likes.toLocaleString('en-IN')}
            </span>
          </div>
        </div>

        <Link to={detailPath} className="block">
          <h3 className="text-base font-bold text-[#0B1F3A] dark:text-slate-100 leading-snug line-clamp-2 group-hover:text-[#1D4ED8] dark:group-hover:text-blue-400 transition-colors font-display">
            {tutorial.title}
          </h3>
        </Link>

        <p className="text-sm text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
          {tutorial.description}
        </p>

        {tutorial.tags.length > 0 && (
          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
            {tutorial.tags.slice(0, 4).join(' · ')}
          </p>
        )}

        <div className="flex items-center gap-2.5 pt-1">
          {tutorial.mentorAvatarUrl ? (
            <img
              src={tutorial.mentorAvatarUrl}
              alt={tutorial.mentorName}
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-full object-cover border border-amber-400/50 shrink-0"
            />
          ) : (
            <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
              <User className="w-4 h-4 text-slate-500" />
            </div>
          )}
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#0B1F3A] dark:text-slate-200 flex items-center gap-1 truncate">
              <span className="truncate">{tutorial.mentorName}</span>
              <CheckCircle2 className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {tutorial.mentorRole}
            </p>
          </div>
        </div>

        <div className="mt-auto pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <div>
            <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
              One-Time Access
            </p>
            <p className="text-base font-bold text-[#0B1F3A] dark:text-white tabular-nums">
              {tutorial.price === 0 ? (
                <span className="text-emerald-700 dark:text-emerald-400">Free</span>
              ) : (
                formatINR(tutorial.price)
              )}
            </p>
          </div>
          <Link
            to={detailPath}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#0B1F3A] text-white hover:bg-[#1D4ED8] transition-colors whitespace-nowrap shrink-0"
          >
            View Detail
          </Link>
        </div>
      </div>
    </article>
  );
};
