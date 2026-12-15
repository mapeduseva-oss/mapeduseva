import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Code2,
  ExternalLink,
  Eye,
  FileText,
  Globe,
  Heart,
  Share2,
  ShoppingCart,
  User,
  Wrench,
} from 'lucide-react';
import { PublicLayout } from '../../components/PublicLayout';
import { SeoHead } from '../../components/SeoHead';
import { useCart } from '../../contexts/CartContext';
import { useSettings } from '../../contexts/SettingsContext';
import { BRAND_PARENT_UNIT, DEMO_TUTORIALS } from '../../data/demoSeedData';
import { getTutorialByIdOrSlug, logUserActivity } from '../../services/firestoreService';
import { useAuth } from '../../contexts/AuthContext';
import { formatINR } from '../../services/paymentService';
import { getVideoEmbedInfo, normalizeVideoInputUrl } from '../../utils/videoUrl';
import type { TutorialItem, TutorialResource } from '../../types/academy';

function ResourceIcon({ type }: { type: TutorialResource['type'] }) {
  if (type === 'github') return <Code2 className="w-4 h-4 text-[#1D4ED8]" />;
  if (type === 'tool') return <Wrench className="w-4 h-4 text-amber-600" />;
  if (type === 'article') return <Globe className="w-4 h-4 text-emerald-600" />;
  return <FileText className="w-4 h-4 text-[#1D4ED8]" />;
}

export function TutorialDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { firebaseUser } = useAuth();
  const { settings } = useSettings();
  const { addTutorialToCart } = useCart();
  const navigate = useNavigate();

  const [tutorial, setTutorial] = useState<TutorialItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [liked, setLiked] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    getTutorialByIdOrSlug(id)
      .then((live) => {
        if (live) {
          setTutorial(live);
        } else {
          const demoMatch = DEMO_TUTORIALS.find((t) => t.tutorialId === id || t.slug === id);
          setTutorial((demoMatch as TutorialItem) || null);
        }
      })
      .catch(() => {
        const demoMatch = DEMO_TUTORIALS.find((t) => t.tutorialId === id || t.slug === id);
        setTutorial((demoMatch as TutorialItem) || null);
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
  const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedTitle = encodeURIComponent(`${tutorial.title} — ${settings.siteName}`);

  const handleAddToCart = async () => {
    await addTutorialToCart(tutorial);
  };

  const handleBuyNow = async () => {
    await addTutorialToCart(tutorial);
    navigate('/checkout');
  };

  return (
    <PublicLayout>
      <SeoHead
        title={`${tutorial.title} | ${settings.siteName}`}
        description={tutorial.description}
        image={tutorial.thumbnailUrl}
        imageAlt={tutorial.title}
        canonicalPath={`/tutorials/${tutorial.slug || tutorial.tutorialId}`}
      />

      <section className="bg-[#0B1F3A] text-white border-b border-amber-500/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-4">
          <Link
            to="/tutorials"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300 hover:text-amber-200"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            All Tutor Materials
          </Link>

          <div className="space-y-2 max-w-4xl">
            <p className="text-xs font-semibold text-amber-300">
              {tutorial.category} · {settings.siteName} ({BRAND_PARENT_UNIT})
            </p>
            <h1 className="text-2xl sm:text-4xl font-bold font-display text-balance">
              {tutorial.title}
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              {tutorial.description}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs text-slate-300 pt-1">
            <span className="inline-flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-amber-300" />
              {tutorial.mentorName}
            </span>
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Clock className="w-3.5 h-3.5 text-blue-300" />
              {tutorial.duration}
            </span>
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Calendar className="w-3.5 h-3.5 text-blue-300" />
              {tutorial.publishedDate}
            </span>
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Eye className="w-3.5 h-3.5 text-blue-300" />
              {tutorial.views.toLocaleString('en-IN')} views
            </span>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Left column: Video Player & Curriculum breakdown */}
        <div className="lg:col-span-8 space-y-8">
          <div className="space-y-2">
            <div className="aspect-video w-full rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-black shadow-lg">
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
                <div className="w-full h-full flex flex-col items-center justify-center gap-3 p-6 text-center text-white">
                  <p className="text-sm font-semibold">
                    This video URL cannot be embedded directly inside the player.
                  </p>
                  {normalizedVideoUrl && (
                    <a
                      href={normalizedVideoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-400 text-[#0B1F3A] text-xs font-bold hover:bg-amber-300"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Watch Video Externally
                    </a>
                  )}
                </div>
              )}
            </div>
            {normalizedVideoUrl && (
              <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 px-1">
                <span>Source: {videoEmbed.label}</span>
                <a
                  href={normalizedVideoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[#1D4ED8] dark:text-blue-400 hover:underline font-medium"
                >
                  Open original video <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-semibold text-[#0B1F3A] dark:text-slate-200">Topics:</span>
              <span>{tutorial.tags.join(' · ')}</span>
            </div>

            <button
              type="button"
              onClick={() => setLiked((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                liked
                  ? 'border-rose-300 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${liked ? 'fill-current text-rose-600' : ''}`} />
              <span>{(tutorial.likes + (liked ? 1 : 0)).toLocaleString('en-IN')} Likes</span>
            </button>
          </div>

          {tutorial.keyPoints.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xl font-bold text-[#0B1F3A] dark:text-white font-display">
                Key Learning Takeaways
              </h2>
              <ul className="space-y-2.5">
                {tutorial.keyPoints.map((pt, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {tutorial.prerequisites.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xl font-bold text-[#0B1F3A] dark:text-white font-display">
                Prerequisites
              </h2>
              <ul className="space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
                {tutorial.prerequisites.map((req, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-amber-600 font-bold">·</span>
                    <span>{req}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {tutorial.resources.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xl font-bold text-[#0B1F3A] dark:text-white font-display">
                Companion Resources &amp; Handouts
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {tutorial.resources.map((res, idx) => (
                  <a
                    key={idx}
                    href={res.url || '#'}
                    target={res.url ? '_blank' : undefined}
                    rel="noopener noreferrer"
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 hover:border-[#1D4ED8] flex items-center justify-between gap-3 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <ResourceIcon type={res.type} />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#0B1F3A] dark:text-white truncate">
                          {res.title}
                        </p>
                        <p className="text-[11px] uppercase tracking-wider text-slate-500">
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

          {/* Mentor Bio Card */}
          <section className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 flex flex-col sm:flex-row items-start gap-4">
            {tutorial.mentorAvatarUrl && (
              <img
                src={tutorial.mentorAvatarUrl}
                alt={tutorial.mentorName}
                referrerPolicy="no-referrer"
                className="w-16 h-16 rounded-full object-cover border border-amber-400/60 shrink-0"
              />
            )}
            <div className="space-y-1">
              <p className="text-xs font-semibold text-[#1D4ED8] dark:text-blue-400">
                Tutorial Mentor
              </p>
              <h3 className="text-lg font-bold text-[#0B1F3A] dark:text-white font-display flex items-center gap-1.5">
                {tutorial.mentorName}
                <CheckCircle2 className="w-4 h-4 text-[#1D4ED8]" />
              </h3>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {tutorial.mentorRole}
              </p>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed pt-1">
                {tutorial.mentorBio}
              </p>
            </div>
          </section>
        </div>

        {/* Right Sidebar: Purchase & Share */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="sticky top-24 space-y-6">
            <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-5">
              <div>
                <p className="text-xs uppercase tracking-wider text-slate-400 font-semibold">
                  Lifetime Single-Session Access
                </p>
                <p className="text-3xl font-extrabold text-[#0B1F3A] dark:text-white mt-1 tabular-nums">
                  {tutorial.price === 0 ? (
                    <span className="text-emerald-700 dark:text-emerald-400">Free</span>
                  ) : (
                    formatINR(tutorial.price)
                  )}
                </p>
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={handleBuyNow}
                  className="w-full py-3 px-4 rounded-xl text-sm font-semibold bg-[#1D4ED8] text-white hover:bg-[#1E40AF] transition-colors"
                >
                  {tutorial.price === 0 ? 'Enroll Free Now' : 'Buy Tutorial Access'}
                </button>
                <button
                  type="button"
                  onClick={handleAddToCart}
                  className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold border border-slate-300 dark:border-slate-700 text-[#0B1F3A] dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors inline-flex items-center justify-center gap-2"
                >
                  <ShoppingCart className="w-4 h-4" />
                  Add to Cart
                </button>
              </div>

              <ul className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2 text-xs text-slate-600 dark:text-slate-300">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  Full HD recorded session ({tutorial.duration})
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  {tutorial.resources.length} downloadable companion resource(s)
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  GST invoice available on checkout
                </li>
              </ul>
            </div>

            <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 space-y-3">
              <p className="text-xs font-bold text-[#0B1F3A] dark:text-white flex items-center gap-1.5">
                <Share2 className="w-3.5 h-3.5 text-[#1D4ED8]" />
                Share Tutorial
              </p>
              <div className="grid grid-cols-2 gap-2 text-xs font-semibold">
                <a
                  href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-center hover:border-[#1D4ED8]"
                >
                  LinkedIn
                </a>
                <a
                  href={`https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-center hover:border-[#1D4ED8]"
                >
                  X (Twitter)
                </a>
                <a
                  href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-center hover:border-[#1D4ED8]"
                >
                  Facebook
                </a>
                <a
                  href={`https://wa.me/?text=${encodedTitle}%20${encodedUrl}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-center hover:border-[#1D4ED8]"
                >
                  WhatsApp
                </a>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </PublicLayout>
  );
}
