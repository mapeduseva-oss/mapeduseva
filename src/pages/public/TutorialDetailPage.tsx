import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlignLeft,
  ArrowLeft,
  Award,
  BadgeCheck,
  BookOpen,
  Briefcase,
  Calendar,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Code2,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Globe,
  GraduationCap,
  Heart,
  Infinity as InfinityIcon,
  Layers,
  Link2,
  ListChecks,
  Share2,
  ShieldCheck,
  ShoppingCart,
  Smartphone,
  Sparkles,
  Tag,
  User,
  Wrench,
} from 'lucide-react';
import { PublicLayout } from '../../components/PublicLayout';
import { SeoHead } from '../../components/SeoHead';
import { useAuth } from '../../contexts/AuthContext';
import { useCart } from '../../contexts/CartContext';
import { useSettings } from '../../contexts/SettingsContext';
import { DEMO_TUTORIALS } from '../../data/demoSeedData';
import {
  logUserActivity,
  subscribeAllTutorials,
  subscribePublishedTutorials,
} from '../../services/firestoreService';
import { formatINR } from '../../services/paymentService';
import { formatCompactNumber } from '../../utils/numberFormat';
import { getVideoEmbedInfo, normalizeVideoInputUrl } from '../../utils/videoUrl';
import {
  getResourceDisplaySubtitle,
  getSafeColor,
  hexToRgba,
  isSafeHttpUrl,
  resolveHeroConfig,
  resolvePriceCardConfig,
  resolveSectionSettings,
  resolveShareConfig,
} from '../../utils/tutorialDefaults';
import type {
  TutorialCustomSegment,
  TutorialCustomSegmentIcon,
  TutorialItem,
  TutorialPriceFeatureIcon,
  TutorialResource,
  TutorialShareChannel,
} from '../../types/academy';

function SolidGreenCheck() {
  return (
    <span className="w-4 h-4 rounded-full bg-[#16A34A] text-white flex items-center justify-center shrink-0 mt-0.5">
      <Check className="w-2.5 h-2.5 stroke-[3]" />
    </span>
  );
}

function ResourceBadgeIcon({ type }: { type: TutorialResource['type'] | 'doc' | 'code' | 'link' | 'check' }) {
  if (type === 'tool') {
    return (
      <div className="w-10 h-10 rounded-xl bg-[#FFF3DF] dark:bg-amber-950/60 text-[#EA580C] dark:text-amber-400 flex items-center justify-center shrink-0">
        <Wrench className="w-4 h-4" />
      </div>
    );
  }
  if (type === 'github' || type === 'code') {
    return (
      <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center shrink-0">
        <Code2 className="w-4 h-4" />
      </div>
    );
  }
  if (type === 'article' || type === 'link') {
    return (
      <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
        <Globe className="w-4 h-4" />
      </div>
    );
  }
  if (type === 'check') {
    return (
      <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
        <CheckCircle2 className="w-4 h-4" />
      </div>
    );
  }
  return (
    <div className="w-10 h-10 rounded-xl bg-[#E8F2FF] dark:bg-blue-950/60 text-[#1D4ED8] dark:text-blue-400 flex items-center justify-center shrink-0">
      <FileText className="w-4 h-4" />
    </div>
  );
}

function PriceFeatureIcon({ icon, color }: { icon: TutorialPriceFeatureIcon; color: string }) {
  const props = { className: 'w-4 h-4 shrink-0', style: { color } };
  switch (icon) {
    case 'award':
      return <Award {...props} />;
    case 'smartphone':
      return <Smartphone {...props} />;
    case 'download':
      return <Download {...props} />;
    case 'clock':
      return <Clock {...props} />;
    case 'check':
      return <CheckCircle2 {...props} />;
    case 'shield':
      return <ShieldCheck {...props} />;
    case 'sparkles':
      return <Sparkles {...props} />;
    default:
      return <InfinityIcon {...props} />;
  }
}

function SegmentHeaderIcon({ icon }: { icon?: TutorialCustomSegmentIcon }) {
  const cls = 'w-5 h-5 text-[#B91C1C] dark:text-rose-400 shrink-0';
  switch (icon) {
    case 'graduation':
      return <GraduationCap className={cls} />;
    case 'wrench':
      return <Briefcase className={cls} />;
    case 'book':
      return <BookOpen className={cls} />;
    case 'list':
      return <ListChecks className={cls} />;
    case 'sparkles':
      return <Sparkles className={cls} />;
    case 'tag':
      return <Tag className={cls} />;
    case 'award':
      return <Award className={cls} />;
    case 'share':
      return <Share2 className={cls} />;
    default:
      return <Layers className={cls} />;
  }
}

function ShareBrandGlyph({ channel }: { channel: TutorialShareChannel }) {
  if (channel === 'facebook') {
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
        <path d="M13.5 21v-8.2h2.75l.41-3.2H13.5V7.56c0-.93.26-1.56 1.59-1.56h1.7V3.14c-.29-.04-1.3-.14-2.48-.14-2.45 0-4.13 1.5-4.13 4.24v2.36H7.4v3.2h2.78V21h3.32z" />
      </svg>
    );
  }
  if (channel === 'twitter') {
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
        <path d="M22.46 6c-.77.35-1.6.58-2.46.69a4.3 4.3 0 001.88-2.37 8.59 8.59 0 01-2.72 1.04 4.28 4.28 0 00-7.29 3.9A12.14 12.14 0 013.06 4.8a4.28 4.28 0 001.32 5.71 4.24 4.24 0 01-1.94-.54v.05a4.28 4.28 0 003.43 4.2 4.3 4.3 0 01-1.93.07 4.29 4.29 0 004 2.97A8.59 8.59 0 012 19.1a12.11 12.11 0 006.56 1.92c7.88 0 12.2-6.53 12.2-12.2l-.01-.56A8.7 8.7 0 0022.46 6z" />
      </svg>
    );
  }
  if (channel === 'linkedin') {
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
        <path d="M6.94 8.5H3.56V19.5H6.94V8.5ZM5.25 3.5C4.14 3.5 3.25 4.39 3.25 5.5C3.25 6.6 4.14 7.5 5.25 7.5C6.35 7.5 7.25 6.6 7.25 5.5C7.25 4.39 6.35 3.5 5.25 3.5ZM20.44 13.02C20.44 9.88 18.76 8.22 16.06 8.22C14.28 8.22 13.34 9.2 12.88 9.94V8.5H9.5C9.54 9.48 9.5 19.5 9.5 19.5H12.88V13.36C12.88 13.02 12.91 12.69 13.01 12.45C13.28 11.78 13.9 11.09 14.94 11.09C16.31 11.09 16.95 12.13 16.95 13.66V19.5H20.33V13.02H20.44Z" />
      </svg>
    );
  }
  if (channel === 'whatsapp') {
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
        <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38a9.9 9.9 0 004.79 1.22h.01c5.46 0 9.91-4.45 9.91-9.91C21.96 6.45 17.5 2 12.04 2zm5.79 14.13c-.24.68-1.42 1.3-1.95 1.38-.5.08-1.13.11-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.18-4.94-4.37-.15-.19-1.18-1.57-1.18-2.99 0-1.42.74-2.12 1.01-2.41.26-.29.58-.36.77-.36.19 0 .39 0 .56.01.18.01.42-.07.66.5.24.58.82 2 .89 2.15.07.14.12.31.02.5-.1.19-.15.31-.29.48-.15.17-.31.37-.44.5-.15.15-.3.31-.13.6.17.29.76 1.25 1.63 2.02 1.12 1 2.07 1.31 2.36 1.46.29.15.46.12.63-.07.17-.19.72-.84.91-1.13.19-.29.39-.24.65-.15.27.1 1.69.8 1.98.94.29.15.48.22.55.34.07.12.07.7-.17 1.38z" />
      </svg>
    );
  }
  if (channel === 'telegram') {
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
        <path d="M21.8 4.4L18.6 19.6c-.2 1-.9 1.3-1.8.8l-4.9-3.6-2.4 2.3c-.3.3-.5.5-1 .5l.4-5 9.1-8.2c.4-.4-.1-.6-.6-.2l-11.2 7.1-4.8-1.5c-1-.3-1.1-1 .2-1.5L20.4 3c.9-.3 1.7.2 1.4 1.4z" />
      </svg>
    );
  }
  return <Copy className="w-4 h-4" />;
}

function CustomSegmentCard({
  segment,
  isSidebar,
}: {
  segment: TutorialCustomSegment;
  isSidebar?: boolean;
}) {
  if (!segment.enabled) return null;
  const items = (segment.items || []).filter((it) => it.title && it.title.trim());

  return (
    <section
      className={`${
        isSidebar ? 'p-5' : 'p-6'
      } rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-4`}
    >
      <h2
        className={`${
          isSidebar ? 'text-base' : 'text-lg'
        } font-bold text-[#0B1F3A] dark:text-white font-display flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800`}
      >
        <SegmentHeaderIcon icon={segment.icon} />
        <span>{segment.title}</span>
      </h2>

      {segment.style === 'text' && segment.body && (
        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
          {segment.body}
        </p>
      )}

      {segment.style === 'checklist' && items.length > 0 && (
        <div
          className={`grid ${
            isSidebar ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'
          } gap-3`}
        >
          {items.map((item) => (
            <div
              key={item.id}
              className="flex items-start gap-2.5 p-3.5 rounded-xl bg-slate-50/90 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 text-xs sm:text-sm text-slate-700 dark:text-slate-300"
            >
              <SolidGreenCheck />
              <span>{item.title}</span>
            </div>
          ))}
        </div>
      )}

      {segment.style === 'bullets' && items.length > 0 && (
        <ul className="space-y-2.5">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex items-start gap-2.5 px-4 py-3 rounded-xl bg-slate-50/90 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 text-xs sm:text-sm text-slate-700 dark:text-slate-300"
            >
              <ChevronRight className="w-4 h-4 text-[#B91C1C] dark:text-rose-400 shrink-0 mt-0.5" />
              <span>{item.title}</span>
            </li>
          ))}
        </ul>
      )}

      {segment.style === 'tags' && items.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {items.map((item) => (
            <span
              key={item.id}
              className="px-3.5 py-1.5 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
            >
              {item.title}
            </span>
          ))}
        </div>
      )}

      {segment.style === 'resources' && items.length > 0 && (
        <div className="space-y-2.5">
          {items.map((item) => {
            const hasUrl = isSafeHttpUrl(item.url);
            const inner = (
              <>
                <div className="flex items-center gap-3.5 min-w-0">
                  <ResourceBadgeIcon type={item.iconType || 'doc'} />
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#0B1F3A] dark:text-white truncate">
                      {item.title}
                    </p>
                    {item.subtitle && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {item.subtitle}
                      </p>
                    )}
                  </div>
                </div>
                {hasUrl && <ExternalLink className="w-4 h-4 text-slate-400 shrink-0" />}
              </>
            );
            return hasUrl ? (
              <a
                key={item.id}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-800/40 hover:border-[#1D4ED8] flex items-center justify-between gap-3 transition-colors"
              >
                {inner}
              </a>
            ) : (
              <div
                key={item.id}
                className="p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-800/40 flex items-center justify-between gap-3"
              >
                {inner}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export function TutorialDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { firebaseUser, isStaff } = useAuth();
  const { settings } = useSettings();
  const { addTutorialToCart } = useCart();
  const navigate = useNavigate();

  const [tutorial, setTutorial] = useState<TutorialItem | null>(null);
  const [allTutorials, setAllTutorials] = useState<TutorialItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [liked, setLiked] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (!id) return;
    const decodedKey = (() => {
      try {
        return decodeURIComponent(id).trim();
      } catch {
        return id.trim();
      }
    })();

    setLoading(true);
    setLiked(false);
    setCopiedLink(false);

    const handleList = (list: TutorialItem[]) => {
      if (list.length > 0) {
        const publishedPool = list.filter((t) => t.published !== false);
        setAllTutorials(publishedPool.length > 0 ? publishedPool : list);
        const exactMatch = list.find(
          (t) => t.slug === decodedKey || t.tutorialId === decodedKey
        );
        if (exactMatch) {
          setTutorial(exactMatch);
        } else {
          const demoMatch = DEMO_TUTORIALS.find(
            (t) => t.tutorialId === decodedKey || t.slug === decodedKey
          );
          setTutorial((demoMatch as TutorialItem) || null);
        }
      } else {
        const demoPool = DEMO_TUTORIALS as TutorialItem[];
        setAllTutorials(demoPool);
        const demoMatch = demoPool.find(
          (t) => t.tutorialId === decodedKey || t.slug === decodedKey
        );
        setTutorial(demoMatch || null);
      }
      setLoading(false);
    };

    const handleErr = () => {
      const demoPool = DEMO_TUTORIALS as TutorialItem[];
      setAllTutorials(demoPool);
      const demoMatch = demoPool.find(
        (t) => t.tutorialId === decodedKey || t.slug === decodedKey
      );
      setTutorial(demoMatch || null);
      setLoading(false);
    };

    let innerUnsub: (() => void) | null = null;
    const primaryUnsub = isStaff
      ? subscribeAllTutorials(handleList, () => {
          innerUnsub = subscribePublishedTutorials(handleList, handleErr);
        })
      : subscribePublishedTutorials(handleList, handleErr);

    return () => {
      primaryUnsub();
      if (innerUnsub) innerUnsub();
    };
  }, [id, isStaff]);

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

  const hero = resolveHeroConfig(tutorial);
  const priceCfg = resolvePriceCardConfig(tutorial);
  const shareCfg = resolveShareConfig(tutorial);
  const sec = resolveSectionSettings(tutorial);

  const normalizedVideoUrl = normalizeVideoInputUrl(tutorial.videoUrl);
  const videoEmbed = getVideoEmbedInfo(normalizedVideoUrl);
  const embedUrl = videoEmbed.embedUrl;

  const heroBgImage = hero.backgroundImageUrl || tutorial.thumbnailUrl;
  const overlayTop = hexToRgba(hero.overlayColor, hero.overlayOpacity);
  const overlayBottom = hexToRgba(hero.overlayColor, Math.min(96, hero.overlayOpacity + 16));

  const displayLikes = tutorial.likes + (liked ? 1 : 0);
  const formattedPrice =
    (priceCfg.customPriceText || '').trim() || formatINR(tutorial.price, { exact: true });

  const shareUrl =
    typeof window !== 'undefined'
      ? window.location.href
      : `/tutorials/${tutorial.slug || tutorial.tutorialId}`;
  const shareText = `${tutorial.title} — ${settings.siteName}`;

  const getChannelHref = (channel: TutorialShareChannel): string => {
    const u = encodeURIComponent(shareUrl);
    const t = encodeURIComponent(shareText);
    switch (channel) {
      case 'facebook':
        return `https://www.facebook.com/sharer/sharer.php?u=${u}`;
      case 'twitter':
        return `https://twitter.com/intent/tweet?url=${u}&text=${t}`;
      case 'linkedin':
        return `https://www.linkedin.com/sharing/share-offsite/?url=${u}`;
      case 'whatsapp':
        return `https://wa.me/?text=${encodeURIComponent(`${shareText} ${shareUrl}`)}`;
      case 'telegram':
        return `https://t.me/share/url?url=${u}&text=${t}`;
      default:
        return '#';
    }
  };

  const getChannelBg = (channel: TutorialShareChannel): string => {
    switch (channel) {
      case 'facebook':
        return '#1877F2';
      case 'twitter':
        return '#1DA1F2';
      case 'linkedin':
        return '#0A66C2';
      case 'whatsapp':
        return '#25D366';
      case 'telegram':
        return '#229ED9';
      default:
        return '#475569';
    }
  };

  const getChannelTitle = (channel: TutorialShareChannel): string => {
    switch (channel) {
      case 'facebook':
        return 'Share on Facebook';
      case 'twitter':
        return 'Share on Twitter';
      case 'linkedin':
        return 'Share on LinkedIn';
      case 'whatsapp':
        return 'Share on WhatsApp';
      case 'telegram':
        return 'Share on Telegram';
      default:
        return copiedLink ? 'Link copied!' : 'Copy link';
    }
  };

  const handleCopyShareLink = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      }
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setCopiedLink(false);
    }
  };

  const handlePrimaryCta = async () => {
    if (priceCfg.buttonEnabled === false) return;
    if (priceCfg.buttonAction === 'link' && isSafeHttpUrl(priceCfg.buttonUrl)) {
      const link = document.createElement('a');
      link.href = priceCfg.buttonUrl;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.click();
      return;
    }
    if (priceCfg.buttonAction === 'cart') {
      await addTutorialToCart(tutorial);
      return;
    }
    await addTutorialToCart(tutorial);
    navigate('/checkout');
  };

  const leftCustomSegments = (tutorial.customSegments || []).filter(
    (seg) => seg.enabled && seg.placement !== 'right'
  );
  const rightCustomSegments = (tutorial.customSegments || []).filter(
    (seg) => seg.enabled && seg.placement === 'right'
  );

  const footerLeftLabel =
    (sec.videoFooterLeft || '').trim() ||
    (videoEmbed.provider === 'youtube'
      ? 'Free YouTube Tutorial'
      : videoEmbed.provider === 'vimeo'
      ? 'Vimeo Video Tutorial'
      : `Focused Video Tutorial · ${tutorial.category}`);

  const footerRightLabel =
    (sec.videoFooterRightLabel || '').trim() ||
    (videoEmbed.provider === 'youtube' ? 'Open on YouTube' : 'Open Video');

  return (
    <PublicLayout>
      <SeoHead
        title={`${tutorial.title} | ${settings.siteName}`}
        description={tutorial.description}
        image={tutorial.thumbnailUrl}
        imageAlt={tutorial.title}
        canonicalPath={`/tutorials/${tutorial.slug || tutorial.tutorialId}`}
      />

      {/* Full-Bleed or Boxed Customizable Hero Banner — Reference Images 6 & 7 */}
      {(() => {
        const isBoxed = hero.bannerMaxWidthPx > 0;
        const hasFixedRatio = Boolean(hero.bannerAspectRatio && hero.bannerAspectRatio !== 'auto');
        const ratioCss = hasFixedRatio ? hero.bannerAspectRatio.replace('/', ' / ') : undefined;
        const heroHeight = Math.min(760, Math.max(180, hero.bannerHeightPx || 360));
        const heroPadY = Math.min(160, Math.max(16, hero.bannerPaddingY || 56));
        const heroRadius = Math.min(40, Math.max(0, hero.bannerBorderRadiusPx || 0));
        const heroFitClass =
          hero.backgroundImageFit === 'contain'
            ? 'object-contain'
            : hero.backgroundImageFit === 'auto'
            ? 'object-scale-down'
            : 'object-cover';
        const heroJustifyClass =
          hero.contentVerticalAlign === 'top'
            ? 'justify-start'
            : hero.contentVerticalAlign === 'center'
            ? 'justify-center'
            : 'justify-end';

        return (
          <div className={isBoxed ? 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6' : ''}>
            <section
              className={`relative overflow-hidden flex flex-col ${heroJustifyClass}`}
              style={{
                backgroundColor: getSafeColor(hero.backgroundColor, '#1E293B'),
                maxWidth: isBoxed ? `min(100%, ${hero.bannerMaxWidthPx}px)` : undefined,
                marginLeft: isBoxed ? 'auto' : undefined,
                marginRight: isBoxed ? 'auto' : undefined,
                minHeight: hasFixedRatio ? undefined : `${heroHeight}px`,
                aspectRatio: ratioCss,
                borderRadius: heroRadius > 0 ? `${heroRadius}px` : undefined,
              }}
            >
              {heroBgImage && (
                <img
                  src={heroBgImage}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className={`absolute inset-0 w-full h-full pointer-events-none select-none ${heroFitClass}`}
                  style={{ objectPosition: hero.backgroundImagePosition || 'center center' }}
                />
              )}
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background: `linear-gradient(to top, ${overlayBottom} 0%, ${overlayTop} 60%, ${overlayTop} 100%)`,
                }}
              />

              <div
                className="relative w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4"
                style={{
                  paddingTop: `${heroPadY}px`,
                  paddingBottom: `${heroPadY}px`,
                }}
              >
          <div className="flex flex-wrap items-center gap-3">
            {hero.showBackButton && (
              <Link
                to="/tutorials"
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold bg-white/15 hover:bg-white/25 text-white border border-white/25 backdrop-blur-xs transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                {hero.backButtonLabel || 'Back'}
              </Link>
            )}
            <span
              className="px-3.5 py-1.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider shadow-xs"
              style={{
                backgroundColor: getSafeColor(hero.categoryBadgeBg, '#DC2626'),
                color: getSafeColor(hero.categoryBadgeColor, '#FFFFFF'),
              }}
            >
              {tutorial.category}
            </span>
          </div>

          <h1
            className="font-extrabold font-display leading-tight text-balance max-w-5xl tracking-tight"
            style={{
              color: getSafeColor(hero.titleColor, '#FFFFFF'),
              fontSize: `clamp(1.6rem, 3.2vw, ${Math.min(64, Math.max(20, hero.titleFontSizePx))}px)`,
            }}
          >
            {tutorial.title}
          </h1>

          {hero.showStatsInHero && (
            <div
              className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-sm pt-1"
              style={{ color: getSafeColor(hero.metaColor, '#E2E8F0') }}
            >
              <span className="inline-flex items-center gap-2 font-medium">
                {tutorial.mentorAvatarUrl ? (
                  <img
                    src={tutorial.mentorAvatarUrl}
                    alt={tutorial.mentorName}
                    referrerPolicy="no-referrer"
                    className="w-6 h-6 rounded-full object-cover border border-white/40"
                  />
                ) : (
                  <User className="w-4 h-4" />
                )}
                {tutorial.mentorName}
              </span>
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Clock className="w-3.5 h-3.5 opacity-85" />
                {tutorial.duration}
              </span>
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Eye className="w-3.5 h-3.5 opacity-85" />
                {tutorial.views.toLocaleString('en-IN')} views
              </span>
              <button
                type="button"
                onClick={() => setLiked((prev) => !prev)}
                className="inline-flex items-center gap-1.5 tabular-nums hover:opacity-100 opacity-95 transition-opacity"
                aria-label="Like tutorial"
              >
                <Heart
                  className={`w-3.5 h-3.5 ${
                    liked ? 'text-rose-400 fill-rose-400' : 'fill-current'
                  }`}
                />
                {displayLikes.toLocaleString('en-IN')}
              </button>
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Calendar className="w-3.5 h-3.5 opacity-85" />
                {tutorial.publishedDate}
              </span>
            </div>
          )}

          {hero.showTagsInHero && tutorial.tags.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-2">
              {tutorial.tags.map((tag) => (
                <span
                  key={tag}
                  className="px-3.5 py-1 rounded-full text-xs font-semibold border"
                  style={{
                    backgroundColor: getSafeColor(hero.tagBg, '#4E3A0D'),
                    color: getSafeColor(hero.tagColor, '#F5D061'),
                    borderColor: getSafeColor(hero.tagBorderColor, '#9A781A'),
                  }}
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>
            </section>
          </div>
        );
      })()}

      {/* Main 2-Column Body — Reference Image 7 */}
      <div className="bg-[#F5F7FA] dark:bg-slate-950 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          {/* Left Main Column */}
          <div className="lg:col-span-8 space-y-6">
            {/* Embedded Video Player Card */}
            <div className="rounded-2xl overflow-hidden bg-black shadow-md border border-slate-200/80 dark:border-slate-800">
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
              <div className="bg-[#111318] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs border-t border-white/10">
                <span className="inline-flex items-center gap-2 text-slate-300 font-medium">
                  <span className="w-2 h-2 rounded-xs bg-[#DC2626]" />
                  {footerLeftLabel}
                </span>
                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => setLiked((prev) => !prev)}
                    className={`inline-flex items-center gap-1.5 font-semibold transition-colors ${
                      liked ? 'text-rose-400' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <Heart className={`w-3.5 h-3.5 ${liked ? 'fill-current' : ''}`} />
                    <span className="tabular-nums">{formatCompactNumber(displayLikes)}</span>
                  </button>
                  {sec.showOpenExternalLink && normalizedVideoUrl && isSafeHttpUrl(normalizedVideoUrl) && (
                    <a
                      href={normalizedVideoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-[#ECC440] hover:text-amber-300 font-semibold transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      {footerRightLabel}
                    </a>
                  )}
                </div>
              </div>
            </div>

            {/* About This Tutorial Card */}
            {sec.aboutEnabled && (
              <section className="p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-4">
                <h2 className="text-lg font-bold text-[#0B1F3A] dark:text-white font-display flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
                  <AlignLeft className="w-5 h-5 text-[#B91C1C] dark:text-rose-400 shrink-0" />
                  <span>{sec.aboutTitle || 'About This Tutorial'}</span>
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                  {tutorial.description}
                </p>
              </section>
            )}

            {/* 1. What You'll Learn Card — Reference Image 1 */}
            {sec.learnEnabled && tutorial.keyPoints.length > 0 && (
              <section className="p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-4">
                <h2 className="text-lg font-bold text-[#0B1F3A] dark:text-white font-display flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
                  <GraduationCap className="w-5 h-5 text-[#B91C1C] dark:text-rose-400 shrink-0" />
                  <span>{sec.learnTitle || "What You'll Learn"}</span>
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {tutorial.keyPoints.map((pt, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-3 p-4 rounded-xl bg-[#F8F9FB] dark:bg-slate-800/50 text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-snug"
                    >
                      <SolidGreenCheck />
                      <span>{pt}</span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Prerequisites Card — Reference Image 7 */}
            {sec.prerequisitesEnabled && tutorial.prerequisites.length > 0 && (
              <section className="p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-4">
                <h2 className="text-lg font-bold text-[#0B1F3A] dark:text-white font-display flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
                  <ListChecks className="w-5 h-5 text-[#B91C1C] dark:text-rose-400 shrink-0" />
                  <span>{sec.prerequisitesTitle || 'Prerequisites'}</span>
                </h2>
                <ul className="space-y-2.5">
                  {tutorial.prerequisites.map((req, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 px-4 py-3.5 rounded-xl bg-[#F8F9FB] dark:bg-slate-800/40 text-xs sm:text-sm text-slate-700 dark:text-slate-200"
                    >
                      <ChevronRight className="w-4 h-4 text-[#B91C1C] dark:text-rose-400 shrink-0 mt-0.5" />
                      <span>{req}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* 2. Resources & Tools Card — Reference Image 2 */}
            {sec.resourcesEnabled && tutorial.resources.length > 0 && (
              <section className="p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-4">
                <h2 className="text-lg font-bold text-[#0B1F3A] dark:text-white font-display flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
                  <Briefcase className="w-5 h-5 text-[#B91C1C] dark:text-rose-400 shrink-0" />
                  <span>{sec.resourcesTitle || 'Resources & Tools'}</span>
                </h2>
                <div className="space-y-3">
                  {tutorial.resources.map((res, idx) => {
                    const hasUrl = isSafeHttpUrl(res.url);
                    const subtitle = getResourceDisplaySubtitle(res);
                    const content = (
                      <>
                        <div className="flex items-center gap-3.5 min-w-0">
                          <ResourceBadgeIcon type={res.type} />
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-[#0B1F3A] dark:text-white truncate">
                              {res.title}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                              {subtitle}
                            </p>
                          </div>
                        </div>
                        {hasUrl && (
                          <ExternalLink className="w-4 h-4 text-slate-400 shrink-0" />
                        )}
                      </>
                    );

                    return hasUrl ? (
                      <a
                        key={idx}
                        href={res.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-800/30 hover:border-[#1D4ED8] flex items-center justify-between gap-3 transition-colors"
                      >
                        {content}
                      </a>
                    ) : (
                      <div
                        key={idx}
                        className="p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-800/30 flex items-center justify-between gap-3"
                      >
                        {content}
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Dynamic Custom Segments (Left Main Column) */}
            {leftCustomSegments.map((seg) => (
              <CustomSegmentCard key={seg.id} segment={seg} />
            ))}
          </div>

          {/* Right Sticky Sidebar */}
          <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-24">
            {/* 5. Fully Customizable Price Card — Reference Image 5 */}
            {priceCfg.enabled && (
              <div
                className="p-6 rounded-2xl border shadow-xl space-y-5"
                style={{
                  backgroundColor: getSafeColor(priceCfg.backgroundColor, '#1F1704'),
                  borderColor: getSafeColor(priceCfg.borderColor, '#4B390B'),
                }}
              >
                <div className="flex items-baseline gap-2.5 flex-wrap tabular-nums">
                  <span
                    className="text-3xl sm:text-4xl font-extrabold font-display tracking-tight"
                    style={{ color: getSafeColor(priceCfg.priceColor, '#ECC440') }}
                  >
                    {formattedPrice}
                  </span>
                  {priceCfg.subLabel && (
                    <span
                      className="text-xs font-medium"
                      style={{ color: getSafeColor(priceCfg.subLabelColor, '#94A3B8') }}
                    >
                      {priceCfg.subLabel}
                    </span>
                  )}
                </div>

                {priceCfg.features.length > 0 && (
                  <ul
                    className="space-y-3 text-xs sm:text-sm"
                    style={{ color: getSafeColor(priceCfg.textColor, '#F1F5F9') }}
                  >
                    {priceCfg.features.map((feat) => (
                      <li key={feat.id} className="flex items-center gap-3">
                        <PriceFeatureIcon
                          icon={feat.icon}
                          color={getSafeColor(priceCfg.accentColor, '#ECC440')}
                        />
                        <span>{feat.text}</span>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="space-y-2.5 pt-1">
                  <button
                    type="button"
                    onClick={handlePrimaryCta}
                    disabled={priceCfg.buttonEnabled === false}
                    aria-disabled={priceCfg.buttonEnabled === false}
                    className={`w-full py-3.5 px-4 rounded-xl text-sm font-extrabold transition-opacity shadow-sm ${
                      priceCfg.buttonEnabled === false
                        ? 'opacity-65 cursor-not-allowed'
                        : 'hover:opacity-90 cursor-pointer'
                    }`}
                    style={{
                      backgroundColor: getSafeColor(priceCfg.buttonBg, '#ECC440'),
                      color: getSafeColor(priceCfg.buttonTextColor, '#0B1120'),
                    }}
                  >
                    {priceCfg.buttonText || 'Enroll Now'}
                  </button>
                  {priceCfg.buttonEnabled === false && (priceCfg.buttonDisabledMessage || '').trim() && (
                    <p
                      className="text-[11px] text-center leading-snug"
                      style={{ color: getSafeColor(priceCfg.subLabelColor, '#94A3B8') }}
                    >
                      {priceCfg.buttonDisabledMessage}
                    </p>
                  )}

                  {priceCfg.showSecondaryCartButton && (
                    <button
                      type="button"
                      onClick={() => addTutorialToCart(tutorial)}
                      className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold border border-white/25 text-white hover:bg-white/10 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <ShoppingCart className="w-4 h-4" />
                      {priceCfg.secondaryButtonText || 'Add to Cart'}
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Mentor Profile Card — Reference Image 7 */}
            {sec.mentorCardEnabled && (
              <div className="p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-4">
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
                      {sec.mentorVerified && (
                        <BadgeCheck className="w-4 h-4 text-[#2563EB] shrink-0" />
                      )}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {tutorial.mentorRole}
                    </p>
                  </div>
                </div>

                {tutorial.mentorBio && (
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {tutorial.mentorBio}
                  </p>
                )}

                <div className="grid grid-cols-3 divide-x divide-amber-200/70 dark:divide-amber-900/40 rounded-xl bg-[#FFFDF2] dark:bg-amber-950/30 border border-amber-200/60 dark:border-amber-900/40 py-3.5 text-center tabular-nums">
                  <div className="px-2">
                    <p className="text-sm sm:text-base font-extrabold text-[#B45309] dark:text-amber-300">
                      {tutorial.views.toLocaleString('en-IN')}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Views</p>
                  </div>
                  <div className="px-2">
                    <p className="text-sm sm:text-base font-extrabold text-[#B45309] dark:text-amber-300">
                      {displayLikes.toLocaleString('en-IN')}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Likes</p>
                  </div>
                  <div className="px-2">
                    <p className="text-sm sm:text-base font-extrabold text-[#B45309] dark:text-amber-300">
                      {mentorTutorialCount.toLocaleString('en-IN')}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Tutorials</p>
                  </div>
                </div>
              </div>
            )}

            {/* 3. Tags Card — Reference Image 3 */}
            {sec.tagsCardEnabled && tutorial.tags.length > 0 && (
              <div className="p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-4">
                <h3 className="text-base font-bold text-[#0B1F3A] dark:text-white font-display pb-3 border-b border-slate-100 dark:border-slate-800">
                  {sec.tagsCardTitle || 'Tags'}
                </h3>
                <div className="flex flex-wrap gap-2">
                  {tutorial.tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-3.5 py-1.5 rounded-full text-xs font-medium bg-[#F1F2F4] dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* 4. Share This Tutorial Card — Reference Image 4 */}
            {shareCfg.enabled && shareCfg.channels.length > 0 && (
              <div className="p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-4">
                <h3 className="text-base font-bold text-[#0B1F3A] dark:text-white font-display pb-3 border-b border-slate-100 dark:border-slate-800">
                  {shareCfg.title || 'Share This Tutorial'}
                </h3>
                <div className="flex flex-wrap items-center gap-3">
                  {shareCfg.channels.map((ch) =>
                    ch === 'copy' ? (
                      <button
                        key={ch}
                        type="button"
                        onClick={handleCopyShareLink}
                        title={getChannelTitle(ch)}
                        aria-label={getChannelTitle(ch)}
                        className="w-11 h-11 rounded-full text-white flex items-center justify-center shadow-xs hover:scale-105 transition-transform cursor-pointer"
                        style={{ backgroundColor: copiedLink ? '#16A34A' : getChannelBg(ch) }}
                      >
                        {copiedLink ? <Check className="w-4 h-4" /> : <Link2 className="w-4 h-4" />}
                      </button>
                    ) : (
                      <a
                        key={ch}
                        href={getChannelHref(ch)}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={getChannelTitle(ch)}
                        aria-label={getChannelTitle(ch)}
                        className="w-11 h-11 rounded-full text-white flex items-center justify-center shadow-xs hover:scale-105 transition-transform"
                        style={{ backgroundColor: getChannelBg(ch) }}
                      >
                        <ShareBrandGlyph channel={ch} />
                      </a>
                    )
                  )}
                </div>
                {copiedLink && (
                  <p className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                    Tutorial link copied to clipboard.
                  </p>
                )}
              </div>
            )}

            {/* Dynamic Custom Segments (Right Sidebar) */}
            {rightCustomSegments.map((seg) => (
              <CustomSegmentCard key={seg.id} segment={seg} isSidebar />
            ))}
          </aside>
        </div>

        {/* Bottom Related Tutorials Section — Reference Image 7 */}
        {sec.relatedEnabled && relatedTutorials.length > 0 && (
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14">
            <div className="space-y-6">
              <h2 className="text-2xl font-extrabold text-[#0B1F3A] dark:text-white font-display">
                {sec.relatedTitlePrefix || 'More from'}{' '}
                <span className="text-[#B91C1C] dark:text-amber-400">{tutorial.category}</span>
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {relatedTutorials.map((rel) => (
                  <Link
                    key={rel.tutorialId}
                    to={`/tutorials/${rel.slug || rel.tutorialId}`}
                    className="group bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 flex flex-col"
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
                      <span className="absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-md bg-[#0B1120]/85 text-white text-[11px] font-mono tabular-nums inline-flex items-center gap-1">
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
                          {rel.views.toLocaleString('en-IN')}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
                          {rel.likes.toLocaleString('en-IN')}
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
