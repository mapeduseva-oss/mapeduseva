import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  Code2,
  ExternalLink,
  Eye,
  FileText,
  Globe,
  GraduationCap,
  Heart,
  Infinity as InfinityIcon,
  Layers,
  ListChecks,
  ShoppingCart,
  Smartphone,
  Tag,
  User,
  Wrench,
} from 'lucide-react';
import { PublicLayout } from '../../components/PublicLayout';
import { SeoHead } from '../../components/SeoHead';
import { useAuth } from '../../contexts/AuthContext';
import { useCart } from '../../contexts/CartContext';
import { useSettings } from '../../contexts/SettingsContext';
import { BRAND_PARENT_UNIT, DEMO_TUTORIALS } from '../../data/demoSeedData';
import {
  getPublishedTutorials,
  getTutorialByIdOrSlug,
  logUserActivity,
} from '../../services/firestoreService';
import { formatINR } from '../../services/paymentService';
import { formatCompactNumber } from '../../utils/numberFormat';
import { getVideoEmbedInfo, normalizeVideoInputUrl } from '../../utils/videoUrl';
import type { TutorialItem, TutorialResource } from '../../types/academy';

function ResourceIcon({ type }: { type: TutorialResource['type'] }) {
  if (type === 'github') {
    return (
      <div className="w-9 h-9 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-[#1D4ED8] dark:text-blue-400 flex items-center justify-center shrink-0">
        <Code2 className="w-4 h-4" />
      </div>
    );
  }
  if (type === 'tool') {
    return (
      <div className="w-9 h-9 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
        <Wrench className="w-4 h-4" />
      </div>
    );
  }
  if (type === 'article') {
    return (
      <div className="w-9 h-9 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
        <Globe className="w-4 h-4" />
      </div>
    );
  }
  return (
    <div className="w-9 h-9 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-[#1D4ED8] dark:text-blue-400 flex items-center justify-center shrink-0">
      <FileText className="w-4 h-4" />
    </div>
  );
}

export function TutorialDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { firebaseUser } = useAuth();
  const { settings } = useSettings();
  const { addTutorialToCart } = useCart();
  const navigate = useNavigate();

  const [tutorial, setTutorial] = useState<TutorialItem | null>(null);
  const [allTutorials, setAllTutorials] = useState<TutorialItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [liked, setLiked] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setLiked(false);
    Promise.all([
      getTutorialByIdOrSlug(id).catch(() => null),
      getPublishedTutorials().catch(() => []),
    ])
      .then(([live, list]) => {
        const pool = list.length > 0 ? list : (DEMO_TUTORIALS as TutorialItem[]);
        setAllTutorials(pool);
        if (live) {
          setTutorial(live);
        } else {
          const demoMatch =
            pool.find((t) => t.tutorialId === id || t.slug === id) ||
            DEMO_TUTORIALS.find((t) => t.tutorialId === id || t.slug === id);
          setTutorial((demoMatch as TutorialItem) || null);
        }
      })
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (firebaseUser && tutorial) {
      void logUserActivity({
        action: `Viewed Video Tutorial: ${tutorial.title}`,
        category: 'tutorial',
        userId: firebaseUser.uid,
        resourceType: 'tutorial',
        resourceId: tutorial.tutorialId,
        details: tutorial.category,
      });
    }
  }, [firebaseUser, tutorial?.tutorialId]);

  const relatedTutorials = useMemo(() => {
    if (!tutorial) return [];
    const others = allTutorials.filter((t) => t.tutorialId !== tutorial.tutorialId);
    const sameCat = others.filter((t) => t.category === tutorial.category);
    const differentCat = others.filter((t) => t.category !== tutorial.category);
    return [...sameCat, ...differentCat].slice(0, 3);
  }, [allTutorials, tutorial]);

  const mentorTutorialCount = useMemo(() => {
    if (!tutorial) return 1;
    const matches = allTutorials.filter(
      (t) => t.mentorName.toLowerCase() === tutorial.mentorName.toLowerCase()
    );
    return Math.max(1, matches.length);
  }, [allTutorials, tutorial]);

  if (loading) {
    return (
      <PublicLayout>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="h-96 rounded-2xl bg-slate-100 dark:bg-slate-900 animate-pulse" />
        </div>
      </PublicLayout>
    );
  }

  if (!tutorial) {
    return (
      <PublicLayout>
        <SeoHead
          title={`Tutorial Not Found | ${settings.siteName}`}
          description="The requested video tutorial could not be found."
          noIndex
        />
        <div className="max-w-2xl mx-auto px-4 py-24 text-center space-y-4">
          <h1 className="text-2xl font-bold text-[#0B1F3A] dark:text-white font-display">
            Tutorial Not Found
          </h1>
          <Link
            to="/tutorials"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-[#0B1F3A] text-white"
          >
            <ArrowLeft className="w-4 h-4" />
            Browse All Tutorials
          </Link>
        </div>
      </PublicLayout>
    );
  }

  const normalizedVideoUrl = normalizeVideoInputUrl(tutorial.videoUrl);
  const videoEmbed = getVideoEmbedInfo(normalizedVideoUrl);
  const embedUrl = videoEmbed.embedUrl;

  const handleAddToCart = async () => {
    await addTutorialToCart(tutorial);
  };

  const handleBuyNow = async () => {
    await addTutorialToCart(tutorial);
    navigate('/checkout');
  };

  const displayLikes = tutorial.likes + (liked ? 1 : 0);

  return (
    <PublicLayout>
      <SeoHead
        title={`${tutorial.title} | ${settings.siteName}`}
        description={tutorial.description}
        image={tutorial.thumbnailUrl}
        imageAlt={tutorial.title}
        canonicalPath={`/tutorials/${tutorial.slug || tutorial.tutorialId}`}
      />

      {/* Atmospheric Dark Hero Banner — Reference Image 1 */}
      <section className="relative bg-[#0B1120] text-white overflow-hidden border-b border-amber-500/25">
        {tutorial.thumbnailUrl && (
          <img
            src={tutorial.thumbnailUrl}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-20 pointer-events-none select-none"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B1120] via-[#0B1120]/85 to-[#0B1120]/70 pointer-events-none" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12 space-y-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/tutorials"
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/10 hover:bg-white/20 text-white border border-white/15 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back
            </Link>
            <span className="px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-[#DC2626] text-white shadow-xs">
              {tutorial.category}
            </span>
          </div>

          <div className="space-y-2 max-w-4xl">
            <h1 className="text-2xl sm:text-4xl font-extrabold font-display text-balance leading-tight">
              {tutorial.title}
            </h1>
            <p className="text-xs font-medium text-slate-400">
              {settings.siteName} · {BRAND_PARENT_UNIT}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-300 pt-1">
            <span className="inline-flex items-center gap-2 font-medium text-white">
              {tutorial.mentorAvatarUrl ? (
                <img
                  src={tutorial.mentorAvatarUrl}
                  alt={tutorial.mentorName}
                  referrerPolicy="no-referrer"
                  className="w-5 h-5 rounded-full object-cover border border-amber-400/50"
                />
              ) : (
                <User className="w-4 h-4 text-amber-300" />
              )}
              {tutorial.mentorName}
            </span>
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              {tutorial.duration}
            </span>
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Eye className="w-3.5 h-3.5 text-slate-400" />
              {formatCompactNumber(tutorial.views)} views
            </span>
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Heart className="w-3.5 h-3.5 text-rose-400 fill-rose-400" />
              {formatCompactNumber(displayLikes)}
            </span>
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              {tutorial.publishedDate}
            </span>
          </div>

          {tutorial.tags.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {tutorial.tags.map((tag) => (
                <span
                  key={tag}
                  className="px-3 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/15 border border-amber-400/35 text-amber-300"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Main 2-Column Content */}
      <div className="bg-slate-50/70 dark:bg-slate-950 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left column: Clean Embedded Player & Structured Sections */}
          <div className="lg:col-span-8 space-y-6">
            <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-black shadow-lg">
              <div className="aspect-video w-full">
                {embedUrl ? (
                  <iframe
                    src={embedUrl}
                    title={tutorial.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    referrerPolicy="strict-origin-when-cross-origin"
                    allowFullScreen
                    className="w-full h-full border-0"
                  />
                ) : videoEmbed.provider === 'direct' && normalizedVideoUrl ? (
                  <video
                    src={normalizedVideoUrl}
                    poster={tutorial.thumbnailUrl}
                    controls
                    playsInline
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center gap-2 p-6 text-center text-white">
                    <p className="text-sm font-semibold">
                      This video URL cannot be embedded directly inside the player.
                    </p>
                  </div>
                )}
              </div>
              <div className="bg-[#0B1120] px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-slate-300 border-t border-slate-800">
                <span>Focused Video Tutorial · {tutorial.category}</span>
                <button
                  type="button"
                  onClick={() => setLiked((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg font-semibold transition-colors ${
                    liked
                      ? 'bg-rose-500/20 text-rose-300 border border-rose-400/40'
                      : 'bg-white/10 text-slate-200 hover:bg-white/15'
                  }`}
                >
                  <Heart className={`w-3.5 h-3.5 ${liked ? 'fill-current text-rose-400' : ''}`} />
                  <span>{formatCompactNumber(displayLikes)} Likes</span>
                </button>
              </div>
            </div>

            {/* About This Tutorial Card */}
            <section className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs space-y-3">
              <h2 className="text-lg font-bold text-[#0B1F3A] dark:text-white font-display flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#DC2626]" />
                About This Tutorial
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                {tutorial.description}
              </p>
            </section>

            {/* What You'll Learn Card */}
            {tutorial.keyPoints.length > 0 && (
              <section className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs space-y-4">
                <h2 className="text-lg font-bold text-[#0B1F3A] dark:text-white font-display flex items-center gap-2">
                  <GraduationCap className="w-5 h-5 text-[#DC2626]" />
                  What You&apos;ll Learn
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {tutorial.keyPoints.map((pt, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-2.5 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800 text-xs sm:text-sm text-slate-700 dark:text-slate-300"
                    >
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      <span>{pt}</span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Prerequisites Card */}
            {tutorial.prerequisites.length > 0 && (
              <section className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs space-y-3.5">
                <h2 className="text-lg font-bold text-[#0B1F3A] dark:text-white font-display flex items-center gap-2">
                  <ListChecks className="w-5 h-5 text-[#DC2626]" />
                  Prerequisites
                </h2>
                <ul className="space-y-2">
                  {tutorial.prerequisites.map((req, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 px-4 py-3 rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800 text-xs sm:text-sm text-slate-700 dark:text-slate-300"
                    >
                      <ChevronRight className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />
                      <span>{req}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Resources & Tools Card */}
            {tutorial.resources.length > 0 && (
              <section className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs space-y-4">
                <h2 className="text-lg font-bold text-[#0B1F3A] dark:text-white font-display flex items-center gap-2">
                  <Layers className="w-5 h-5 text-[#DC2626]" />
                  Resources &amp; Tools
                </h2>
                <div className="space-y-2.5">
                  {tutorial.resources.map((res, idx) => (
                    <a
                      key={idx}
                      href={res.url || '#'}
                      target={res.url ? '_blank' : undefined}
                      rel="noopener noreferrer"
                      className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 hover:border-[#1D4ED8] flex items-center justify-between gap-3 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <ResourceIcon type={res.type} />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#0B1F3A] dark:text-white truncate">
                            {res.title}
                          </p>
                          <p className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            {res.type}
                          </p>
                        </div>
                      </div>
                      <ExternalLink className="w-4 h-4 text-slate-400 shrink-0" />
                    </a>
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* Right Sticky Sidebar */}
          <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-24">
            {/* Warm Dark-Gold Pricing Card — Reference Image 1 */}
            <div className="p-6 rounded-2xl bg-gradient-to-br from-[#231B0B] via-[#181611] to-[#0F172A] text-white border border-amber-500/35 shadow-xl space-y-5">
              <div className="flex items-baseline gap-2.5 tabular-nums">
                <span className="text-3xl font-extrabold text-amber-400 font-display">
                  {formatINR(tutorial.price)}
                </span>
                <span className="text-xs text-slate-400 font-medium">One-time access</span>
              </div>

              <ul className="space-y-2.5 text-xs text-slate-200">
                <li className="flex items-center gap-2.5">
                  <InfinityIcon className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>Lifetime access</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Award className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>Certificate of completion</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Smartphone className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>Access on mobile &amp; desktop</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <FileText className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>
                    {tutorial.resources.length} downloadable resource
                    {tutorial.resources.length === 1 ? '' : 's'}
                  </span>
                </li>
              </ul>

              <div className="space-y-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleBuyNow}
                  className="w-full py-3 px-4 rounded-xl text-sm font-bold bg-amber-400 hover:bg-amber-300 text-[#0B1120] transition-colors shadow-sm"
                >
                  Buy Tutorial Access
                </button>
                <button
                  type="button"
                  onClick={handleAddToCart}
                  className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold border border-white/20 text-white hover:bg-white/10 transition-colors inline-flex items-center justify-center gap-2"
                >
                  <ShoppingCart className="w-4 h-4 text-amber-300" />
                  Add to Cart
                </button>
              </div>
            </div>

            {/* Mentor Profile Card with 3-Stat Box */}
            <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs space-y-4">
              <div className="flex items-center gap-3.5">
                {tutorial.mentorAvatarUrl ? (
                  <img
                    src={tutorial.mentorAvatarUrl}
                    alt={tutorial.mentorName}
                    referrerPolicy="no-referrer"
                    className="w-14 h-14 rounded-full object-cover border-2 border-amber-400/50 shrink-0"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
                    <User className="w-6 h-6 text-slate-400" />
                  </div>
                )}
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-[#0B1F3A] dark:text-white font-display flex items-center gap-1.5 truncate">
                    <span className="truncate">{tutorial.mentorName}</span>
                    <CheckCircle2 className="w-4 h-4 text-[#1D4ED8] shrink-0" />
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {tutorial.mentorRole}
                  </p>
                </div>
              </div>

              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {tutorial.mentorBio}
              </p>

              <div className="grid grid-cols-3 divide-x divide-amber-200/70 dark:divide-amber-900/40 rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-900/40 py-3 text-center tabular-nums">
                <div className="px-2">
                  <p className="text-sm font-extrabold text-[#B45309] dark:text-amber-300">
                    {formatCompactNumber(tutorial.views)}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Views</p>
                </div>
                <div className="px-2">
                  <p className="text-sm font-extrabold text-[#B45309] dark:text-amber-300">
                    {formatCompactNumber(displayLikes)}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Likes</p>
                </div>
                <div className="px-2">
                  <p className="text-sm font-extrabold text-[#B45309] dark:text-amber-300">
                    {formatCompactNumber(mentorTutorialCount)}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Tutorials</p>
                </div>
              </div>
            </div>

            {/* Tags Card */}
            {tutorial.tags.length > 0 && (
              <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-amber-600" />
                  Tags
                </h3>
                <div className="flex flex-wrap gap-2">
                  {tutorial.tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-3 py-1 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </aside>
        </div>

        {/* Related Tutorials Section — Reference Image 1 ("More from <Category>") */}
        {relatedTutorials.length > 0 && (
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14">
            <div className="space-y-6">
              <h2 className="text-2xl font-extrabold text-[#0B1F3A] dark:text-white font-display">
                More from{' '}
                <span className="text-[#DC2626] dark:text-amber-400">{tutorial.category}</span>
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {relatedTutorials.map((rel) => (
                  <Link
                    key={rel.tutorialId}
                    to={`/tutorials/${rel.slug || rel.tutorialId}`}
                    className="group bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 flex flex-col"
                  >
                    <div className="aspect-[16/9] bg-slate-100 dark:bg-slate-800 relative overflow-hidden">
                      {rel.thumbnailUrl ? (
                        <img
                          src={rel.thumbnailUrl}
                          alt={rel.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full bg-[#0B1F3A]" />
                      )}
                      <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded bg-[#0B1120]/85 text-white text-[11px] font-mono tabular-nums inline-flex items-center gap-1">
                        <Clock className="w-3 h-3 text-amber-300" />
                        {rel.duration}
                      </span>
                    </div>
                    <div className="p-4 space-y-2.5 flex-1 flex flex-col">
                      <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
                        {rel.mentorAvatarUrl ? (
                          <img
                            src={rel.mentorAvatarUrl}
                            alt={rel.mentorName}
                            referrerPolicy="no-referrer"
                            className="w-6 h-6 rounded-full object-cover border border-slate-200 dark:border-slate-700"
                          />
                        ) : (
                          <User className="w-4 h-4 text-slate-400" />
                        )}
                        <span className="font-medium truncate">{rel.mentorName}</span>
                      </div>
                      <h3 className="text-sm font-bold text-[#0B1F3A] dark:text-white leading-snug line-clamp-2 group-hover:text-[#1D4ED8] dark:group-hover:text-blue-400 transition-colors font-display">
                        {rel.title}
                      </h3>
                      <div className="mt-auto pt-1 flex items-center gap-4 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <Eye className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                          {formatCompactNumber(rel.views)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
                          {formatCompactNumber(rel.likes)}
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}
      </div>
    </PublicLayout>
  );
}
