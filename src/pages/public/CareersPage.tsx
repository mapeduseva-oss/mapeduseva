import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Briefcase,
  CheckCircle2,
  Clock,
  Mail,
  MapPin,
  Search,
  Send,
  X,
} from 'lucide-react';
import { PublicLayout } from '../../components/PublicLayout';
import { SeoHead } from '../../components/SeoHead';
import { PageHeroBanner } from '../../components/PageHeroBanner';
import { useSettings } from '../../contexts/SettingsContext';
import { BRAND_PARENT_UNIT } from '../../data/demoSeedData';
import { makeId, submitJobApplication } from '../../services/firestoreService';
import { sanitizeSafeExternalHttpUrl } from '../../utils/safeUrl';
import type { CareerOpening } from '../../types/academy';

export function CareersPage() {
  const { settings } = useSettings();
  const [selectedDept, setSelectedDept] = useState('All');
  const [selectedLocation, setSelectedLocation] = useState('All');
  const [search, setSearch] = useState('');

  const [applyJob, setApplyJob] = useState<CareerOpening | null>(null);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [resumeUrl, setResumeUrl] = useState('');
  const [coverLetter, setCoverLetter] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [applyError, setApplyError] = useState('');
  const [applySuccess, setApplySuccess] = useState('');

  const openings = useMemo(
    () => (settings.careersOpenings || []).filter((j) => j.active !== false),
    [settings.careersOpenings]
  );

  const departments = useMemo(() => {
    const depts = Array.from(new Set(openings.map((j) => j.department).filter(Boolean)));
    return ['All', ...depts];
  }, [openings]);

  const locations = useMemo(() => {
    const locs = Array.from(new Set(openings.map((j) => j.location).filter(Boolean)));
    return ['All', ...locs];
  }, [openings]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return openings.filter((j) => {
      if (selectedDept !== 'All' && j.department !== selectedDept) return false;
      if (selectedLocation !== 'All' && j.location !== selectedLocation) return false;
      if (q) {
        return (
          j.title.toLowerCase().includes(q) ||
          j.department.toLowerCase().includes(q) ||
          j.description.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [openings, selectedDept, selectedLocation, search]);

  const careersEmail = settings.careersEmail || settings.contactEmail;

  const openApplyModal = (job: CareerOpening) => {
    setApplyJob(job);
    setApplyError('');
    setApplySuccess('');
  };

  const handleSubmitApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!applyJob) return;
    setApplyError('');
    setSubmitting(true);
    try {
      await submitJobApplication({
        applicationId: makeId('app'),
        jobId: applyJob.id,
        jobTitle: applyJob.title,
        department: applyJob.department,
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        resumeUrl: resumeUrl.trim(),
        coverLetter: coverLetter.trim(),
      });
      setApplySuccess(`Your application for ${applyJob.title} has been submitted successfully.`);
      setFullName('');
      setEmail('');
      setPhone('');
      setResumeUrl('');
      setCoverLetter('');
    } catch (err) {
      setApplyError(
        err instanceof Error ? err.message : 'Unable to submit application. Please check all fields.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <SeoHead
        title={`Careers | ${settings.siteName}`}
        description={
          settings.careersSubtitle ||
          `Explore teaching, curriculum, and technology career opportunities at ${settings.siteName} (${BRAND_PARENT_UNIT}).`
        }
        canonicalPath="/careers"
      />

      <PageHeroBanner
        pageKey="careers"
        fallbackPaddingY={48}
        innerClassName="space-y-3"
      >
        <div>
          <p className="text-sm sm:text-base font-extrabold text-white tracking-tight font-display">
            {settings.siteName}
          </p>
          <p className="text-xs font-semibold text-amber-300">{BRAND_PARENT_UNIT}</p>
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold font-display text-balance">
          {settings.careersHeadline || `Careers at ${settings.siteName}`}
        </h1>
        <p className="text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
          {settings.careersSubtitle}
        </p>
      </PageHeroBanner>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 p-6 sm:p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 space-y-4">
            <h2 className="text-xl font-bold text-[#0B1F3A] dark:text-white font-display">
              Why Build With Our Academic Team
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
              {settings.careersIntro}
            </p>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              {[
                'Outcome-driven curriculum ownership',
                'Flexible hybrid & remote mentoring tracks',
                'Collaborative faculty & engineering culture',
                'Direct learner impact across India & globally',
              ].map((benefit) => (
                <li
                  key={benefit}
                  className="flex items-start gap-2 text-xs sm:text-sm text-slate-700 dark:text-slate-300"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" />
                  <span>{benefit}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-5 p-6 sm:p-8 rounded-2xl border border-amber-500/30 bg-[#0B1F3A] text-white space-y-4">
            <p className="text-xs font-semibold text-amber-300">Talent &amp; Faculty Inquiries</p>
            <h3 className="text-lg font-bold font-display">
              Don&apos;t see your exact role?
            </h3>
            <p className="text-sm text-slate-300 leading-relaxed">
              We welcome profiles from subject-matter experts, guest lecturers, instructional designers, and software engineers year-round.
            </p>
            <div className="pt-2 space-y-2.5">
              <a
                href={`mailto:${careersEmail}?subject=${encodeURIComponent(`Career Application — ${settings.siteName}`)}`}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-amber-500 text-[#0B1F3A] hover:bg-amber-400 transition-colors"
              >
                <Mail className="w-4 h-4" />
                Send Resume to {careersEmail}
              </a>
            </div>
          </div>
        </section>

        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <h2 className="text-2xl font-bold text-[#0B1F3A] dark:text-white font-display">
                Open Positions ({filtered.length})
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Current openings managed by {settings.siteName} HR &amp; Academic Board.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-56">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search roles..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                />
              </div>
              {locations.length > 2 && (
                <select
                  value={selectedLocation}
                  onChange={(e) => setSelectedLocation(e.target.value)}
                  aria-label="Filter by location"
                  className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-medium"
                >
                  {locations.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc === 'All' ? 'All Locations' : loc}
                    </option>
                  ))}
                </select>
              )}
              {departments.length > 2 && (
                <select
                  value={selectedDept}
                  onChange={(e) => setSelectedDept(e.target.value)}
                  aria-label="Filter by department"
                  className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-medium"
                >
                  {departments.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept === 'All' ? 'All Departments' : dept}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="p-12 text-center rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 space-y-3">
              <Briefcase className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                No active openings match your current filters.
              </p>
              <p className="text-xs text-slate-500">
                Share your resume via email at {careersEmail} for upcoming cohorts.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filtered.map((job) => (
                <article
                  key={job.id}
                  className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between gap-5 hover:border-[#1D4ED8]/60 hover:shadow-md transition-all"
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#1D4ED8] dark:text-blue-400">
                        {job.department}
                      </span>
                      <span className="font-medium text-amber-700 dark:text-amber-400">
                        {job.type}
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-[#0B1F3A] dark:text-white font-display">
                      {job.title}
                    </h3>
                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" />
                        {job.location}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {job.experience}
                      </span>
                    </div>
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                      {job.description}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => openApplyModal(job)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[#0B1F3A] text-white hover:bg-[#1D4ED8] transition-colors"
                    >
                      <Send className="w-3.5 h-3.5" />
                      Apply Now
                    </button>
                    {sanitizeSafeExternalHttpUrl(job.applyUrl) && (
                      <a
                        href={sanitizeSafeExternalHttpUrl(job.applyUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-semibold text-slate-600 dark:text-slate-300 hover:underline"
                      >
                        External Listing
                      </a>
                    )}
                    <a
                      href={`mailto:${careersEmail}?subject=${encodeURIComponent(`Application for ${job.title}`)}`}
                      className="text-xs font-semibold text-[#1D4ED8] dark:text-blue-400 hover:underline"
                    >
                      Email CV
                    </a>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Interactive Job Application Modal */}
      {applyJob && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setApplyJob(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B1F3A]/60 backdrop-blur-sm overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-lg my-auto rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
          >
            <div className="h-1 w-full bg-gradient-to-r from-[#0B1F3A] via-[#1D4ED8] to-amber-500" />
            <button
              type="button"
              onClick={() => setApplyJob(null)}
              aria-label="Close application form"
              className="absolute top-4 right-4 p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="p-6 sm:p-7 space-y-5">
              <div>
                <p className="text-xs font-semibold text-[#1D4ED8] dark:text-blue-400">
                  {applyJob.department} · {applyJob.location}
                </p>
                <h3 className="text-xl font-bold text-[#0B1F3A] dark:text-white font-display mt-0.5 pr-8">
                  Apply for {applyJob.title}
                </h3>
              </div>

              {applySuccess ? (
                <div className="p-5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 space-y-3">
                  <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 text-sm font-semibold">
                    <CheckCircle2 className="w-5 h-5" />
                    <span>{applySuccess}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setApplyJob(null)}
                    className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#0B1F3A] text-white"
                  >
                    Done
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmitApplication} className="space-y-4">
                  {applyError && (
                    <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{applyError}</span>
                    </div>
                  )}

                  <div className="space-y-1">
                    <label className="text-xs font-semibold">Full Name</label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold">Email Address</label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold">Phone Number</label>
                      <input
                        type="tel"
                        required
                        minLength={6}
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 98765 43210"
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold">Resume / Portfolio Link (Google Drive, LinkedIn, PDF URL)</label>
                    <input
                      type="url"
                      required
                      value={resumeUrl}
                      onChange={(e) => setResumeUrl(e.target.value)}
                      placeholder="https://drive.google.com/..."
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold">Cover Note / Teaching Summary</label>
                    <textarea
                      rows={3}
                      required
                      minLength={10}
                      value={coverLetter}
                      onChange={(e) => setCoverLetter(e.target.value)}
                      placeholder="Briefly describe your domain experience and achievements..."
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold bg-[#1D4ED8] text-white hover:bg-[#1E40AF] transition-colors disabled:opacity-50"
                  >
                    {submitting ? 'Submitting Application...' : 'Submit Application'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </PublicLayout>
  );
}
