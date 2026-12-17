import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Mail,
  Search,
  Share2,
  User,
} from 'lucide-react';
import { PublicLayout } from '../../components/PublicLayout';
import { SeoHead } from '../../components/SeoHead';
import { useSettings } from '../../contexts/SettingsContext';
import { BRAND_PARENT_UNIT } from '../../data/demoSeedData';
import { makeId, submitContactMessage } from '../../services/firestoreService';

export function BlogPage() {
  const { slug } = useParams<{ slug?: string }>();
  const { settings } = useSettings();
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterSending, setNewsletterSending] = useState(false);
  const [newsletterDone, setNewsletterDone] = useState(false);

  const publishedPosts = useMemo(
    () => (settings.blogPosts || []).filter((p) => p.published !== false),
    [settings.blogPosts]
  );

  const activePost = useMemo(
    () => (slug ? publishedPosts.find((p) => p.slug === slug) || null : null),
    [slug, publishedPosts]
  );

  const categories = useMemo(() => {
    const cats = Array.from(new Set(publishedPosts.map((p) => p.category).filter(Boolean)));
    return ['All', ...cats];
  }, [publishedPosts]);

  const filteredPosts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return publishedPosts.filter((p) => {
      if (selectedCategory !== 'All' && p.category !== selectedCategory) return false;
      if (q) {
        return (
          p.title.toLowerCase().includes(q) ||
          p.excerpt.toLowerCase().includes(q) ||
          p.author.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [publishedPosts, selectedCategory, search]);

  if (slug) {
    if (!activePost) {
      return (
        <PublicLayout>
          <SeoHead
            title={`Article Not Found | ${settings.siteName}`}
            description={`The requested blog article could not be found on ${settings.siteName}.`}
            canonicalPath={`/blog/${slug}`}
            noIndex
          />
          <div className="max-w-2xl mx-auto px-4 py-24 text-center space-y-4">
            <h1 className="text-2xl font-bold text-[#0B1F3A] dark:text-white font-display">
              Article Not Found
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              This blog post may have been unpublished or moved.
            </p>
            <Link
              to="/blog"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-[#0B1F3A] text-white hover:bg-[#1D4ED8] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Blog
            </Link>
          </div>
        </PublicLayout>
      );
    }

    return (
      <PublicLayout>
        <SeoHead
          title={`${activePost.title} | ${settings.siteName}`}
          description={activePost.excerpt}
          image={activePost.coverImage}
          imageAlt={activePost.title}
          type="article"
          canonicalPath={`/blog/${activePost.slug}`}
          structuredData={{
            '@context': 'https://schema.org',
            '@type': 'BlogPosting',
            headline: activePost.title,
            description: activePost.excerpt,
            author: { '@type': 'Person', name: activePost.author },
            datePublished: activePost.publishedDate,
            publisher: {
              '@type': 'Organization',
              name: `${settings.siteName} — ${BRAND_PARENT_UNIT}`,
            },
          }}
        />

        <section className="bg-[#0B1F3A] text-white border-b border-amber-500/30">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-4">
            <Link
              to="/blog"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300 hover:text-amber-200"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              All Articles
            </Link>
            <p className="text-xs font-semibold text-amber-300">
              {activePost.category} · {settings.siteName}
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold font-display leading-tight text-balance">
              {activePost.title}
            </h1>
            <div className="flex flex-wrap items-center gap-5 text-xs text-slate-300 pt-1">
              <span className="inline-flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-amber-300" />
                {activePost.author}
              </span>
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Calendar className="w-3.5 h-3.5 text-blue-300" />
                {activePost.publishedDate}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-blue-300" />
                {activePost.readTime}
              </span>
            </div>
          </div>
        </section>

        <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
          {activePost.coverImage && (
            <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900">
              <img
                src={activePost.coverImage}
                alt={activePost.title}
                referrerPolicy="no-referrer"
                className="w-full h-auto max-h-[440px] object-contain mx-auto block"
              />
            </div>
          )}

          <p className="text-base sm:text-lg font-medium text-slate-800 dark:text-slate-100 leading-relaxed bg-slate-50 dark:bg-slate-900/60 p-5 rounded-xl border border-slate-200 dark:border-slate-800">
            {activePost.excerpt}
          </p>

          <div className="text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
            {activePost.content}
          </div>

          <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 flex flex-wrap items-center justify-between gap-4">
            <span className="text-xs font-bold text-[#0B1F3A] dark:text-white inline-flex items-center gap-1.5">
              <Share2 className="w-3.5 h-3.5 text-[#1D4ED8]" />
              Share Article
            </span>
            <div className="flex flex-wrap gap-2 text-xs font-semibold">
              <a
                href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(typeof window !== 'undefined' ? window.location.href : '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 hover:border-[#1D4ED8]"
              >
                LinkedIn
              </a>
              <a
                href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(activePost.title)}&url=${encodeURIComponent(typeof window !== 'undefined' ? window.location.href : '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 hover:border-[#1D4ED8]"
              >
                X (Twitter)
              </a>
              <a
                href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(typeof window !== 'undefined' ? window.location.href : '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 hover:border-[#1D4ED8]"
              >
                Facebook
              </a>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(`${activePost.title} — ${typeof window !== 'undefined' ? window.location.href : ''}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 hover:border-[#1D4ED8]"
              >
                WhatsApp
              </a>
            </div>
          </div>

          <div className="pt-6 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
            <Link
              to="/blog"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#1D4ED8] dark:text-blue-400 hover:underline"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to All Articles
            </Link>
            <Link
              to="/courses"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-[#0B1F3A] text-white hover:bg-[#1D4ED8] transition-colors"
            >
              Explore Related Courses
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </article>
      </PublicLayout>
    );
  }

  return (
    <PublicLayout>
      <SeoHead
        title={`Blog & Insights | ${settings.siteName}`}
        description={
          settings.blogSubtitle ||
          `Read exam preparation strategies, career roadmaps, and faculty insights from ${settings.siteName} (${BRAND_PARENT_UNIT}).`
        }
        canonicalPath="/blog"
      />

      <section className="bg-[#0B1F3A] text-white border-b border-amber-500/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-2">
          <div>
            <p className="text-sm sm:text-base font-extrabold text-white tracking-tight font-display">
              {settings.siteName}
            </p>
            <p className="text-xs font-semibold text-amber-300">{BRAND_PARENT_UNIT}</p>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold font-display">
            {settings.blogHeadline || 'Academic Insights & Career Journal'}
          </h1>
          <p className="text-sm text-slate-300 max-w-2xl">
            {settings.blogSubtitle}
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div className="flex flex-col md:flex-row gap-4 justify-between items-stretch md:items-center bg-slate-50/85 dark:bg-slate-900/75 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
          <div className="flex flex-wrap gap-1.5">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                  selectedCategory === cat
                    ? 'bg-[#0B1F3A] text-white'
                    : 'bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:border-[#1D4ED8]/50'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search articles..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
            />
          </div>
        </div>

        {filteredPosts.length === 0 ? (
          <div className="py-16 text-center rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 space-y-2">
            <BookOpen className="w-8 h-8 text-slate-400 mx-auto" />
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              No blog articles match your current filter.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredPosts.map((post) => (
              <article
                key={post.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden flex flex-col justify-between hover:border-[#1D4ED8]/60 hover:-translate-y-0.5 hover:shadow-md transition-all"
              >
                <div>
                  <Link to={`/blog/${post.slug}`} className="block aspect-[16/9] bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    {post.coverImage ? (
                      <img
                        src={post.coverImage}
                        alt={post.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-400">
                        <BookOpen className="w-8 h-8" />
                      </div>
                    )}
                  </Link>
                  <div className="p-5 space-y-2.5">
                    <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-semibold text-[#1D4ED8] dark:text-blue-400">
                        {post.category}
                      </span>
                      <span className="tabular-nums">{post.publishedDate}</span>
                    </div>
                    <h2 className="text-lg font-bold text-[#0B1F3A] dark:text-white leading-snug font-display">
                      <Link to={`/blog/${post.slug}`} className="hover:text-[#1D4ED8] transition-colors">
                        {post.title}
                      </Link>
                    </h2>
                    <p className="text-sm text-slate-600 dark:text-slate-400 line-clamp-3 leading-relaxed">
                      {post.excerpt}
                    </p>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                  <span className="text-slate-500 dark:text-slate-400">
                    By {post.author} · {post.readTime}
                  </span>
                  <Link
                    to={`/blog/${post.slug}`}
                    className="inline-flex items-center gap-1 font-semibold text-[#0B1F3A] dark:text-blue-400 hover:underline"
                  >
                    Read
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Newsletter Signup Strip */}
        <section className="p-7 sm:p-9 rounded-2xl bg-[#0B1F3A] text-white border border-amber-500/30 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-xl">
            <p className="text-xs font-semibold text-amber-300">Weekly Academic Digest</p>
            <h2 className="text-xl sm:text-2xl font-bold font-display">
              Subscribe for Exam Schedules &amp; Study Roadmaps
            </h2>
            <p className="text-xs sm:text-sm text-slate-300">
              Receive faculty articles, syllabus updates, and new cohort alerts directly in your inbox.
            </p>
          </div>

          {newsletterDone ? (
            <div className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-xs font-semibold text-emerald-200">
              <CheckCircle2 className="w-4 h-4" />
              Subscribed successfully to {settings.siteName} updates.
            </div>
          ) : (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!newsletterEmail.trim()) return;
                setNewsletterSending(true);
                try {
                  await submitContactMessage({
                    messageId: makeId('msg'),
                    name: 'Journal Subscriber',
                    email: newsletterEmail.trim(),
                    mobile: '0000000000',
                    subject: 'Newsletter Subscription',
                    message: `Blog newsletter subscription requested for ${newsletterEmail.trim()}.`,
                  });
                  setNewsletterDone(true);
                  setNewsletterEmail('');
                } finally {
                  setNewsletterSending(false);
                }
              }}
              className="flex flex-col sm:flex-row gap-2.5 w-full lg:w-auto lg:min-w-[380px]"
            >
              <div className="relative flex-1">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="Enter your email address"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/10 border border-white/25 text-sm text-white placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
              </div>
              <button
                type="submit"
                disabled={newsletterSending}
                className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-amber-500 text-[#0B1F3A] hover:bg-amber-400 transition-colors shrink-0 disabled:opacity-50"
              >
                {newsletterSending ? 'Subscribing...' : 'Subscribe'}
              </button>
            </form>
          )}
        </section>
      </div>
    </PublicLayout>
  );
}
