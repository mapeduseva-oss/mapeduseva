import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  Briefcase,
  Building2,
  Database,
  ExternalLink,
  Eye,
  FileText,
  Mail,
  Newspaper,
  Phone,
  Plus,
  RefreshCw,
  Send,
  Settings as SettingsIcon,
  Share2,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { AdminShell } from '../../components/AdminShell';
import { LearnerOutcomesEditor } from '../../components/admin/LearnerOutcomesEditor';
import { HeaderBrandEditor } from '../../components/admin/HeaderBrandEditor';
import { PartnersEditor } from '../../components/admin/PartnersEditor';
import { resolvePartnersSectionConfig } from '../../components/PartnersMarquee';
import { PaymentGatewaysManager } from '../../components/admin/PaymentGatewaysManager';
import { PublicStatsManager } from '../../components/admin/PublicStatsManager';
import {
  FaqManagerEditor,
  LeadershipFacultyEditor,
  PolicySupportCardsEditor,
} from '../../components/admin/CmsContentEditors';
import { AboutSectionsEditor } from '../../components/admin/AboutSectionsEditor';
import { sanitizeSafeDocHref } from '../../utils/safeUrl';
import { resolveAboutSections } from '../../utils/aboutSectionsDefaults';
import { ContactLayoutEditor } from '../../components/admin/ContactLayoutEditor';
import { DocumentSectionsEditor } from '../../components/admin/DocumentSectionsEditor';
import {
  getDefaultContactDocumentSections,
  resolveContactPageLayout,
  resolveDocumentSections,
} from '../../utils/documentSectionsDefaults';
import { HeroMediaAndBgEditor } from '../../components/admin/HeroMediaAndBgEditor';
import {
  WhyChooseAndJourneyEditor,
  type LearningJourneyStep,
} from '../../components/admin/WhyChooseAndJourneyEditor';
import {
  buildDefaultPublicStatItems,
  buildPublicStatsPayload,
  resolvePublicStatItems,
} from '../../utils/publicStats';
import { ALLOWED_DESIGN_FONTS, sanitizeHexColor } from '../../components/DesignStyleInjector';
import { SocialPlatformIcon, sanitizeSocialUrl } from '../../components/SocialLinksRow';
import { parsePolicySections } from '../public/InfoPages';
import { useAuth } from '../../contexts/AuthContext';
import { useSettings } from '../../contexts/SettingsContext';
import { resolveApiUrl, triggerManualWelcomeEmailTest } from '../../services/firebaseAuth';
import {
  getAllContactMessages,
  getAllCourses,
  getAllEnrollments,
  getAllInstructors,
  getAllJobApplications,
  getAllSupportTickets,
  getAllUsers,
  getPublicStats,
  logUserActivity,
  makeId,
  saveWebsiteSettings,
  sendNotification,
  normalizeCustomSlug,
  slugify,
  syncPublicStats,
  updateContactMessageStatus,
  updateJobApplicationStatus,
  updateSupportTicket,
  writeAuditLog,
} from '../../services/firestoreService';
import { calculateOrderGst, formatINR } from '../../services/paymentService';
import {
  uploadCmsImageWithFallback,
  uploadDocumentOrMediaWithFallback,
} from '../../services/storageService';
import {
  DEFAULT_WEBSITE_SETTINGS,
  SOCIAL_PLATFORM_OPTIONS,
  removeDemoDataFromFirestore,
  seedDemoDataToFirestore,
  verifyDatabaseCollections,
} from '../../data/demoSeedData';
import type {
  BlogPostItem,
  CareerOpening,
  ContactMessage,
  CorporateGrievanceCardConfig,
  CourseFaq,
  DocumentSectionConfig,
  HeroBackgroundConfig,
  HeroShowcaseCardConfig,
  JobApplication,
  NeedAssistanceCardConfig,
  NotificationItem,
  PartnerItem,
  PartnersSectionConfig,
  PaymentGatewayConfig,
  PublicStatItem,
  SectionDesignStyle,
  SocialPlatformItem,
  SocialPlatformType,
  SupportTicket,
  TeamMemberItem,
  TestimonialItem,
  UserProfile,
  WhyChooseCardItem,
} from '../../types/academy';

export function AdminSupportAndContactsPage({ mode }: { mode: 'support' | 'contacts' }) {
  const { firebaseUser, profile } = useAuth();
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [contacts, setContacts] = useState<ContactMessage[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [replyMap, setReplyMap] = useState<Record<string, string>>({});
  const [notifUserId, setNotifUserId] = useState('');
  const [notifTitle, setNotifTitle] = useState('');
  const [notifMessage, setNotifMessage] = useState('');
  const [notifType, setNotifType] = useState<NotificationItem['type']>('announcement');
  const [noticeStatus, setNoticeStatus] = useState<string | null>(null);

  const load = async () => {
    const [t, c, u] = await Promise.all([
      getAllSupportTickets(),
      getAllContactMessages(),
      getAllUsers(),
    ]);
    setTickets(t);
    setContacts(c);
    setUsers(u);
  };

  useEffect(() => {
    load();
  }, [mode]);

  const handleTicketReply = async (t: SupportTicket) => {
    const msg = (replyMap[t.ticketId] || '').trim();
    if (!msg || !firebaseUser) return;
    await updateSupportTicket(t.ticketId, {
      status: 'in_progress',
      replies: [
        ...(t.replies || []),
        {
          senderId: firebaseUser.uid,
          senderName: profile?.fullName || 'Support Team',
          senderRole: 'staff',
          message: msg,
          createdAt: new Date().toISOString(),
        },
      ],
    });
    setReplyMap((p) => ({ ...p, [t.ticketId]: '' }));
    await load();
  };

  const handleBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    setNoticeStatus(null);
    if (!notifUserId) {
      // Send to all active students
      for (const u of users.filter((x) => x.status === 'active')) {
        await sendNotification({
          notificationId: makeId('ntf'),
          userId: u.uid,
          title: notifTitle.trim(),
          message: notifMessage.trim(),
          type: notifType,
          read: false,
        });
      }
      setNoticeStatus(`Dispatched announcement to ${users.filter((x) => x.status === 'active').length} users.`);
    } else {
      await sendNotification({
        notificationId: makeId('ntf'),
        userId: notifUserId,
        title: notifTitle.trim(),
        message: notifMessage.trim(),
        type: notifType,
        read: false,
      });
      setNoticeStatus('Notification delivered.');
    }
    setNotifTitle('');
    setNotifMessage('');
  };

  return (
    <AdminShell title={mode === 'support' ? 'Support Tickets & Announcements' : 'Contact Inquiries'}>
      {mode === 'support' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={handleBroadcast}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3 h-fit text-xs"
          >
            <h3 className="text-sm font-bold font-display flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#1D4ED8]" />
              Send Student Notification
            </h3>
            <div>
              <label className="block font-semibold mb-1">Recipient</label>
              <select
                value={notifUserId}
                onChange={(e) => setNotifUserId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="">All Active Users</option>
                {users.map((u) => (
                  <option key={u.uid} value={u.uid}>
                    {u.fullName} ({u.email})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">Type</label>
              <select
                value={notifType}
                onChange={(e) => setNotifType(e.target.value as NotificationItem['type'])}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="announcement">Announcement</option>
                <option value="course">Course Update</option>
                <option value="assignment">Assignment / Exam</option>
                <option value="payment">Payment</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">Title</label>
              <input
                required
                minLength={2}
                value={notifTitle}
                onChange={(e) => setNotifTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Message</label>
              <textarea
                required
                minLength={2}
                rows={3}
                value={notifMessage}
                onChange={(e) => setNotifMessage(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            {noticeStatus && <p className="text-emerald-600 font-semibold">{noticeStatus}</p>}
            <button type="submit" className="w-full py-2 rounded-lg font-semibold bg-[#0B1F3A] text-white">
              Dispatch Notification
            </button>
          </form>

          <div className="lg:col-span-2 space-y-4">
            {tickets.map((t) => (
              <div
                key={t.ticketId}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3 text-xs"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-[#1D4ED8]">{t.studentName}</p>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">{t.subject}</h4>
                    <p className="text-slate-600 dark:text-slate-300 mt-1">{t.message}</p>
                  </div>
                  <select
                    value={t.status}
                    onChange={async (e) => {
                      await updateSupportTicket(t.ticketId, {
                        status: e.target.value as SupportTicket['status'],
                      });
                      await load();
                    }}
                    className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    <option value="open">Open</option>
                    <option value="in_progress">In Progress</option>
                    <option value="resolved">Resolved</option>
                    <option value="closed">Closed</option>
                  </select>
                </div>

                {(t.replies || []).map((r, i) => (
                  <div key={i} className="p-2.5 rounded bg-slate-50 dark:bg-slate-800/70">
                    <span className="font-semibold">{r.senderName}: </span>
                    <span>{r.message}</span>
                  </div>
                ))}

                <div className="flex gap-2">
                  <input
                    placeholder="Reply to student..."
                    value={replyMap[t.ticketId] || ''}
                    onChange={(e) => setReplyMap((p) => ({ ...p, [t.ticketId]: e.target.value }))}
                    className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                  <button
                    type="button"
                    onClick={() => handleTicketReply(t)}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-lg font-semibold bg-[#1D4ED8] text-white"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Reply
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/70">
                <tr>
                  <th className="py-3 px-4 font-semibold">Sender</th>
                  <th className="py-3 px-4 font-semibold">Subject &amp; Inquiry</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {contacts.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="py-8 text-center text-slate-500">
                      <Mail className="w-6 h-6 mx-auto mb-2 opacity-50" />
                      No contact inquiries received yet.
                    </td>
                  </tr>
                ) : (
                  contacts.map((c) => (
                    <tr key={c.messageId}>
                      <td className="py-3 px-4">
                        <p className="font-semibold">{c.name}</p>
                        <p className="text-slate-500">{c.email}</p>
                        <p className="text-slate-500">{c.mobile}</p>
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-semibold">{c.subject}</p>
                        <p className="text-slate-600 dark:text-slate-300 mt-1">{c.message}</p>
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={c.status}
                          onChange={async (e) => {
                            await updateContactMessageStatus(
                              c.messageId,
                              e.target.value as ContactMessage['status']
                            );
                            await load();
                          }}
                          className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        >
                          <option value="new">New</option>
                          <option value="in_progress">In Progress</option>
                          <option value="resolved">Resolved</option>
                        </select>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </AdminShell>
  );
}

export type CmsSection =
  | 'homepage'
  | 'about'
  | 'leadership'
  | 'contact'
  | 'careers'
  | 'blog'
  | 'faq'
  | 'refund-policy'
  | 'terms'
  | 'privacy-policy'
  | 'agreements';

const CMS_SECTION_META: Record<
  CmsSection,
  { title: string; subtitle: string; liveHref: string; liveLabel: string; saveLabel: string }
> = {
  homepage: {
    title: 'Homepage & Institutional Banners',
    subtitle: 'Manage the hero banner, top promo bar, page-refresh popup modal, and sample catalog data.',
    liveHref: '/',
    liveLabel: 'View Homepage',
    saveLabel: 'Save Homepage & Banners',
  },
  about: {
    title: 'Edit About Us Page',
    subtitle: 'Customize Our Story, Mission, Vision, Methodology, Learning Approach, and Why Choose Us highlights.',
    liveHref: '/about',
    liveLabel: 'View Live About Us Page',
    saveLabel: 'Save About Us Page',
  },
  leadership: {
    title: 'Academic Leadership & Faculty',
    subtitle: 'Add, edit, reorder, upload photos, or remove academy directors, leadership, and senior faculty displayed on About Us.',
    liveHref: '/about',
    liveLabel: 'View Leadership on About Us',
    saveLabel: 'Save Leadership & Faculty',
  },
  contact: {
    title: 'Edit Contact Page',
    subtitle: 'Manage Contact headline, subtitle, office hours, phone, email, WhatsApp, campus address, and map coordinates.',
    liveHref: '/contact',
    liveLabel: 'View Live Contact Page',
    saveLabel: 'Save Contact Page',
  },
  careers: {
    title: 'Edit Careers Page',
    subtitle: 'Update Careers page copy, HR email, and publish or close open faculty & team positions.',
    liveHref: '/careers',
    liveLabel: 'View Live Careers Page',
    saveLabel: 'Save Careers Page',
  },
  blog: {
    title: 'Edit Blog & Articles',
    subtitle: 'Manage Blog headline, subtitle, and create, edit, or publish academy articles.',
    liveHref: '/blog',
    liveLabel: 'View Live Blog Page',
    saveLabel: 'Save Blog Articles',
  },
  faq: {
    title: 'Manage Frequently Asked Questions',
    subtitle: 'Add, edit, reorder, or remove public FAQs and customize the FAQ page headline & subtitle at /faq.',
    liveHref: '/faq',
    liveLabel: 'View Live FAQ Page',
    saveLabel: 'Save FAQs',
  },
  'refund-policy': {
    title: 'Edit Refund & Returns Policy',
    subtitle: 'Edit the public Refund, Returns, and Cancellation Policy published at /refund-policy.',
    liveHref: '/refund-policy',
    liveLabel: 'View Live Refund & Returns Policy',
    saveLabel: 'Save Refund & Returns Policy',
  },
  terms: {
    title: 'Edit Terms & Conditions',
    subtitle: 'Edit the Terms & Conditions governing platform usage and enrollments at /terms.',
    liveHref: '/terms',
    liveLabel: 'View Live Terms & Conditions',
    saveLabel: 'Save Terms & Conditions',
  },
  'privacy-policy': {
    title: 'Edit Privacy Policy',
    subtitle: 'Edit the Privacy Policy explaining data handling and student privacy at /privacy-policy.',
    liveHref: '/privacy-policy',
    liveLabel: 'View Live Privacy Policy',
    saveLabel: 'Save Privacy Policy',
  },
  agreements: {
    title: 'Edit Course & Enrollment Agreements',
    subtitle: 'Manage the Agreement Copy text and Agreement PDF displayed on all course pages and /agreements.',
    liveHref: '/agreements',
    liveLabel: 'View Live Agreements Page',
    saveLabel: 'Save Agreements Page',
  },
};

export function AdminCmsPage({ section = 'homepage' }: { section?: CmsSection }) {
  const { firebaseUser } = useAuth();
  const { settings, refreshSettings } = useSettings();
  const meta = CMS_SECTION_META[section];

  // Homepage & Banners
  const [heroTitle, setHeroTitle] = useState(settings.heroTitle);
  const [heroSubtitle, setHeroSubtitle] = useState(settings.heroSubtitle);
  const [heroBadge, setHeroBadge] = useState(settings.heroBadge || '');
  const [heroEyebrowStyle, setHeroEyebrowStyle] = useState<SectionDesignStyle>(
    settings.designSettings?.segments?.heroEyebrow || {}
  );
  const [heroCard, setHeroCard] = useState<HeroShowcaseCardConfig>(
    settings.heroCard || DEFAULT_WEBSITE_SETTINGS.heroCard!
  );
  const [heroBackground, setHeroBackground] = useState<HeroBackgroundConfig>(
    settings.heroBackground || DEFAULT_WEBSITE_SETTINGS.heroBackground!
  );
  const [footerCopyright, setFooterCopyright] = useState(
    settings.footerCopyright ?? DEFAULT_WEBSITE_SETTINGS.footerCopyright ?? ''
  );
  const [promoBanner, setPromoBanner] = useState(settings.promoBanner || '');
  const [popupBannerEnabled, setPopupBannerEnabled] = useState(
    settings.popupBannerEnabled !== false
  );
  const [popupBannerBadge, setPopupBannerBadge] = useState(settings.popupBannerBadge || '');
  const [popupBannerTitle, setPopupBannerTitle] = useState(settings.popupBannerTitle || '');
  const [popupBannerMessage, setPopupBannerMessage] = useState(
    settings.popupBannerMessage || ''
  );
  const [popupBannerImage, setPopupBannerImage] = useState(settings.popupBannerImage || '');
  const [popupBannerCtaText, setPopupBannerCtaText] = useState(
    settings.popupBannerCtaText || ''
  );
  const [popupBannerCtaLink, setPopupBannerCtaLink] = useState(
    settings.popupBannerCtaLink || '/courses'
  );

  // Focused Video Tutorials, Why Choose & Learning Journey
  const [tutorialsSectionTitle, setTutorialsSectionTitle] = useState(
    settings.tutorialsSectionTitle || DEFAULT_WEBSITE_SETTINGS.tutorialsSectionTitle || 'Focused Video Tutorials'
  );
  const [tutorialsSectionSubtitle, setTutorialsSectionSubtitle] = useState(
    settings.tutorialsSectionSubtitle || DEFAULT_WEBSITE_SETTINGS.tutorialsSectionSubtitle || ''
  );
  const [whyChooseSectionTitle, setWhyChooseSectionTitle] = useState(
    settings.whyChooseSectionTitle || DEFAULT_WEBSITE_SETTINGS.whyChooseSectionTitle || "Why Choose Professional's Academy?"
  );
  const [whyChooseSectionSubtitle, setWhyChooseSectionSubtitle] = useState(
    settings.whyChooseSectionSubtitle || DEFAULT_WEBSITE_SETTINGS.whyChooseSectionSubtitle || ''
  );
  const [whyChooseCards, setWhyChooseCards] = useState<WhyChooseCardItem[]>(
    settings.whyChooseCards || DEFAULT_WEBSITE_SETTINGS.whyChooseCards || []
  );
  const [learningJourneyTitle, setLearningJourneyTitle] = useState(
    settings.learningJourneyTitle || DEFAULT_WEBSITE_SETTINGS.learningJourneyTitle || 'Your Learning Journey'
  );
  const [learningJourneySubtitle, setLearningJourneySubtitle] = useState(
    settings.learningJourneySubtitle || DEFAULT_WEBSITE_SETTINGS.learningJourneySubtitle || ''
  );
  const [learningPathSteps, setLearningPathSteps] = useState<LearningJourneyStep[]>(
    settings.learningPathSteps || DEFAULT_WEBSITE_SETTINGS.learningPathSteps || []
  );

  // About Us
  const [aboutStory, setAboutStory] = useState(settings.aboutStory);
  const [aboutMission, setAboutMission] = useState(settings.aboutMission);
  const [aboutVision, setAboutVision] = useState(settings.aboutVision);
  const [aboutMethodology, setAboutMethodology] = useState(settings.aboutMethodology);
  const [aboutApproach, setAboutApproach] = useState(settings.aboutApproach);
  const [whyChooseUs, setWhyChooseUs] = useState<string[]>(settings.whyChooseUs || []);
  const [achievements, setAchievements] = useState<Array<{ label: string; value: string }>>(
    settings.achievements || []
  );
  const [teamMembers, setTeamMembers] = useState<TeamMemberItem[]>(
    settings.teamMembers || []
  );
  const [aboutSections, setAboutSections] = useState(() =>
    resolveAboutSections(settings.aboutSections, settings)
  );
  const [policyPreview, setPolicyPreview] = useState(false);

  // Homepage Impact Counters, Partners & Learner Outcomes
  const [statItems, setStatItems] = useState<PublicStatItem[]>([]);
  const [resettingStats, setResettingStats] = useState(false);
  const [statsCardMsg, setStatsCardMsg] = useState<string | null>(null);
  const [statsCardError, setStatsCardError] = useState<string | null>(null);
  const [partners, setPartners] = useState<PartnerItem[]>(settings.partners || []);
  const [partnersSection, setPartnersSection] = useState<PartnersSectionConfig>(
    resolvePartnersSectionConfig(settings.partnersSection)
  );
  const [partnersSaving, setPartnersSaving] = useState(false);
  const [partnersSaveStatus, setPartnersSaveStatus] = useState<string | null>(null);
  const [partnersSaveError, setPartnersSaveError] = useState<string | null>(null);
  const [testimonials, setTestimonials] = useState<TestimonialItem[]>(settings.testimonials || []);

  // Contact Page
  const [contactHeadline, setContactHeadline] = useState(settings.contactHeadline || '');
  const [contactSubtitle, setContactSubtitle] = useState(settings.contactSubtitle || '');
  const [contactPageLayout, setContactPageLayout] = useState(() =>
    resolveContactPageLayout(settings.contactPageLayout, settings)
  );
  const [contactDocumentSections, setContactDocumentSections] = useState<DocumentSectionConfig[]>(
    () =>
      resolveDocumentSections(
        settings.contactDocumentSections,
        getDefaultContactDocumentSections()
      )
  );
  const [officeHours, setOfficeHours] = useState(settings.officeHours || '');
  const [contactEmail, setContactEmail] = useState(settings.contactEmail);
  const [enquiryEmail, setEnquiryEmail] = useState(
    settings.enquiryEmail || 'enquiry@mapeduseva.co.in'
  );
  const [inquiryEmail, setInquiryEmail] = useState(
    settings.inquiryEmail || 'info@mapeduseva.co.in'
  );
  const [contactPhone, setContactPhone] = useState(settings.contactPhone);
  const [whatsappNumber, setWhatsappNumber] = useState(settings.whatsappNumber);
  const [address, setAddress] = useState(settings.address);
  const [mapLat, setMapLat] = useState(settings.mapLat);
  const [mapLng, setMapLng] = useState(settings.mapLng);

  // Legal Policies & Agreements
  const [privacyPolicy, setPrivacyPolicy] = useState(settings.privacyPolicy);
  const [termsConditions, setTermsConditions] = useState(settings.termsConditions);
  const [refundPolicy, setRefundPolicy] = useState(settings.refundPolicy);
  const [cancellationPolicy, setCancellationPolicy] = useState(settings.cancellationPolicy);
  const [courseAgreementTitle, setCourseAgreementTitle] = useState(
    settings.courseAgreementTitle ||
      DEFAULT_WEBSITE_SETTINGS.courseAgreementTitle ||
      'Student Enrollment & Course Learning Agreement'
  );
  const [courseAgreementUrl, setCourseAgreementUrl] = useState(settings.courseAgreementUrl || '');
  const [courseAgreementBody, setCourseAgreementBody] = useState(
    settings.courseAgreementBody || DEFAULT_WEBSITE_SETTINGS.courseAgreementBody || ''
  );

  // Careers
  const [careersHeadline, setCareersHeadline] = useState(settings.careersHeadline || '');
  const [careersSubtitle, setCareersSubtitle] = useState(settings.careersSubtitle || '');
  const [careersIntro, setCareersIntro] = useState(settings.careersIntro || '');
  const [careersEmail, setCareersEmail] = useState(settings.careersEmail || '');
  const [careersOpenings, setCareersOpenings] = useState<CareerOpening[]>(
    settings.careersOpenings || []
  );
  const [jobApplications, setJobApplications] = useState<JobApplication[]>([]);

  // Blog
  const [blogHeadline, setBlogHeadline] = useState(settings.blogHeadline || '');
  const [blogSubtitle, setBlogSubtitle] = useState(settings.blogSubtitle || '');
  const [blogPosts, setBlogPosts] = useState<BlogPostItem[]>(settings.blogPosts || []);

  // FAQs & Policy Support Cards
  const [faqHeadline, setFaqHeadline] = useState(
    settings.faqHeadline || DEFAULT_WEBSITE_SETTINGS.faqHeadline || 'Frequently Asked Questions'
  );
  const [faqSubtitle, setFaqSubtitle] = useState(
    settings.faqSubtitle || DEFAULT_WEBSITE_SETTINGS.faqSubtitle || ''
  );
  const [faqs, setFaqs] = useState<CourseFaq[]>(settings.faqs || []);
  const [corporateContactCard, setCorporateContactCard] = useState<CorporateGrievanceCardConfig>({
    ...DEFAULT_WEBSITE_SETTINGS.corporateContactCard!,
    ...(settings.corporateContactCard || {}),
  });
  const [needAssistanceCard, setNeedAssistanceCard] = useState<NeedAssistanceCardConfig>({
    ...DEFAULT_WEBSITE_SETTINGS.needAssistanceCard!,
    ...(settings.needAssistanceCard || {}),
  });

  const [saving, setSaving] = useState(false);
  const [seedBusy, setSeedBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [saveErrorMsg, setSaveErrorMsg] = useState<string | null>(null);
  const [uploadingField, setUploadingField] = useState<string | null>(null);
  const [popupUploadMsg, setPopupUploadMsg] = useState<string | null>(null);
  const [popupUploadError, setPopupUploadError] = useState<string | null>(null);
  const [blogUploadError, setBlogUploadError] = useState<string | null>(null);

  useEffect(() => {
    setHeroTitle(settings.heroTitle);
    setHeroSubtitle(settings.heroSubtitle);
    setHeroBadge(settings.heroBadge || '');
    setHeroEyebrowStyle(settings.designSettings?.segments?.heroEyebrow || {});
    setHeroCard(settings.heroCard || DEFAULT_WEBSITE_SETTINGS.heroCard!);
    setHeroBackground(settings.heroBackground || DEFAULT_WEBSITE_SETTINGS.heroBackground!);
    setFooterCopyright(
      settings.footerCopyright ?? DEFAULT_WEBSITE_SETTINGS.footerCopyright ?? ''
    );
    setPromoBanner(settings.promoBanner || '');
    setPopupBannerEnabled(settings.popupBannerEnabled !== false);
    setPopupBannerBadge(settings.popupBannerBadge || '');
    setPopupBannerTitle(settings.popupBannerTitle || '');
    setPopupBannerMessage(settings.popupBannerMessage || '');
    setPopupBannerImage(settings.popupBannerImage || '');
    setPopupBannerCtaText(settings.popupBannerCtaText || '');
    setPopupBannerCtaLink(settings.popupBannerCtaLink || '/courses');
    setTutorialsSectionTitle(
      settings.tutorialsSectionTitle || DEFAULT_WEBSITE_SETTINGS.tutorialsSectionTitle || 'Focused Video Tutorials'
    );
    setTutorialsSectionSubtitle(
      settings.tutorialsSectionSubtitle || DEFAULT_WEBSITE_SETTINGS.tutorialsSectionSubtitle || ''
    );
    setWhyChooseSectionTitle(
      settings.whyChooseSectionTitle || DEFAULT_WEBSITE_SETTINGS.whyChooseSectionTitle || "Why Choose Professional's Academy?"
    );
    setWhyChooseSectionSubtitle(
      settings.whyChooseSectionSubtitle || DEFAULT_WEBSITE_SETTINGS.whyChooseSectionSubtitle || ''
    );
    setWhyChooseCards(
      settings.whyChooseCards || DEFAULT_WEBSITE_SETTINGS.whyChooseCards || []
    );
    setLearningJourneyTitle(
      settings.learningJourneyTitle || DEFAULT_WEBSITE_SETTINGS.learningJourneyTitle || 'Your Learning Journey'
    );
    setLearningJourneySubtitle(
      settings.learningJourneySubtitle || DEFAULT_WEBSITE_SETTINGS.learningJourneySubtitle || ''
    );
    setLearningPathSteps(
      settings.learningPathSteps || DEFAULT_WEBSITE_SETTINGS.learningPathSteps || []
    );
    setAboutStory(settings.aboutStory);
    setAboutMission(settings.aboutMission);
    setAboutVision(settings.aboutVision);
    setAboutMethodology(settings.aboutMethodology);
    setAboutApproach(settings.aboutApproach);
    setWhyChooseUs(settings.whyChooseUs || []);
    setAchievements(settings.achievements || []);
    setTeamMembers(settings.teamMembers || []);
    setAboutSections(resolveAboutSections(settings.aboutSections, settings));
    setContactHeadline(settings.contactHeadline || '');
    setContactSubtitle(settings.contactSubtitle || '');
    setContactPageLayout(resolveContactPageLayout(settings.contactPageLayout, settings));
    setContactDocumentSections(
      resolveDocumentSections(
        settings.contactDocumentSections,
        getDefaultContactDocumentSections()
      )
    );
    setOfficeHours(settings.officeHours || '');
    setContactEmail(settings.contactEmail);
    setEnquiryEmail(settings.enquiryEmail || 'enquiry@mapeduseva.co.in');
    setInquiryEmail(settings.inquiryEmail || 'info@mapeduseva.co.in');
    setPartners(settings.partners || []);
    setPartnersSection(resolvePartnersSectionConfig(settings.partnersSection));
    setTestimonials(settings.testimonials || []);
    setContactPhone(settings.contactPhone);
    setWhatsappNumber(settings.whatsappNumber);
    setAddress(settings.address);
    setMapLat(settings.mapLat);
    setMapLng(settings.mapLng);
    setPrivacyPolicy(settings.privacyPolicy);
    setTermsConditions(settings.termsConditions);
    setRefundPolicy(settings.refundPolicy);
    setCancellationPolicy(settings.cancellationPolicy);
    setCourseAgreementTitle(
      settings.courseAgreementTitle ||
        DEFAULT_WEBSITE_SETTINGS.courseAgreementTitle ||
        'Student Enrollment & Course Learning Agreement'
    );
    setCourseAgreementUrl(settings.courseAgreementUrl || '');
    setCourseAgreementBody(
      settings.courseAgreementBody || DEFAULT_WEBSITE_SETTINGS.courseAgreementBody || ''
    );
    setCareersHeadline(settings.careersHeadline || '');
    setCareersSubtitle(settings.careersSubtitle || '');
    setCareersIntro(settings.careersIntro || '');
    setCareersEmail(settings.careersEmail || '');
    setCareersOpenings(settings.careersOpenings || []);
    setBlogHeadline(settings.blogHeadline || '');
    setBlogSubtitle(settings.blogSubtitle || '');
    setBlogPosts(settings.blogPosts || []);
    setFaqHeadline(
      settings.faqHeadline || DEFAULT_WEBSITE_SETTINGS.faqHeadline || 'Frequently Asked Questions'
    );
    setFaqSubtitle(settings.faqSubtitle || DEFAULT_WEBSITE_SETTINGS.faqSubtitle || '');
    setFaqs(settings.faqs || []);
    setCorporateContactCard({
      ...DEFAULT_WEBSITE_SETTINGS.corporateContactCard!,
      ...(settings.corporateContactCard || {}),
    });
    setNeedAssistanceCard({
      ...DEFAULT_WEBSITE_SETTINGS.needAssistanceCard!,
      ...(settings.needAssistanceCard || {}),
    });
  }, [settings]);

  useEffect(() => {
    if (section === 'careers') {
      getAllJobApplications()
        .then(setJobApplications)
        .catch(() => setJobApplications([]));
    } else if (section === 'homepage') {
      getPublicStats()
        .then((pubStats) => {
          setStatItems(
            resolvePublicStatItems(pubStats, {
              totalCourses: 0,
              registeredStudents: 0,
              expertInstructors: 0,
              successfulEnrollments: 0,
            })
          );
        })
        .catch(() => {});
    }
  }, [section]);

  const handleLoadLiveCounts = async () => {
    setResettingStats(true);
    setStatsCardMsg(null);
    setStatsCardError(null);
    try {
      const [u, inst, crs, enrs] = await Promise.all([
        getAllUsers(),
        getAllInstructors(),
        getAllCourses(),
        getAllEnrollments(),
      ]);
      const defaults = buildDefaultPublicStatItems({
        totalCourses: crs.filter((c) => c.published).length,
        registeredStudents: u.filter((usr) => usr.role === 'student').length,
        expertInstructors: inst.filter((i) => i.status === 'active').length,
        successfulEnrollments: enrs.filter((e) => e.enrollmentStatus !== 'suspended').length,
      });
      setStatItems(defaults);
      setStatsCardMsg('Loaded live database counts. Click Save Counters or Publish to save.');
    } catch (err) {
      setStatsCardError(
        err instanceof Error ? err.message : 'Unable to load live database counts.'
      );
    } finally {
      setResettingStats(false);
    }
  };

  const handleSaveStatsCard = async (itemsToSave: PublicStatItem[]) => {
    setSaving(true);
    setStatsCardMsg(null);
    setStatsCardError(null);
    try {
      const payload = buildPublicStatsPayload(itemsToSave);
      await syncPublicStats(payload);
      setStatItems(payload.items || []);
      setStatsCardMsg('Homepage statistics saved to Firestore.');
    } catch (err) {
      setStatsCardError(
        err instanceof Error ? err.message : 'Unable to save homepage statistics.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);
    setSaveErrorMsg(null);
    try {
      const cleanedOpenings = careersOpenings
        .filter((job) => job.title.trim())
        .map((job) => ({
          id: job.id || makeId('job'),
          title: job.title.trim(),
          department: job.department.trim() || 'Academics',
          location: job.location.trim() || 'Remote / Hybrid',
          type: job.type || 'Full-Time',
          experience: job.experience.trim() || '1+ Years',
          description: job.description.trim(),
          applyUrl: (job.applyUrl || '').trim(),
          active: job.active !== false,
        }));

      const cleanedPosts = blogPosts
        .filter((post) => post.title.trim())
        .map((post) => ({
          id: post.id || makeId('blog'),
          slug: post.slug.trim() ? normalizeCustomSlug(post.slug) : slugify(post.title.trim()),
          title: post.title.trim(),
          category: post.category.trim() || 'Insights',
          author: post.author.trim() || "Professional's Academy Faculty",
          publishedDate: post.publishedDate.trim() || new Date().toISOString().slice(0, 10),
          readTime: post.readTime.trim() || '4 min read',
          coverImage: (post.coverImage || '').trim(),
          excerpt: post.excerpt.trim(),
          content: post.content.trim(),
          published: post.published !== false,
        }));

      const cleanedPartners: PartnerItem[] = partners
        .filter((p) => p.name.trim() || (p.logoUrl || '').trim())
        .map((p) => ({
          id: p.id || makeId('prt'),
          name: p.name.trim().slice(0, 160),
          role: (p.role || '').trim().slice(0, 160),
          website: (p.website || '').trim()
            ? sanitizeSocialUrl((p.website || '').trim()) || ''
            : '',
          logoUrl: (p.logoUrl || '').trim().slice(0, 400000),
          visible: p.visible !== false,
        }));
      const resolvedPartnersCfg = resolvePartnersSectionConfig(partnersSection);
      const cleanedPartnersSection: PartnersSectionConfig = {
        ...resolvedPartnersCfg,
        eyebrow: resolvedPartnersCfg.eyebrow.trim().slice(0, 120),
        title: (resolvedPartnersCfg.title.trim() || 'Our Partners').slice(0, 120),
        subtitle: resolvedPartnersCfg.subtitle.trim().slice(0, 300),
      };

      const cleanedTestimonials: TestimonialItem[] = testimonials
        .filter((t) => t.name.trim() && t.quote.trim())
        .map((t) => ({
          id: t.id || makeId('out'),
          name: t.name.trim().slice(0, 120),
          role: (t.role || '').trim().slice(0, 120),
          organization: (t.organization || '').trim().slice(0, 160),
          courseTitle: (t.courseTitle || '').trim().slice(0, 180),
          quote: t.quote.trim().slice(0, 1000),
          photoUrl: (t.photoUrl || '').trim().slice(0, 400000),
          isDemo: Boolean(t.isDemo),
        }));

      const cleanedWhyChoose: WhyChooseCardItem[] = whyChooseCards
        .filter((c) => c.title.trim() || c.description.trim())
        .map((c) => ({
          id: c.id || makeId('wc'),
          icon: c.icon || 'graduation',
          title: c.title.trim().slice(0, 120),
          description: c.description.trim().slice(0, 350),
        }));

      const cleanedJourneySteps: LearningJourneyStep[] = learningPathSteps
        .filter((s) => s.title.trim() || s.description.trim())
        .map((s, idx) => ({
          step: String(idx + 1).padStart(2, '0'),
          title: s.title.trim().slice(0, 120),
          description: s.description.trim().slice(0, 400),
        }));

      await saveWebsiteSettings({
        siteName: settings.siteName?.trim() || DEFAULT_WEBSITE_SETTINGS.siteName,
        tagline: settings.tagline?.trim() || DEFAULT_WEBSITE_SETTINGS.tagline,
        footerCopyright: footerCopyright.trim().slice(0, 300),
        heroTitle: heroTitle.trim(),
        heroSubtitle: heroSubtitle.trim(),
        heroBadge: heroBadge.trim(),
        promoBanner: promoBanner.trim(),
        popupBannerEnabled,
        popupBannerBadge: popupBannerBadge.trim(),
        popupBannerTitle: popupBannerTitle.trim(),
        popupBannerMessage: popupBannerMessage.trim(),
        popupBannerImage: popupBannerImage.trim(),
        popupBannerCtaText: popupBannerCtaText.trim(),
        popupBannerCtaLink: popupBannerCtaLink.trim() || '/courses',
        tutorialsSectionTitle: tutorialsSectionTitle.trim() || 'Focused Video Tutorials',
        tutorialsSectionSubtitle: tutorialsSectionSubtitle.trim(),
        whyChooseSectionTitle: whyChooseSectionTitle.trim() || "Why Choose Professional's Academy?",
        whyChooseSectionSubtitle: whyChooseSectionSubtitle.trim(),
        whyChooseCards: cleanedWhyChoose,
        learningJourneyTitle: learningJourneyTitle.trim() || 'Your Learning Journey',
        learningJourneySubtitle: learningJourneySubtitle.trim(),
        learningPathSteps: cleanedJourneySteps,
        aboutStory: aboutStory.trim(),
        aboutMission: aboutMission.trim(),
        aboutVision: aboutVision.trim(),
        aboutMethodology: aboutMethodology.trim(),
        aboutApproach: aboutApproach.trim(),
        whyChooseUs: whyChooseUs.map((w) => w.trim()).filter(Boolean),
        achievements: achievements
          .map((a) => ({ label: a.label.trim(), value: a.value.trim() }))
          .filter((a) => a.label && a.value),
        teamMembers: teamMembers
          .map((m) => ({
            id: m.id || makeId('team'),
            name: m.name.trim(),
            role: m.role.trim(),
            bio: m.bio.trim(),
            photo: (m.photo || '').trim(),
            photoFit: m.photoFit === 'contain' ? ('contain' as const) : ('cover' as const),
            photoPosX:
              typeof m.photoPosX === 'number' && Number.isFinite(m.photoPosX)
                ? Math.min(100, Math.max(0, Math.round(m.photoPosX)))
                : 50,
            photoPosY:
              typeof m.photoPosY === 'number' && Number.isFinite(m.photoPosY)
                ? Math.min(100, Math.max(0, Math.round(m.photoPosY)))
                : 15,
            photoZoom:
              typeof m.photoZoom === 'number' && Number.isFinite(m.photoZoom)
                ? Math.min(2, Math.max(0.8, Number(m.photoZoom.toFixed(2))))
                : 1,
            photoBgColor: (m.photoBgColor || '#F1F5F9').trim().slice(0, 30),
            hidden: Boolean(m.hidden),
            linkedinUrl: (m.linkedinUrl || '').trim(),
            twitterUrl: (m.twitterUrl || '').trim(),
            email: (m.email || '').trim(),
          }))
          .filter((m) => m.name),
        aboutSections: resolveAboutSections(aboutSections, settings),
        subscriptionPlans: [],
        partners: cleanedPartners,
        partnersSection: cleanedPartnersSection,
        testimonials: cleanedTestimonials,
        contactHeadline: contactHeadline.trim(),
        contactSubtitle: contactSubtitle.trim(),
        contactPageLayout: resolveContactPageLayout(contactPageLayout, settings),
        contactDocumentSections: resolveDocumentSections(contactDocumentSections),
        officeHours: officeHours.trim(),
        contactEmail: contactEmail.trim(),
        enquiryEmail: enquiryEmail.trim(),
        inquiryEmail: inquiryEmail.trim(),
        contactPhone: contactPhone.trim(),
        whatsappNumber: whatsappNumber.trim(),
        address: address.trim(),
        mapLat: Number(mapLat),
        mapLng: Number(mapLng),
        privacyPolicy: privacyPolicy.trim(),
        termsConditions: termsConditions.trim(),
        refundPolicy: refundPolicy.trim(),
        cancellationPolicy: cancellationPolicy.trim(),
        courseAgreementTitle: courseAgreementTitle.trim().slice(0, 180),
        courseAgreementUrl: courseAgreementUrl.trim().slice(0, 400000),
        courseAgreementBody: courseAgreementBody.trim().slice(0, 12000),
        careersHeadline: careersHeadline.trim(),
        careersSubtitle: careersSubtitle.trim(),
        careersIntro: careersIntro.trim(),
        careersEmail: careersEmail.trim(),
        careersOpenings: cleanedOpenings,
        blogHeadline: blogHeadline.trim(),
        blogSubtitle: blogSubtitle.trim(),
        blogPosts: cleanedPosts,
        faqHeadline: faqHeadline.trim().slice(0, 160) || 'Frequently Asked Questions',
        faqSubtitle: faqSubtitle.trim().slice(0, 300),
        faqs: faqs
          .filter((f) => f.question.trim() || f.answer.trim())
          .map((f) => ({
            question: f.question.trim().slice(0, 300),
            answer: f.answer.trim().slice(0, 2000),
          })),
        corporateContactCard: {
          enabled: corporateContactCard.enabled !== false,
          showOnPrivacy: corporateContactCard.showOnPrivacy !== false,
          showOnTerms: corporateContactCard.showOnTerms !== false,
          showOnRefund: corporateContactCard.showOnRefund !== false,
          showOnAgreements: corporateContactCard.showOnAgreements !== false,
          cardTitle: (corporateContactCard.cardTitle || '').trim().slice(0, 140),
          organizationLabel: (corporateContactCard.organizationLabel || '').trim().slice(0, 60),
          organizationName: (corporateContactCard.organizationName || '').trim().slice(0, 140),
          organizationSubtext: (corporateContactCard.organizationSubtext || '').trim().slice(0, 180),
          supportDeskLabel: (corporateContactCard.supportDeskLabel || '').trim().slice(0, 60),
          supportEmail: (corporateContactCard.supportEmail || '').trim().slice(0, 140),
          supportPhone: (corporateContactCard.supportPhone || '').trim().slice(0, 60),
          addressLabel: (corporateContactCard.addressLabel || '').trim().slice(0, 80),
          officeAddress: (corporateContactCard.officeAddress || '').trim().slice(0, 300),
          hoursLabel: (corporateContactCard.hoursLabel || '').trim().slice(0, 60),
          supportHours: (corporateContactCard.supportHours || '').trim().slice(0, 140),
          extraNote: (corporateContactCard.extraNote || '').trim().slice(0, 500),
        },
        needAssistanceCard: {
          enabled: needAssistanceCard.enabled !== false,
          showOnPrivacy: needAssistanceCard.showOnPrivacy !== false,
          showOnTerms: needAssistanceCard.showOnTerms !== false,
          showOnRefund: needAssistanceCard.showOnRefund !== false,
          showOnAgreements: needAssistanceCard.showOnAgreements !== false,
          title: (needAssistanceCard.title || '').trim().slice(0, 100),
          description: (needAssistanceCard.description || '').trim().slice(0, 300),
          email: (needAssistanceCard.email || '').trim().slice(0, 140),
          phone: (needAssistanceCard.phone || '').trim().slice(0, 60),
          ctaLabel: (needAssistanceCard.ctaLabel || '').trim().slice(0, 60),
          ctaUrl: (needAssistanceCard.ctaUrl || '').trim().slice(0, 300),
        },
        ...(section === 'homepage'
          ? {
              heroCard: {
                enabled: heroCard.enabled !== false,
                cardSize: (
                  ['compact', 'standard', 'large', 'xlarge', 'full'].includes(
                    heroCard.cardSize || ''
                  )
                    ? heroCard.cardSize
                    : 'large'
                ) as HeroShowcaseCardConfig['cardSize'],
                aspectRatio: (
                  ['auto', '4/3', '3/2', '16/10', '16/9', '1/1'].includes(
                    heroCard.aspectRatio || ''
                  )
                    ? heroCard.aspectRatio
                    : '4/3'
                ) as HeroShowcaseCardConfig['aspectRatio'],
                minHeightPx: Math.min(
                  760,
                  Math.max(260, Number(heroCard.minHeightPx ?? 440))
                ),
                imageUrl: (heroCard.imageUrl ?? '').trim().slice(0, 400000),
                imageAlt: (heroCard.imageAlt || '').trim().slice(0, 200),
                imageFit: heroCard.imageFit === 'contain' ? 'contain' : 'cover',
                backgroundType: heroCard.backgroundType === 'gradient' ? 'gradient' : 'solid',
                backgroundColor: (heroCard.backgroundColor || '#0B1F3A').trim().slice(0, 20),
                gradientFrom: (heroCard.gradientFrom || '#0B1F3A').trim().slice(0, 20),
                gradientTo: (heroCard.gradientTo || '#1D4ED8').trim().slice(0, 20),
                gradientDirection: heroCard.gradientDirection || 'to-br',
                overlayEnabled: heroCard.overlayEnabled !== false,
                overlayColor: (heroCard.overlayColor || '#0B1120').trim().slice(0, 20),
                showCaption: heroCard.showCaption !== false,
                captionBadge: (heroCard.captionBadge ?? '').trim().slice(0, 140),
                captionTitle: (heroCard.captionTitle ?? '').trim().slice(0, 280),
                captionBadgeColor: (heroCard.captionBadgeColor || '#FCD34D').trim().slice(0, 20),
                captionTextColor: (heroCard.captionTextColor || '#FFFFFF').trim().slice(0, 20),
                borderColor: (heroCard.borderColor ?? '').trim().slice(0, 20),
                autoPlay: heroCard.autoPlay !== false,
                slideIntervalSec: Math.min(
                  12,
                  Math.max(2, Number(heroCard.slideIntervalSec ?? 4))
                ),
                transitionStyle: heroCard.transitionStyle === 'fade' ? 'fade' : 'slide',
                showControls: heroCard.showControls !== false,
                slides: Array.isArray(heroCard.slides)
                  ? heroCard.slides
                      .slice(0, 10)
                      .filter(
                        (s) =>
                          s &&
                          ((s.imageUrl || '').trim().length > 0 ||
                            (s.captionBadge || '').trim().length > 0 ||
                            (s.captionTitle || '').trim().length > 0)
                      )
                      .map((s) => ({
                        id: (s.id || makeId('slide')).trim().slice(0, 64),
                        imageUrl: (s.imageUrl || '').trim().slice(0, 400000),
                        imageAlt: (s.imageAlt || '').trim().slice(0, 200),
                        captionBadge: (s.captionBadge || '').trim().slice(0, 140),
                        captionTitle: (s.captionTitle || '').trim().slice(0, 280),
                      }))
                  : [],
              },
              heroBackground: {
                imageUrl: (heroBackground.imageUrl ?? '').trim().slice(0, 400000),
                imageOpacity: Math.min(100, Math.max(0, Number(heroBackground.imageOpacity ?? 20))),
                backgroundType:
                  heroBackground.backgroundType === 'gradient' ? 'gradient' : 'solid',
                backgroundColor: (heroBackground.backgroundColor || '#0B1120').trim().slice(0, 20),
                gradientFrom: (heroBackground.gradientFrom || '#0B1120').trim().slice(0, 20),
                gradientTo: (heroBackground.gradientTo || '#1E293B').trim().slice(0, 20),
                overlayOpacity: Math.min(
                  100,
                  Math.max(0, Number(heroBackground.overlayOpacity ?? 85))
                ),
              },
              designSettings: {
                ...(settings.designSettings || { segments: {} }),
                segments: {
                  ...(settings.designSettings?.segments || {}),
                  heroEyebrow: heroEyebrowStyle,
                },
              },
            }
          : {}),
      });

      if (section === 'homepage') {
        const emptyStat = statItems.find((item) => !item.label.trim());
        if (emptyStat) {
          throw new Error('Please enter a Field Name for every Homepage Impact Counter before saving.');
        }
        const payload = buildPublicStatsPayload(statItems);
        await syncPublicStats(payload);
        setStatItems(payload.items || []);
      }

      if (firebaseUser) {
        void writeAuditLog({
          adminId: firebaseUser.uid,
          adminEmail: firebaseUser.email || '',
          action: `Updated Website CMS (${section})`,
          resourceType: 'websiteSettings',
          resourceId: 'main',
        });
        void logUserActivity({
          action: `Saved CMS Section: ${section}`,
          category: 'admin',
          userId: firebaseUser.uid,
          userEmail: firebaseUser.email || '',
          resourceType: 'websiteSettings',
          resourceId: 'main',
        });
      }

      await refreshSettings();
      setPopupUploadMsg(null);
      setStatusMsg('Website CMS content published to Firestore.');
    } catch (err) {
      setSaveErrorMsg(
        err instanceof Error
          ? err.message
          : 'Unable to publish Website CMS changes. Please try again.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSeedDemo = async () => {
    setSeedBusy(true);
    setStatusMsg(null);
    setSaveErrorMsg(null);
    try {
      const report = await seedDemoDataToFirestore();
      await refreshSettings();
      const preservedNote =
        report.collectionsPreserved.length > 0
          ? ` Preserved existing: ${report.collectionsPreserved.join(', ')}.`
          : '';
      if (firebaseUser) {
        void writeAuditLog({
          adminId: firebaseUser.uid,
          adminEmail: firebaseUser.email || '',
          action: 'Initialized Complete Firebase Database',
          resourceType: 'database',
          resourceId: 'full-catalog',
          details: `Wrote ${report.totalDocsWritten} docs across ${report.collectionsSeeded.length} collections.${preservedNote}`,
        });
        void logUserActivity({
          action: 'Initialized Complete Firebase Database',
          category: 'admin',
          userId: firebaseUser.uid,
          userEmail: firebaseUser.email || '',
          resourceType: 'database',
          resourceId: 'full-catalog',
        });
      }
      setStatusMsg(
        `Complete Firebase database ready: synced ${report.totalDocsWritten} documents across ${report.collectionsSeeded.length} collections (${report.collectionsSeeded.join(', ')}).${preservedNote}`
      );
    } catch (err) {
      setSaveErrorMsg(err instanceof Error ? err.message : 'Unable to initialize database.');
    } finally {
      setSeedBusy(false);
    }
  };

  const handleVerifyDb = async () => {
    setSeedBusy(true);
    setStatusMsg(null);
    setSaveErrorMsg(null);
    try {
      const counts = await verifyDatabaseCollections();
      const summary = Object.entries(counts)
        .map(([k, v]) => `${k}: ${v < 0 ? 'restricted' : v}`)
        .join(' · ');
      setStatusMsg(`Database snapshot — ${summary}`);
    } catch (err) {
      setSaveErrorMsg(err instanceof Error ? err.message : 'Unable to verify database collections.');
    } finally {
      setSeedBusy(false);
    }
  };

  const handleRemoveDemo = async () => {
    setSeedBusy(true);
    setStatusMsg(null);
    try {
      const count = await removeDemoDataFromFirestore();
      setStatusMsg(`Removed ${count} demo catalog records.`);
    } finally {
      setSeedBusy(false);
    }
  };

  return (
    <AdminShell title={meta.title}>
      <div className="space-y-6">
        {section === 'homepage' && (
          <>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <Database className="w-5 h-5 text-[#1D4ED8] shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Firebase Database Initialization &amp; Demo Catalog
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Initialize all Firestore collections (admins, users, categories, instructors, courses, bundles, tutorials, curriculum, mock tests, coupon, settings, stats), or clear flagged demo records.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={seedBusy}
                  onClick={handleSeedDemo}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#0B1F3A] text-white hover:bg-[#1D4ED8] disabled:opacity-50"
                >
                  {seedBusy ? 'Working...' : 'Initialize Complete Firebase DB'}
                </button>
                <button
                  type="button"
                  disabled={seedBusy}
                  onClick={handleVerifyDb}
                  className="px-3.5 py-2 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[#1D4ED8] hover:text-[#1D4ED8] disabled:opacity-50"
                >
                  Verify DB
                </button>
                <button
                  type="button"
                  disabled={seedBusy}
                  onClick={handleRemoveDemo}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-red-200 dark:border-red-900 text-red-600"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Remove Demo Data
                </button>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white font-display">
                Separate Editable Service &amp; Policy Pages
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-2.5 text-xs">
                {[
                  { to: '/admin/cms/about', label: 'About Us' },
                  { to: '/admin/cms/leadership', label: 'Leadership & Faculty' },
                  { to: '/admin/cms/contact', label: 'Contact Page' },
                  { to: '/admin/cms/careers', label: 'Careers' },
                  { to: '/admin/cms/blog', label: 'Blog' },
                  { to: '/admin/cms/faq', label: 'FAQ Manager' },
                  { to: '/admin/cms/refund-policy', label: 'Refund & Returns' },
                  { to: '/admin/cms/terms', label: 'Terms & Conditions' },
                  { to: '/admin/cms/privacy-policy', label: 'Privacy Policy' },
                  { to: '/admin/cms/agreements', label: 'Agreements' },
                ].map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    className="px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 hover:border-[#1D4ED8] hover:text-[#1D4ED8] font-semibold text-center transition-colors"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            </div>
          </>
        )}

        {statusMsg && (
          <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-800 dark:text-emerald-200">
            {statusMsg}
          </div>
        )}

        {saveErrorMsg && (
          <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs font-semibold text-red-700 dark:text-red-300">
            {saveErrorMsg}
          </div>
        )}

        <form
          onSubmit={handleSave}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-6 text-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h2 className="text-sm font-bold font-display text-slate-900 dark:text-white flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#1D4ED8]" />
                {meta.title}
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {meta.subtitle}
              </p>
            </div>
            <a
              href={meta.liveHref}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-[#1D4ED8] hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              {meta.liveLabel}
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          {/* SECTION: REFUND & RETURNS POLICY */}
          {section === 'refund-policy' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
                <p className="text-[11px] text-slate-600 dark:text-slate-300">
                  Use numbered headings (<code className="font-mono">1. Section Title</code>) or{' '}
                  <code className="font-mono">## Heading</code> to organize policy sections, and{' '}
                  <code className="font-mono">- </code> for bullet points.
                </p>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setRefundPolicy(DEFAULT_WEBSITE_SETTINGS.refundPolicy);
                      setCancellationPolicy(DEFAULT_WEBSITE_SETTINGS.cancellationPolicy);
                      setStatusMsg(
                        'Loaded structured Refund & Returns reference template. Click Save Changes to publish.'
                      );
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 text-[11px] font-semibold hover:bg-amber-100"
                  >
                    <RefreshCw className="w-3 h-3" />
                    Load Reference Template
                  </button>
                  <button
                    type="button"
                    onClick={() => setPolicyPreview((p) => !p)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-semibold"
                  >
                    <Eye className="w-3 h-3" />
                    {policyPreview ? 'Edit Text' : 'Preview Layout'}
                  </button>
                </div>
              </div>

              {policyPreview ? (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 divide-y divide-slate-200 dark:divide-slate-800">
                  {parsePolicySections(
                    cancellationPolicy.trim()
                      ? `${refundPolicy}\n\n## Cancellation Policy\n${cancellationPolicy}`
                      : refundPolicy,
                    'Refund & Returns Policy'
                  ).map((sec) => (
                    <div key={sec.id} className="p-4 space-y-2">
                      <h4 className="text-sm font-bold text-[#0B1F3A] dark:text-white font-display">
                        {sec.heading}
                      </h4>
                      {sec.blocks.map((b, bi) =>
                        b.type === 'paragraph' ? (
                          <p key={bi} className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                            {b.text}
                          </p>
                        ) : (
                          <ul key={bi} className="list-disc pl-5 space-y-1 text-xs text-slate-700 dark:text-slate-300">
                            {b.items.map((it, ii) => (
                              <li key={ii}>{it}</li>
                            ))}
                          </ul>
                        )
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <>
                  <div>
                    <label className="block font-semibold mb-1.5">Refund &amp; Returns Policy</label>
                    <textarea
                      rows={16}
                      value={refundPolicy}
                      onChange={(e) => setRefundPolicy(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 leading-relaxed font-sans"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1.5">
                      Cancellation Policy (Displayed on Refund &amp; Returns Page)
                    </label>
                    <textarea
                      rows={8}
                      value={cancellationPolicy}
                      onChange={(e) => setCancellationPolicy(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 leading-relaxed font-sans"
                    />
                  </div>
                </>
              )}

              <PolicySupportCardsEditor
                corporateCard={corporateContactCard}
                onChangeCorporateCard={setCorporateContactCard}
                assistanceCard={needAssistanceCard}
                onChangeAssistanceCard={setNeedAssistanceCard}
              />
            </div>
          )}

          {/* SECTION: TERMS & CONDITIONS */}
          {section === 'terms' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
                <p className="text-[11px] text-slate-600 dark:text-slate-300">
                  Use numbered headings (<code className="font-mono">1. Section Title</code>) or{' '}
                  <code className="font-mono">## Heading</code> to organize policy sections, and{' '}
                  <code className="font-mono">- </code> for bullet points.
                </p>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setTermsConditions(DEFAULT_WEBSITE_SETTINGS.termsConditions);
                      setStatusMsg(
                        'Loaded structured Terms & Conditions reference template. Click Save Changes to publish.'
                      );
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 text-[11px] font-semibold hover:bg-amber-100"
                  >
                    <RefreshCw className="w-3 h-3" />
                    Load Reference Template
                  </button>
                  <button
                    type="button"
                    onClick={() => setPolicyPreview((p) => !p)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-semibold"
                  >
                    <Eye className="w-3 h-3" />
                    {policyPreview ? 'Edit Text' : 'Preview Layout'}
                  </button>
                </div>
              </div>

              {policyPreview ? (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 divide-y divide-slate-200 dark:divide-slate-800">
                  {parsePolicySections(termsConditions, 'Terms & Conditions').map((sec) => (
                    <div key={sec.id} className="p-4 space-y-2">
                      <h4 className="text-sm font-bold text-[#0B1F3A] dark:text-white font-display">
                        {sec.heading}
                      </h4>
                      {sec.blocks.map((b, bi) =>
                        b.type === 'paragraph' ? (
                          <p key={bi} className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                            {b.text}
                          </p>
                        ) : (
                          <ul key={bi} className="list-disc pl-5 space-y-1 text-xs text-slate-700 dark:text-slate-300">
                            {b.items.map((it, ii) => (
                              <li key={ii}>{it}</li>
                            ))}
                          </ul>
                        )
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div>
                  <label className="block font-semibold mb-1.5">Terms &amp; Conditions</label>
                  <textarea
                    rows={20}
                    value={termsConditions}
                    onChange={(e) => setTermsConditions(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 leading-relaxed font-sans"
                  />
                </div>
              )}

              <PolicySupportCardsEditor
                corporateCard={corporateContactCard}
                onChangeCorporateCard={setCorporateContactCard}
                assistanceCard={needAssistanceCard}
                onChangeAssistanceCard={setNeedAssistanceCard}
              />
            </div>
          )}

          {/* SECTION: PRIVACY POLICY */}
          {section === 'privacy-policy' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
                <p className="text-[11px] text-slate-600 dark:text-slate-300">
                  Use numbered headings (<code className="font-mono">1. Section Title</code>) or{' '}
                  <code className="font-mono">## Heading</code> to organize policy sections, and{' '}
                  <code className="font-mono">- </code> for bullet points.
                </p>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setPrivacyPolicy(DEFAULT_WEBSITE_SETTINGS.privacyPolicy);
                      setStatusMsg(
                        'Loaded structured Privacy Policy reference template. Click Save Changes to publish.'
                      );
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 text-[11px] font-semibold hover:bg-amber-100"
                  >
                    <RefreshCw className="w-3 h-3" />
                    Load Reference Template
                  </button>
                  <button
                    type="button"
                    onClick={() => setPolicyPreview((p) => !p)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-semibold"
                  >
                    <Eye className="w-3 h-3" />
                    {policyPreview ? 'Edit Text' : 'Preview Layout'}
                  </button>
                </div>
              </div>

              {policyPreview ? (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 divide-y divide-slate-200 dark:divide-slate-800">
                  {parsePolicySections(privacyPolicy, 'Privacy Policy').map((sec) => (
                    <div key={sec.id} className="p-4 space-y-2">
                      <h4 className="text-sm font-bold text-[#0B1F3A] dark:text-white font-display">
                        {sec.heading}
                      </h4>
                      {sec.blocks.map((b, bi) =>
                        b.type === 'paragraph' ? (
                          <p key={bi} className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                            {b.text}
                          </p>
                        ) : (
                          <ul key={bi} className="list-disc pl-5 space-y-1 text-xs text-slate-700 dark:text-slate-300">
                            {b.items.map((it, ii) => (
                              <li key={ii}>{it}</li>
                            ))}
                          </ul>
                        )
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div>
                  <label className="block font-semibold mb-1.5">Privacy Policy</label>
                  <textarea
                    rows={20}
                    value={privacyPolicy}
                    onChange={(e) => setPrivacyPolicy(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 leading-relaxed font-sans"
                  />
                </div>
              )}

              <PolicySupportCardsEditor
                corporateCard={corporateContactCard}
                onChangeCorporateCard={setCorporateContactCard}
                assistanceCard={needAssistanceCard}
                onChangeAssistanceCard={setNeedAssistanceCard}
              />
            </div>
          )}

          {/* SECTION: AGREEMENTS */}
          {section === 'agreements' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
                <p className="text-[11px] text-slate-600 dark:text-slate-300">
                  Appears across all course pages &amp; at <code className="font-mono">/agreements</code>. Use numbered headings (<code className="font-mono">1. Section Title</code>) or <code className="font-mono">## Heading</code> to organize sections.
                </p>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setCourseAgreementTitle(
                        DEFAULT_WEBSITE_SETTINGS.courseAgreementTitle ||
                          'Student Enrollment & Course Learning Agreement'
                      );
                      setCourseAgreementBody(DEFAULT_WEBSITE_SETTINGS.courseAgreementBody || '');
                      setStatusMsg(
                        'Loaded structured Agreement Copy reference template. Click Save Changes to publish.'
                      );
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 text-[11px] font-semibold hover:bg-amber-100"
                  >
                    <RefreshCw className="w-3 h-3" />
                    Load Reference Template
                  </button>
                  <button
                    type="button"
                    onClick={() => setPolicyPreview((p) => !p)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-semibold"
                  >
                    <Eye className="w-3 h-3" />
                    {policyPreview ? 'Edit Text' : 'Preview Layout'}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold mb-1.5">Agreement Title</label>
                  <input
                    value={courseAgreementTitle}
                    onChange={(e) => setCourseAgreementTitle(e.target.value)}
                    maxLength={180}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1.5">Agreement Copy PDF URL (Optional)</label>
                  <div className="flex gap-2">
                    <input
                      value={courseAgreementUrl}
                      onChange={(e) => setCourseAgreementUrl(e.target.value)}
                      maxLength={400000}
                      placeholder="https://.../agreement.pdf or upload"
                      className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                    <label className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 cursor-pointer flex items-center gap-1">
                      <Upload className="w-3.5 h-3.5" />
                      Upload PDF
                      <input
                        type="file"
                        accept=".pdf,application/pdf,.doc,.docx"
                        className="hidden"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          setSaveErrorMsg(null);
                          try {
                            const { url } = await uploadDocumentOrMediaWithFallback(
                              'courses/agreements',
                              f
                            );
                            setCourseAgreementUrl(url);
                          } catch (err) {
                            setSaveErrorMsg(
                              err instanceof Error
                                ? err.message
                                : 'Unable to upload Agreement PDF.'
                            );
                          } finally {
                            e.target.value = '';
                          }
                        }}
                      />
                    </label>
                  </div>
                </div>
              </div>

              {policyPreview ? (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 divide-y divide-slate-200 dark:divide-slate-800">
                  {parsePolicySections(courseAgreementBody, courseAgreementTitle || 'Agreements').map(
                    (sec) => (
                      <div key={sec.id} className="p-4 space-y-2">
                        <h4 className="text-sm font-bold text-[#0B1F3A] dark:text-white font-display">
                          {sec.heading}
                        </h4>
                        {sec.blocks.map((b, bi) =>
                          b.type === 'paragraph' ? (
                            <p key={bi} className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                              {b.text}
                            </p>
                          ) : (
                            <ul key={bi} className="list-disc pl-5 space-y-1 text-xs text-slate-700 dark:text-slate-300">
                              {b.items.map((it, ii) => (
                                <li key={ii}>{it}</li>
                              ))}
                            </ul>
                          )
                        )}
                      </div>
                    )
                  )}
                </div>
              ) : (
                <div>
                  <label className="block font-semibold mb-1.5">Agreement Copy Body</label>
                  <textarea
                    rows={16}
                    value={courseAgreementBody}
                    onChange={(e) => setCourseAgreementBody(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 leading-relaxed font-sans"
                  />
                </div>
              )}

              <PolicySupportCardsEditor
                corporateCard={corporateContactCard}
                onChangeCorporateCard={setCorporateContactCard}
                assistanceCard={needAssistanceCard}
                onChangeAssistanceCard={setNeedAssistanceCard}
              />
            </div>
          )}

          {/* SECTION: ABOUT US */}
          {section === 'about' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
                <h3 className="text-sm font-bold font-display">About Us Page Content</h3>
                <Link to="/about" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1D4ED8] hover:underline">
                  View About Us <ExternalLink className="w-3 h-3" />
                </Link>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold mb-1">About Us — Our Story</label>
                  <textarea
                    rows={4}
                    value={aboutStory}
                    onChange={(e) => setAboutStory(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Teaching Methodology</label>
                  <textarea
                    rows={4}
                    value={aboutMethodology}
                    onChange={(e) => setAboutMethodology(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Our Mission</label>
                  <textarea
                    rows={3}
                    value={aboutMission}
                    onChange={(e) => setAboutMission(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Our Vision</label>
                  <textarea
                    rows={3}
                    value={aboutVision}
                    onChange={(e) => setAboutVision(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">Learning Approach</label>
                <textarea
                  rows={2}
                  value={aboutApproach}
                  onChange={(e) => setAboutApproach(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>

              <div className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between">
                  <label className="font-semibold">Why Choose Us Highlights</label>
                  <button
                    type="button"
                    onClick={() => setWhyChooseUs((prev) => [...prev, ''])}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#1D4ED8] text-white font-semibold"
                  >
                    <Plus className="w-3 h-3" /> Add Point
                  </button>
                </div>
                {whyChooseUs.map((pt, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      value={pt}
                      onChange={(e) =>
                        setWhyChooseUs((prev) => prev.map((v, i) => (i === idx ? e.target.value : v)))
                      }
                      className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                    <button
                      type="button"
                      onClick={() => setWhyChooseUs((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label="Remove highlight"
                      className="p-2 text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Achievements / Impact Metrics */}
              <div className="space-y-2.5 pt-3 border-t border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between">
                  <label className="font-semibold">Key Achievements / Impact Metrics</label>
                  <button
                    type="button"
                    onClick={() => setAchievements((prev) => [...prev, { value: '', label: '' }])}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#1D4ED8] text-white font-semibold"
                  >
                    <Plus className="w-3 h-3" /> Add Metric
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {achievements.map((ach, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        placeholder="e.g. 10,000+"
                        value={ach.value}
                        onChange={(e) =>
                          setAchievements((prev) =>
                            prev.map((v, i) => (i === idx ? { ...v, value: e.target.value } : v))
                          )
                        }
                        className="w-28 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-semibold"
                      />
                      <input
                        placeholder="Label (e.g. Learners Trained)"
                        value={ach.label}
                        onChange={(e) =>
                          setAchievements((prev) =>
                            prev.map((v, i) => (i === idx ? { ...v, label: e.target.value } : v))
                          )
                        }
                        className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                      <button
                        type="button"
                        onClick={() => setAchievements((prev) => prev.filter((_, i) => i !== idx))}
                        aria-label="Remove metric"
                        className="p-2 text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Dynamic Reference Sections: Platform Spotlight, Pricing Plans, Meet Our Team Header */}
              <AboutSectionsEditor
                value={aboutSections}
                onChange={setAboutSections}
                siteName={settings.siteName}
              />

              {/* Academic Leadership & Faculty */}
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
                <div className="flex justify-end">
                  <Link
                    to="/admin/cms/leadership"
                    className="text-[11px] font-semibold text-[#1D4ED8] hover:underline"
                  >
                    Open Dedicated Leadership &amp; Faculty Manager →
                  </Link>
                </div>
                <LeadershipFacultyEditor
                  members={teamMembers}
                  onChange={setTeamMembers}
                  previewAspectRatio={aboutSections.teamSection.imageAspectRatio}
                  defaultFit={aboutSections.teamSection.imageFit}
                />
              </div>

              {/* Official Organization Contact Card (shared with About & Policy footers) */}
              <div className="space-y-3 pt-3 border-t border-slate-200 dark:border-slate-800">
                <p className="font-semibold">
                  Corporate &amp; Support Contact Details (Shown on About Us &amp; All Policy Pages)
                </p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Official Email
                    </label>
                    <input
                      type="email"
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Official Phone
                    </label>
                    <input
                      type="text"
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Support Hours
                    </label>
                    <input
                      type="text"
                      value={officeHours}
                      onChange={(e) => setOfficeHours(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    Registered Office Address
                  </label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
              </div>
            </div>
          )}

          {/* SECTION: ACADEMIC LEADERSHIP & FACULTY */}
          {section === 'leadership' && (
            <LeadershipFacultyEditor
              members={teamMembers}
              onChange={setTeamMembers}
              previewAspectRatio={aboutSections.teamSection.imageAspectRatio}
              defaultFit={aboutSections.teamSection.imageFit}
            />
          )}

          {/* SECTION: FAQ MANAGER */}
          {section === 'faq' && (
            <FaqManagerEditor
              headline={faqHeadline}
              onChangeHeadline={setFaqHeadline}
              subtitle={faqSubtitle}
              onChangeSubtitle={setFaqSubtitle}
              faqs={faqs}
              onChangeFaqs={setFaqs}
            />
          )}

          {/* SECTION: CONTACT PAGE */}
          {section === 'contact' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-[#1D4ED8]" />
                  <h3 className="text-sm font-bold font-display">Contact Page Copy &amp; Office Details</h3>
                </div>
                <Link to="/contact" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1D4ED8] hover:underline">
                  View Contact Page <ExternalLink className="w-3 h-3" />
                </Link>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold mb-1">Contact Page Headline</label>
                  <input
                    value={contactHeadline}
                    onChange={(e) => setContactHeadline(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Office Support Hours</label>
                  <input
                    value={officeHours}
                    onChange={(e) => setOfficeHours(e.target.value)}
                    placeholder="e.g. Monday – Saturday, 9:00 AM – 7:00 PM IST"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block font-semibold mb-1">Contact Page Subtitle</label>
                  <textarea
                    rows={2}
                    value={contactSubtitle}
                    onChange={(e) => setContactSubtitle(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Admissions / Support Email</label>
                  <input
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Enquiry Email</label>
                  <input
                    value={enquiryEmail}
                    onChange={(e) => setEnquiryEmail(e.target.value)}
                    placeholder="enquiry@mapeduseva.co.in"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Send an Inquiry Email</label>
                  <input
                    value={inquiryEmail}
                    onChange={(e) => setInquiryEmail(e.target.value)}
                    placeholder="info@mapeduseva.co.in"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Contact Phone</label>
                  <input
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">WhatsApp Number (with country code)</label>
                  <input
                    value={whatsappNumber}
                    onChange={(e) => setWhatsappNumber(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Campus Address</label>
                  <input
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Campus Map Latitude</label>
                  <input
                    type="number"
                    step="any"
                    value={mapLat}
                    onChange={(e) => setMapLat(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Campus Map Longitude</label>
                  <input
                    type="number"
                    step="any"
                    value={mapLng}
                    onChange={(e) => setMapLng(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
              </div>

              <ContactLayoutEditor
                value={contactPageLayout}
                onChange={setContactPageLayout}
                siteName={settings.siteName}
              />

              <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
                <DocumentSectionsEditor
                  title="Downloadable PDF & Document Sections (Contact Us Page)"
                  description="Create sections such as Agreements, Brochures, or Forms and upload downloadable PDFs/documents."
                  storageFolder="cms/contact-docs"
                  sections={contactDocumentSections}
                  onChange={setContactDocumentSections}
                  defaultNewSectionHeading="Agreements"
                  defaultNewSectionSubtitle="Read our course and faculty agreements. Click a document to open or download."
                />
              </div>
            </div>
          )}

          {/* SECTION: CAREERS */}
          {section === 'careers' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-[#1D4ED8]" />
                  <h3 className="text-sm font-bold font-display">Careers Page &amp; Job Openings</h3>
                </div>
                <div className="flex items-center gap-3">
                  <Link to="/careers" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1D4ED8] hover:underline">
                    View Careers Page <ExternalLink className="w-3 h-3" />
                  </Link>
                  <button
                    type="button"
                    onClick={() =>
                      setCareersOpenings((prev) => [
                        {
                          id: makeId('job'),
                          title: '',
                          department: 'Academics',
                          location: 'Remote / Hybrid',
                          type: 'Full-Time',
                          experience: '2+ Years',
                          description: '',
                          applyUrl: '',
                          active: true,
                        },
                        ...prev,
                      ])
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1D4ED8] text-white font-semibold"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Job Opening
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold mb-1">Careers Headline</label>
                  <input
                    value={careersHeadline}
                    onChange={(e) => setCareersHeadline(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Careers / HR Email</label>
                  <input
                    value={careersEmail}
                    onChange={(e) => setCareersEmail(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block font-semibold mb-1">Careers Subtitle</label>
                  <textarea
                    rows={2}
                    value={careersSubtitle}
                    onChange={(e) => setCareersSubtitle(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block font-semibold mb-1">Why Join Us Overview</label>
                  <textarea
                    rows={3}
                    value={careersIntro}
                    onChange={(e) => setCareersIntro(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
              </div>

              <div className="space-y-3 pt-2">
                {careersOpenings.map((job) => (
                  <div
                    key={job.id}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        {job.title || 'New Job Opening'}
                      </span>
                      <div className="flex items-center gap-3">
                        <label className="inline-flex items-center gap-1.5 font-medium cursor-pointer">
                          <input
                            type="checkbox"
                            checked={job.active}
                            onChange={(e) =>
                              setCareersOpenings((prev) =>
                                prev.map((j) => (j.id === job.id ? { ...j, active: e.target.checked } : j))
                              )
                            }
                          />
                          Active
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            setCareersOpenings((prev) => prev.filter((j) => j.id !== job.id))
                          }
                          aria-label="Remove job opening"
                          className="p-1 text-slate-400 hover:text-red-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div>
                        <label className="block font-semibold mb-1">Job Title</label>
                        <input
                          value={job.title}
                          onChange={(e) =>
                            setCareersOpenings((prev) =>
                              prev.map((j) => (j.id === job.id ? { ...j, title: e.target.value } : j))
                            )
                          }
                          placeholder="e.g. Python Curriculum Mentor"
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold mb-1">Department</label>
                        <input
                          value={job.department}
                          onChange={(e) =>
                            setCareersOpenings((prev) =>
                              prev.map((j) => (j.id === job.id ? { ...j, department: e.target.value } : j))
                            )
                          }
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold mb-1">Location</label>
                        <input
                          value={job.location}
                          onChange={(e) =>
                            setCareersOpenings((prev) =>
                              prev.map((j) => (j.id === job.id ? { ...j, location: e.target.value } : j))
                            )
                          }
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold mb-1">Employment Type</label>
                        <select
                          value={job.type}
                          onChange={(e) =>
                            setCareersOpenings((prev) =>
                              prev.map((j) =>
                                j.id === job.id
                                  ? { ...j, type: e.target.value as CareerOpening['type'] }
                                  : j
                              )
                            )
                          }
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        >
                          <option value="Full-Time">Full-Time</option>
                          <option value="Part-Time">Part-Time</option>
                          <option value="Contract">Contract</option>
                          <option value="Remote / Hybrid">Remote / Hybrid</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-semibold mb-1">Experience</label>
                        <input
                          value={job.experience}
                          onChange={(e) =>
                            setCareersOpenings((prev) =>
                              prev.map((j) => (j.id === job.id ? { ...j, experience: e.target.value } : j))
                            )
                          }
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold mb-1">External Apply URL (optional)</label>
                        <input
                          value={job.applyUrl || ''}
                          onChange={(e) =>
                            setCareersOpenings((prev) =>
                              prev.map((j) => (j.id === job.id ? { ...j, applyUrl: e.target.value } : j))
                            )
                          }
                          placeholder="Leave blank to use Contact / Email"
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                      </div>
                      <div className="md:col-span-3">
                        <label className="block font-semibold mb-1">Role Description</label>
                        <textarea
                          rows={2}
                          value={job.description}
                          onChange={(e) =>
                            setCareersOpenings((prev) =>
                              prev.map((j) => (j.id === job.id ? { ...j, description: e.target.value } : j))
                            )
                          }
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Submitted Job Applications Review */}
              <div className="pt-5 border-t border-slate-200 dark:border-slate-800 space-y-3">
                <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                  Submitted Candidate Applications ({jobApplications.length})
                </h4>
                {jobApplications.length === 0 ? (
                  <p className="text-slate-500">No applications submitted through the Careers modal yet.</p>
                ) : (
                  <div className="space-y-2.5">
                    {jobApplications.map((app) => (
                      <div
                        key={app.applicationId}
                        className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="space-y-1">
                          <p className="font-bold text-slate-900 dark:text-white">
                            {app.fullName} — <span className="text-[#1D4ED8]">{app.jobTitle}</span>
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {app.email} · {app.phone}
                            {sanitizeSafeDocHref(app.resumeUrl) && (
                              <>
                                {' · '}
                                <a
                                  href={sanitizeSafeDocHref(app.resumeUrl)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-[#1D4ED8] underline"
                                >
                                  Resume Link
                                </a>
                              </>
                            )}
                          </p>
                          <p className="text-slate-600 dark:text-slate-300">{app.coverLetter}</p>
                        </div>
                        <select
                          value={app.status}
                          onChange={async (e) => {
                            const nextStatus = e.target.value as JobApplication['status'];
                            await updateJobApplicationStatus(app.applicationId, nextStatus);
                            setJobApplications((prev) =>
                              prev.map((item) =>
                                item.applicationId === app.applicationId
                                  ? { ...item, status: nextStatus }
                                  : item
                              )
                            );
                          }}
                          className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-semibold capitalize shrink-0"
                        >
                          <option value="submitted">Submitted</option>
                          <option value="reviewed">Reviewed</option>
                          <option value="shortlisted">Shortlisted</option>
                          <option value="rejected">Rejected</option>
                        </select>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* SECTION: BLOG */}
          {section === 'blog' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <Newspaper className="w-4 h-4 text-[#1D4ED8]" />
                  <h3 className="text-sm font-bold font-display">Blog &amp; Academic Articles</h3>
                </div>
                <div className="flex items-center gap-3">
                  <Link to="/blog" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1D4ED8] hover:underline">
                    View Blog <ExternalLink className="w-3 h-3" />
                  </Link>
                  <button
                    type="button"
                    onClick={() =>
                      setBlogPosts((prev) => [
                        {
                          id: makeId('blog'),
                          slug: '',
                          title: '',
                          category: 'Study Strategy',
                          author: "Professional's Academy Faculty",
                          publishedDate: new Date().toISOString().slice(0, 10),
                          readTime: '5 min read',
                          coverImage: '',
                          excerpt: '',
                          content: '',
                          published: true,
                        },
                        ...prev,
                      ])
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1D4ED8] text-white font-semibold"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Blog Article
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold mb-1">Blog Page Headline</label>
                  <input
                    value={blogHeadline}
                    onChange={(e) => setBlogHeadline(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Blog Page Subtitle</label>
                  <input
                    value={blogSubtitle}
                    onChange={(e) => setBlogSubtitle(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
              </div>

              <div className="space-y-4 pt-2">
                {blogPosts.map((post) => (
                  <div
                    key={post.id}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        {post.title || 'New Blog Article'}
                      </span>
                      <div className="flex items-center gap-3">
                        <label className="inline-flex items-center gap-1.5 font-medium cursor-pointer">
                          <input
                            type="checkbox"
                            checked={post.published}
                            onChange={(e) =>
                              setBlogPosts((prev) =>
                                prev.map((p) => (p.id === post.id ? { ...p, published: e.target.checked } : p))
                              )
                            }
                          />
                          Published
                        </label>
                        <button
                          type="button"
                          onClick={() => setBlogPosts((prev) => prev.filter((p) => p.id !== post.id))}
                          aria-label="Remove blog post"
                          className="p-1 text-slate-400 hover:text-red-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div className="md:col-span-2">
                        <label className="block font-semibold mb-1">Article Title</label>
                        <input
                          value={post.title}
                          onChange={(e) =>
                            setBlogPosts((prev) =>
                              prev.map((p) =>
                                p.id === post.id
                                  ? {
                                      ...p,
                                      title: e.target.value,
                                      slug: p.slug || slugify(e.target.value),
                                    }
                                  : p
                              )
                            )
                          }
                          placeholder="e.g. Exam Preparation Roadmap 2026"
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold mb-1">URL Slug</label>
                        <input
                          value={post.slug}
                          onChange={(e) =>
                            setBlogPosts((prev) =>
                              prev.map((p) => (p.id === post.id ? { ...p, slug: e.target.value } : p))
                            )
                          }
                          placeholder="auto-generated-from-title"
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold mb-1">Category</label>
                        <input
                          value={post.category}
                          onChange={(e) =>
                            setBlogPosts((prev) =>
                              prev.map((p) => (p.id === post.id ? { ...p, category: e.target.value } : p))
                            )
                          }
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold mb-1">Author</label>
                        <input
                          value={post.author}
                          onChange={(e) =>
                            setBlogPosts((prev) =>
                              prev.map((p) => (p.id === post.id ? { ...p, author: e.target.value } : p))
                            )
                          }
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block font-semibold mb-1">Date</label>
                          <input
                            type="date"
                            value={post.publishedDate}
                            onChange={(e) =>
                              setBlogPosts((prev) =>
                                prev.map((p) =>
                                  p.id === post.id ? { ...p, publishedDate: e.target.value } : p
                                )
                              )
                            }
                            className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">Read Time</label>
                          <input
                            value={post.readTime}
                            onChange={(e) =>
                              setBlogPosts((prev) =>
                                prev.map((p) => (p.id === post.id ? { ...p, readTime: e.target.value } : p))
                              )
                            }
                            className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          />
                        </div>
                      </div>

                      <div className="md:col-span-3 space-y-2">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <label className="block font-semibold mb-1">Cover Image URL</label>
                          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                            Recommended: 1280 × 720 px (16:9 landscape) · JPG, PNG, WEBP up to 20 MB
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <input
                            value={post.coverImage || ''}
                            onChange={(e) =>
                              setBlogPosts((prev) =>
                                prev.map((p) =>
                                  p.id === post.id ? { ...p, coverImage: e.target.value } : p
                                )
                              )
                            }
                            placeholder="https://... or upload cover image"
                            className="flex-1 min-w-[220px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          />
                          <label className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 cursor-pointer flex items-center gap-1.5 font-semibold hover:border-[#1D4ED8]">
                            <Upload className="w-3.5 h-3.5 text-[#1D4ED8]" />
                            {uploadingField === `blog-${post.id}` ? 'Uploading...' : 'Upload Cover'}
                            <input
                              type="file"
                              accept="image/*"
                              disabled={uploadingField === `blog-${post.id}`}
                              className="hidden"
                              onChange={async (e) => {
                                const f = e.target.files?.[0];
                                if (!f) return;
                                setBlogUploadError(null);
                                setUploadingField(`blog-${post.id}`);
                                try {
                                  const { url } = await uploadCmsImageWithFallback('public/blog', f);
                                  setBlogPosts((prev) =>
                                    prev.map((p) =>
                                      p.id === post.id ? { ...p, coverImage: url } : p
                                    )
                                  );
                                } catch (err) {
                                  setBlogUploadError(
                                    err instanceof Error ? err.message : 'Unable to upload blog cover image.'
                                  );
                                } finally {
                                  setUploadingField(null);
                                  e.target.value = '';
                                }
                              }}
                            />
                          </label>
                        </div>
                        {blogUploadError && (
                          <p className="text-[11px] font-semibold text-red-600 dark:text-red-400">
                            {blogUploadError}
                          </p>
                        )}
                      </div>

                      <div className="md:col-span-3">
                        <label className="block font-semibold mb-1">Short Excerpt</label>
                        <textarea
                          rows={2}
                          value={post.excerpt}
                          onChange={(e) =>
                            setBlogPosts((prev) =>
                              prev.map((p) => (p.id === post.id ? { ...p, excerpt: e.target.value } : p))
                            )
                          }
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                      </div>

                      <div className="md:col-span-3">
                        <label className="block font-semibold mb-1">Full Article Body</label>
                        <textarea
                          rows={5}
                          value={post.content}
                          onChange={(e) =>
                            setBlogPosts((prev) =>
                              prev.map((p) => (p.id === post.id ? { ...p, content: e.target.value } : p))
                            )
                          }
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SECTION: HOMEPAGE & BANNERS */}
          {section === 'homepage' && (
            <div className="space-y-4">
              <h3 className="text-sm font-bold font-display pb-2 border-b border-slate-200 dark:border-slate-800">
                Homepage &amp; Institutional Banners
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold mb-1">Hero Title</label>
                  <input
                    value={heroTitle}
                    onChange={(e) => setHeroTitle(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Hero Badge</label>
                  <input
                    value={heroBadge}
                    onChange={(e) => setHeroBadge(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">Hero Subtitle</label>
                <textarea
                  rows={2}
                  value={heroSubtitle}
                  onChange={(e) => setHeroSubtitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>

              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                      Hero Brand Tagline Styling (&ldquo;{settings.siteName} · A Unit of M.A.P. Enterprises&rdquo;)
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Customize font size, font family/style/weight, text case, and color directly for the Hero brand line.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link
                      to="/admin/design"
                      className="text-[11px] font-semibold text-[#1D4ED8] hover:underline"
                    >
                      Open Design Studio →
                    </Link>
                    <button
                      type="button"
                      onClick={() => setHeroEyebrowStyle({})}
                      className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-900"
                    >
                      Reset Default
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                  <div>
                    <label className="block font-semibold mb-1">
                      Font Size ({heroEyebrowStyle.fontSizePx ? `${heroEyebrowStyle.fontSizePx}px` : 'Default 20px'})
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="range"
                        aria-label="Hero brand tagline font size slider"
                        min={10}
                        max={64}
                        value={heroEyebrowStyle.fontSizePx || 20}
                        onChange={(e) =>
                          setHeroEyebrowStyle((prev) => ({
                            ...prev,
                            fontSizePx: Number(e.target.value),
                          }))
                        }
                        className="flex-1 accent-[#1D4ED8]"
                      />
                      <input
                        type="number"
                        aria-label="Hero brand tagline font size in pixels"
                        min={10}
                        max={64}
                        value={heroEyebrowStyle.fontSizePx ?? ''}
                        placeholder="Auto"
                        onChange={(e) => {
                          const raw = e.target.value;
                          setHeroEyebrowStyle((prev) => ({
                            ...prev,
                            fontSizePx: raw && Number.isFinite(Number(raw)) ? Number(raw) : undefined,
                          }));
                        }}
                        className="w-16 px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-center"
                      />
                      <span className="text-[11px] text-slate-500">px</span>
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold mb-1">Font Family</label>
                    <select
                      value={heroEyebrowStyle.fontFamily || ''}
                      onChange={(e) =>
                        setHeroEyebrowStyle((prev) => ({ ...prev, fontFamily: e.target.value }))
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    >
                      <option value="">Theme Default</option>
                      {ALLOWED_DESIGN_FONTS.map((f) => (
                        <option key={f} value={f}>
                          {f}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold mb-1">Text Color</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        aria-label="Hero brand tagline text color picker"
                        value={sanitizeHexColor(heroEyebrowStyle.textColor) || '#FBBF24'}
                        onChange={(e) =>
                          setHeroEyebrowStyle((prev) => ({ ...prev, textColor: e.target.value }))
                        }
                        className="h-9 w-11 rounded-lg border border-slate-300 dark:border-slate-700 cursor-pointer bg-transparent"
                      />
                      <input
                        type="text"
                        aria-label="Hero brand tagline text color hex"
                        value={heroEyebrowStyle.textColor || ''}
                        onChange={(e) =>
                          setHeroEyebrowStyle((prev) => ({ ...prev, textColor: e.target.value }))
                        }
                        placeholder="#FBBF24"
                        className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold mb-1">Font Weight</label>
                    <select
                      value={heroEyebrowStyle.fontWeight || ''}
                      onChange={(e) =>
                        setHeroEyebrowStyle((prev) => ({
                          ...prev,
                          fontWeight: e.target.value as SectionDesignStyle['fontWeight'],
                        }))
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    >
                      <option value="">Default (ExtraBold)</option>
                      <option value="400">Regular (400)</option>
                      <option value="500">Medium (500)</option>
                      <option value="600">SemiBold (600)</option>
                      <option value="700">Bold (700)</option>
                      <option value="800">ExtraBold (800)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold mb-1">Font Style</label>
                    <select
                      value={heroEyebrowStyle.fontStyle || ''}
                      onChange={(e) =>
                        setHeroEyebrowStyle((prev) => ({
                          ...prev,
                          fontStyle: e.target.value as SectionDesignStyle['fontStyle'],
                        }))
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    >
                      <option value="">Default (Normal)</option>
                      <option value="normal">Normal (Upright)</option>
                      <option value="italic">Italic</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold mb-1">Text Case</label>
                    <select
                      value={heroEyebrowStyle.textTransform || ''}
                      onChange={(e) =>
                        setHeroEyebrowStyle((prev) => ({
                          ...prev,
                          textTransform: e.target.value as SectionDesignStyle['textTransform'],
                        }))
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    >
                      <option value="">Default (UPPERCASE)</option>
                      <option value="uppercase">UPPERCASE</option>
                      <option value="capitalize">Title Case</option>
                      <option value="lowercase">lowercase</option>
                      <option value="none">Normal Case</option>
                    </select>
                  </div>
                </div>
              </div>

              <HeroMediaAndBgEditor
                heroCard={heroCard}
                setHeroCard={setHeroCard}
                heroBackground={heroBackground}
                setHeroBackground={setHeroBackground}
              />

              <div>
                <label className="block font-semibold mb-1">Top Promo Announcement Bar (leave empty to hide)</label>
                <input
                  value={promoBanner}
                  onChange={(e) => setPromoBanner(e.target.value)}
                  placeholder="e.g. Admissions Open: Use WELCOME10 for 10% off"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>

              <div>
                <div className="flex flex-wrap items-baseline justify-between gap-2 mb-1">
                  <label className="block font-semibold">Footer Copyright Text</label>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Supports letters, numbers, symbols (©, ·, —), and {'{year}'} · Leave blank for auto-generated copyright
                  </span>
                </div>
                <input
                  maxLength={300}
                  value={footerCopyright}
                  onChange={(e) => setFooterCopyright(e.target.value)}
                  placeholder="© 2026 Professional's Academy · A Unit of M.A.P. Enterprises. All rights reserved."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>

              {/* Popup Banner Modal Controls */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 space-y-3">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                      Page-Refresh Popup Banner
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Displayed automatically as a dismissible announcement modal on every page refresh.
                    </p>
                  </div>
                  <label className="flex items-center gap-2 font-semibold">
                    <input
                      type="checkbox"
                      checked={popupBannerEnabled}
                      onChange={(e) => setPopupBannerEnabled(e.target.checked)}
                    />
                    Enable Popup Banner
                  </label>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Popup Kicker / Badge</label>
                    <input
                      value={popupBannerBadge}
                      onChange={(e) => setPopupBannerBadge(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Popup Title</label>
                    <input
                      value={popupBannerTitle}
                      onChange={(e) => setPopupBannerTitle(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block font-semibold mb-1">Popup Message</label>
                    <textarea
                      rows={2}
                      value={popupBannerMessage}
                      onChange={(e) => setPopupBannerMessage(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">CTA Button Label</label>
                    <input
                      value={popupBannerCtaText}
                      onChange={(e) => setPopupBannerCtaText(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">CTA Button Link</label>
                    <input
                      value={popupBannerCtaLink}
                      onChange={(e) => setPopupBannerCtaLink(e.target.value)}
                      placeholder="/courses"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                  <div className="md:col-span-2 space-y-2.5">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <label className="block font-semibold">Popup Banner Image URL</label>
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        Auto-fits any ratio (no crop) · e.g. 1200 × 800 px, 1080 × 1080 px, or 900 × 1200 px · Max 20 MB
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <input
                        value={popupBannerImage}
                        onChange={(e) => {
                          setPopupBannerImage(e.target.value);
                          setPopupUploadError(null);
                        }}
                        placeholder="https://... or upload banner image"
                        className="flex-1 min-w-[220px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                      <label className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 cursor-pointer inline-flex items-center gap-1.5 font-semibold hover:border-[#1D4ED8] transition-colors">
                        <Upload className="w-3.5 h-3.5 text-[#1D4ED8]" />
                        {uploadingField === 'popupBannerImage' ? 'Uploading...' : 'Upload Image'}
                        <input
                          type="file"
                          accept="image/*"
                          disabled={uploadingField === 'popupBannerImage'}
                          className="hidden"
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            if (!f) return;
                            setPopupUploadError(null);
                            setPopupUploadMsg(null);
                            setUploadingField('popupBannerImage');
                            try {
                              const { url } = await uploadCmsImageWithFallback(
                                'public/branding/popup',
                                f
                              );
                              setPopupBannerImage(url);
                              setPopupUploadMsg(
                                'Popup banner image ready. Click "Save Homepage & Banners" below to publish it live.'
                              );
                            } catch (err) {
                              setPopupUploadError(
                                err instanceof Error
                                  ? err.message
                                  : 'Unable to upload popup banner image.'
                              );
                            } finally {
                              setUploadingField(null);
                              e.target.value = '';
                            }
                          }}
                        />
                      </label>
                      {popupBannerImage && (
                        <button
                          type="button"
                          onClick={() => {
                            setPopupBannerImage('');
                            setPopupUploadMsg(null);
                            setPopupUploadError(null);
                          }}
                          className="px-3 py-2 rounded-lg border border-red-200 dark:border-red-900/60 text-red-600 dark:text-red-400 inline-flex items-center gap-1 font-semibold hover:bg-red-50 dark:hover:bg-red-950/30"
                        >
                          <X className="w-3.5 h-3.5" />
                          Clear
                        </button>
                      )}
                    </div>

                    {popupUploadError && (
                      <div className="p-2.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-[11px] font-semibold text-red-700 dark:text-red-300">
                        {popupUploadError}
                      </div>
                    )}

                    {popupUploadMsg && (
                      <div className="p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                        {popupUploadMsg}
                      </div>
                    )}

                    {popupBannerImage && (
                      <div className="inline-block rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-transparent max-w-full">
                        <img
                          src={popupBannerImage}
                          alt={popupBannerTitle || 'Popup banner preview'}
                          referrerPolicy="no-referrer"
                          className="w-auto max-w-full h-auto max-h-72 object-contain block"
                        />
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Customizable Homepage Impact Counters */}
              <PublicStatsManager
                variant="embedded"
                title="Homepage Impact Counters"
                items={statItems}
                onChange={setStatItems}
                onSave={handleSaveStatsCard}
                onResetLive={handleLoadLiveCounts}
                saving={saving}
                resetting={resettingStats}
                statusMessage={statsCardMsg}
                errorMessage={statsCardError}
                saveButtonLabel="Save Counters"
              />

              {/* Focused Video Tutorials Header, Why Choose & Learning Journey Customizer */}
              <WhyChooseAndJourneyEditor
                tutorialsSectionTitle={tutorialsSectionTitle}
                tutorialsSectionSubtitle={tutorialsSectionSubtitle}
                onChangeTutorialsTitle={setTutorialsSectionTitle}
                onChangeTutorialsSubtitle={setTutorialsSectionSubtitle}
                whyChooseSectionTitle={whyChooseSectionTitle}
                whyChooseSectionSubtitle={whyChooseSectionSubtitle}
                whyChooseCards={whyChooseCards}
                onChangeWhyChooseTitle={setWhyChooseSectionTitle}
                onChangeWhyChooseSubtitle={setWhyChooseSectionSubtitle}
                onChangeWhyChooseCards={setWhyChooseCards}
                learningJourneyTitle={learningJourneyTitle}
                learningJourneySubtitle={learningJourneySubtitle}
                learningPathSteps={learningPathSteps}
                onChangeJourneyTitle={setLearningJourneyTitle}
                onChangeJourneySubtitle={setLearningJourneySubtitle}
                onChangeJourneySteps={setLearningPathSteps}
              />

              {/* Partners Management (with logo image upload & dynamic segment controls) */}
              <PartnersEditor
                partners={partners}
                onChange={setPartners}
                sectionConfig={partnersSection}
                onChangeSectionConfig={setPartnersSection}
                saving={partnersSaving}
                saveStatus={partnersSaveStatus}
                saveError={partnersSaveError}
                onSaveNow={async () => {
                  setPartnersSaving(true);
                  setPartnersSaveStatus(null);
                  setPartnersSaveError(null);
                  try {
                    const cleaned: PartnerItem[] = partners
                      .filter((p) => p.name.trim() || (p.logoUrl || '').trim())
                      .map((p) => ({
                        id: p.id || makeId('prt'),
                        name: p.name.trim().slice(0, 160),
                        role: (p.role || '').trim().slice(0, 160),
                        website: (p.website || '').trim()
                          ? sanitizeSocialUrl((p.website || '').trim()) || ''
                          : '',
                        logoUrl: (p.logoUrl || '').trim().slice(0, 400000),
                        visible: p.visible !== false,
                      }));
                    const resolvedCfg = resolvePartnersSectionConfig(partnersSection);
                    const cleanedCfg: PartnersSectionConfig = {
                      ...resolvedCfg,
                      eyebrow: resolvedCfg.eyebrow.trim().slice(0, 120),
                      title: (resolvedCfg.title.trim() || 'Our Partners').slice(0, 120),
                      subtitle: resolvedCfg.subtitle.trim().slice(0, 300),
                    };
                    await saveWebsiteSettings({
                      siteName: settings.siteName?.trim() || DEFAULT_WEBSITE_SETTINGS.siteName,
                      tagline: settings.tagline?.trim() || DEFAULT_WEBSITE_SETTINGS.tagline,
                      partners: cleaned,
                      partnersSection: cleanedCfg,
                    });
                    if (firebaseUser) {
                      void writeAuditLog({
                        adminId: firebaseUser.uid,
                        adminEmail: firebaseUser.email || '',
                        action: 'Updated Partners Segment',
                        resourceType: 'websiteSettings',
                        resourceId: 'main',
                        details: `Saved "${cleanedCfg.title}" with ${cleaned.length} partner(s).`,
                      });
                    }
                    await refreshSettings();
                    setPartnersSaveStatus(
                      `Saved "${cleanedCfg.title}" with ${cleaned.length} partner${cleaned.length === 1 ? '' : 's'} live to Firebase.`
                    );
                  } catch (err) {
                    setPartnersSaveError(
                      err instanceof Error ? err.message : 'Unable to save partners segment.'
                    );
                  } finally {
                    setPartnersSaving(false);
                  }
                }}
              />

              {/* Learner Outcomes Management (with student photo upload) */}
              <LearnerOutcomesEditor outcomes={testimonials} onChange={setTestimonials} />
            </div>
          )}

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
            <p className="text-[11px] text-slate-500">
              Changes save directly to Firestore and update the live public page immediately.
            </p>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-lg font-semibold bg-[#1D4ED8] text-white hover:bg-[#1E40AF] transition-colors disabled:opacity-50"
            >
              {saving ? 'Saving...' : meta.saveLabel}
            </button>
          </div>
        </form>
      </div>
    </AdminShell>
  );
}

export function AdminSettingsPage() {
  const { settings, refreshSettings } = useSettings();
  const [siteName, setSiteName] = useState(settings.siteName);
  const [tagline, setTagline] = useState(settings.tagline);
  const [footerCopyright, setFooterCopyright] = useState(
    settings.footerCopyright ?? DEFAULT_WEBSITE_SETTINGS.footerCopyright ?? ''
  );
  const [logo, setLogo] = useState(settings.logo || '');
  const [contactEmail, setContactEmail] = useState(settings.contactEmail);
  const [enquiryEmail, setEnquiryEmail] = useState(
    settings.enquiryEmail || 'enquiry@mapeduseva.co.in'
  );
  const [inquiryEmail, setInquiryEmail] = useState(
    settings.inquiryEmail || 'info@mapeduseva.co.in'
  );
  const [contactPhone, setContactPhone] = useState(settings.contactPhone);
  const [whatsappNumber, setWhatsappNumber] = useState(settings.whatsappNumber);
  const [address, setAddress] = useState(settings.address);
  const [mapLat, setMapLat] = useState(settings.mapLat);
  const [mapLng, setMapLng] = useState(settings.mapLng);
  const [gstEnabled, setGstEnabled] = useState(settings.gstEnabled !== false);
  const [gstRate, setGstRate] = useState(settings.gstRate);
  const [gstMode, setGstMode] = useState<'inclusive' | 'exclusive'>(
    settings.gstMode === 'exclusive' ? 'exclusive' : 'inclusive'
  );
  const [gstin, setGstin] = useState(settings.gstin || '');
  const [gstLegalName, setGstLegalName] = useState(settings.gstLegalName || 'M.A.P. Enterprises');
  const [gstSacCode, setGstSacCode] = useState(settings.gstSacCode || '999293');
  const [gstState, setGstState] = useState(settings.gstState || 'Uttar Pradesh');
  const [signerName, setSignerName] = useState(settings.certificateSettings.signerName);
  const [signerTitle, setSignerTitle] = useState(settings.certificateSettings.signerTitle);
  const [minCompletionPercent, setMinCompletionPercent] = useState(
    settings.certificateSettings.minCompletionPercent
  );
  const [maintenanceMode, setMaintenanceMode] = useState(settings.maintenanceMode);
  const [socialPlatforms, setSocialPlatforms] = useState<SocialPlatformItem[]>(
    settings.socialPlatforms || []
  );
  const [partners, setPartners] = useState<PartnerItem[]>(settings.partners || []);
  const [partnersSection, setPartnersSection] = useState<PartnersSectionConfig>(
    resolvePartnersSectionConfig(settings.partnersSection)
  );
  const [partnersSaving, setPartnersSaving] = useState(false);
  const [partnersSaveStatus, setPartnersSaveStatus] = useState<string | null>(null);
  const [partnersSaveError, setPartnersSaveError] = useState<string | null>(null);
  const [testimonials, setTestimonials] = useState<TestimonialItem[]>(settings.testimonials || []);
  const [paymentGateways, setPaymentGateways] = useState<PaymentGatewayConfig[]>(
    settings.paymentGateways || []
  );
  const [welcomeEmailEnabled, setWelcomeEmailEnabled] = useState(
    settings.welcomeEmailEnabled !== false
  );
  const [welcomeEmailFrom, setWelcomeEmailFrom] = useState(
    settings.welcomeEmailFrom || DEFAULT_WEBSITE_SETTINGS.welcomeEmailFrom || 'mapeducation@gmail.com'
  );
  const [welcomeEmailSubject, setWelcomeEmailSubject] = useState(
    settings.welcomeEmailSubject || DEFAULT_WEBSITE_SETTINGS.welcomeEmailSubject || ''
  );
  const [welcomeEmailBody, setWelcomeEmailBody] = useState(
    settings.welcomeEmailBody || DEFAULT_WEBSITE_SETTINGS.welcomeEmailBody || ''
  );
  const [smtpStatus, setSmtpStatus] = useState<{
    configured: boolean;
    fromEmail: string;
    passwordReset?: {
      adminSdkReady: boolean;
      smtpConfigured: boolean;
      host: string;
      port: number;
      fromEmail: string;
      senderName: string;
    };
  } | null>(null);
  const [testingMail, setTestingMail] = useState(false);
  const [testMailMsg, setTestMailMsg] = useState<string | null>(null);
  const [socialError, setSocialError] = useState('');
  const [gstError, setGstError] = useState('');
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [logoUploadError, setLogoUploadError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch(resolveApiUrl('/api/email/status'))
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && typeof data.configured === 'boolean') {
          setSmtpStatus({
            configured: data.configured,
            fromEmail: data.fromEmail || 'mapeducation@gmail.com',
            passwordReset: data.passwordReset,
          });
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    setSiteName(settings.siteName);
    setTagline(settings.tagline);
    setFooterCopyright(
      settings.footerCopyright ?? DEFAULT_WEBSITE_SETTINGS.footerCopyright ?? ''
    );
    setLogo(settings.logo || '');
    setContactEmail(settings.contactEmail);
    setEnquiryEmail(settings.enquiryEmail || 'enquiry@mapeduseva.co.in');
    setInquiryEmail(settings.inquiryEmail || 'info@mapeduseva.co.in');
    setContactPhone(settings.contactPhone);
    setWhatsappNumber(settings.whatsappNumber);
    setAddress(settings.address);
    setMapLat(settings.mapLat);
    setMapLng(settings.mapLng);
    setGstEnabled(settings.gstEnabled !== false);
    setGstRate(settings.gstRate);
    setGstMode(settings.gstMode === 'exclusive' ? 'exclusive' : 'inclusive');
    setGstin(settings.gstin || '');
    setGstLegalName(settings.gstLegalName || 'M.A.P. Enterprises');
    setGstSacCode(settings.gstSacCode || '999293');
    setGstState(settings.gstState || 'Uttar Pradesh');
    setSignerName(settings.certificateSettings.signerName);
    setSignerTitle(settings.certificateSettings.signerTitle);
    setMinCompletionPercent(settings.certificateSettings.minCompletionPercent);
    setMaintenanceMode(settings.maintenanceMode);
    setSocialPlatforms(settings.socialPlatforms || []);
    setPartners(settings.partners || []);
    setPartnersSection(resolvePartnersSectionConfig(settings.partnersSection));
    setTestimonials(settings.testimonials || []);
    setPaymentGateways(settings.paymentGateways || []);
    setWelcomeEmailEnabled(settings.welcomeEmailEnabled !== false);
    setWelcomeEmailFrom(
      settings.welcomeEmailFrom || DEFAULT_WEBSITE_SETTINGS.welcomeEmailFrom || 'mapeducation@gmail.com'
    );
    setWelcomeEmailSubject(
      settings.welcomeEmailSubject || DEFAULT_WEBSITE_SETTINGS.welcomeEmailSubject || ''
    );
    setWelcomeEmailBody(
      settings.welcomeEmailBody || DEFAULT_WEBSITE_SETTINGS.welcomeEmailBody || ''
    );
  }, [settings]);

  const handleAddSocialPlatform = () => {
    setSocialError('');
    setSocialPlatforms((prev) => [
      ...prev,
      {
        id: makeId('soc'),
        platform: 'facebook',
        label: 'Facebook',
        url: '',
        enabled: true,
      },
    ]);
  };

  const handleUpdateSocialPlatform = (
    id: string,
    patch: Partial<SocialPlatformItem>
  ) => {
    setSocialError('');
    setSocialPlatforms((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const next = { ...item, ...patch };
        if (patch.platform && !patch.label) {
          const prevDefault =
            SOCIAL_PLATFORM_OPTIONS.find((o) => o.value === item.platform)?.label || '';
          const nextDefault =
            SOCIAL_PLATFORM_OPTIONS.find((o) => o.value === patch.platform)?.label ||
            item.label;
          if (!item.label.trim() || item.label === prevDefault) {
            next.label = nextDefault;
          }
        }
        return next;
      })
    );
  };

  const handleRemoveSocialPlatform = (id: string) => {
    setSocialError('');
    setSocialPlatforms((prev) => prev.filter((item) => item.id !== id));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(false);
    setSocialError('');

    const cleanedPlatforms: SocialPlatformItem[] = [];
    for (const item of socialPlatforms) {
      const trimmedUrl = item.url.trim();
      const trimmedLabel =
        item.label.trim() ||
        SOCIAL_PLATFORM_OPTIONS.find((o) => o.value === item.platform)?.label ||
        'Social Link';

      if (!trimmedUrl) {
        if (item.enabled) {
          setSocialError(
            `Please enter a valid URL for "${trimmedLabel}" or disable/remove it before saving.`
          );
          return;
        }
        continue;
      }

      const safeUrl = sanitizeSocialUrl(trimmedUrl);
      if (!safeUrl) {
        setSocialError(`Invalid URL entered for "${trimmedLabel}". Please enter a valid https:// URL.`);
        return;
      }

      cleanedPlatforms.push({
        id: item.id || makeId('soc'),
        platform: item.platform,
        label: trimmedLabel.slice(0, 60),
        url: safeUrl.slice(0, 500),
        enabled: item.enabled !== false,
      });
    }

    const syncedSocialLinks: Record<string, string> = {};
    for (const item of cleanedPlatforms) {
      if (item.enabled && item.platform !== 'other' && !syncedSocialLinks[item.platform]) {
        syncedSocialLinks[item.platform] = item.url;
      }
    }

    const cleanedPartners: PartnerItem[] = partners
      .filter((p) => p.name.trim() || (p.logoUrl || '').trim())
      .map((p) => ({
        id: p.id || makeId('prt'),
        name: p.name.trim().slice(0, 160),
        role: (p.role || '').trim().slice(0, 160),
        website: (p.website || '').trim()
          ? sanitizeSocialUrl((p.website || '').trim()) || ''
          : '',
        logoUrl: (p.logoUrl || '').trim().slice(0, 400000),
        visible: p.visible !== false,
      }));
    const resolvedPartnersCfg = resolvePartnersSectionConfig(partnersSection);
    const cleanedPartnersSection: PartnersSectionConfig = {
      ...resolvedPartnersCfg,
      eyebrow: resolvedPartnersCfg.eyebrow.trim().slice(0, 120),
      title: (resolvedPartnersCfg.title.trim() || 'Our Partners').slice(0, 120),
      subtitle: resolvedPartnersCfg.subtitle.trim().slice(0, 300),
    };

    const cleanedGateways: PaymentGatewayConfig[] = paymentGateways
      .filter((g) => g.displayName.trim() || g.provider)
      .map((g) => ({
        id: g.id || makeId('gw'),
        provider: g.provider,
        displayName: (g.displayName || g.provider).trim().slice(0, 120),
        description: (g.description || '').trim().slice(0, 400),
        enabled: g.enabled !== false,
        isDefault: Boolean(g.isDefault),
        environment: g.environment === 'sandbox' ? 'sandbox' : 'production',
        supportedMethods: Array.isArray(g.supportedMethods) ? g.supportedMethods.slice(0, 10) : [],
        upiId: (g.upiId || '').trim().slice(0, 160),
        bankDetails: (g.bankDetails || '').trim().slice(0, 500),
        paymentLinkUrl: (g.paymentLinkUrl || '').trim()
          ? sanitizeSocialUrl((g.paymentLinkUrl || '').trim()) || ''
          : '',
        instructions: (g.instructions || '').trim().slice(0, 600),
        logoUrl: (g.logoUrl || '').trim().slice(0, 400000),
      }));

    const cleanedTestimonials: TestimonialItem[] = testimonials
      .filter((t) => t.name.trim() && t.quote.trim())
      .map((t) => ({
        id: t.id || makeId('out'),
        name: t.name.trim().slice(0, 120),
        role: (t.role || '').trim().slice(0, 120),
        organization: (t.organization || '').trim().slice(0, 160),
        courseTitle: (t.courseTitle || '').trim().slice(0, 180),
        quote: t.quote.trim().slice(0, 1000),
        photoUrl: (t.photoUrl || '').trim().slice(0, 400000),
        isDemo: Boolean(t.isDemo),
      }));

    setGstError('');
    const normalizedGstin = gstin.trim().slice(0, 20);
    const clampedGstRate = Math.min(28, Math.max(0, Number(gstRate) || 0));

    await saveWebsiteSettings({
      siteName: siteName.trim(),
      tagline: tagline.trim(),
      footerCopyright: footerCopyright.trim().slice(0, 300),
      logo: logo.trim(),
      contactEmail: contactEmail.trim(),
      enquiryEmail: enquiryEmail.trim(),
      inquiryEmail: inquiryEmail.trim(),
      contactPhone: contactPhone.trim(),
      whatsappNumber: whatsappNumber.trim(),
      address: address.trim(),
      mapLat: Number(mapLat),
      mapLng: Number(mapLng),
      gstEnabled,
      gstRate: clampedGstRate,
      gstMode,
      gstin: normalizedGstin.slice(0, 20),
      gstLegalName: gstLegalName.trim().slice(0, 160),
      gstSacCode: gstSacCode.trim().slice(0, 20),
      gstState: gstState.trim().slice(0, 80),
      socialLinks: syncedSocialLinks,
      socialPlatforms: cleanedPlatforms,
      partners: cleanedPartners,
      partnersSection: cleanedPartnersSection,
      testimonials: cleanedTestimonials,
      paymentGateways: cleanedGateways,
      welcomeEmailEnabled,
      welcomeEmailFrom: welcomeEmailFrom.trim() || 'mapeducation@gmail.com',
      welcomeEmailSubject: welcomeEmailSubject.trim(),
      welcomeEmailBody: welcomeEmailBody.trim(),
      certificateSettings: {
        signerName: signerName.trim(),
        signerTitle: signerTitle.trim(),
        minCompletionPercent: Number(minCompletionPercent),
      },
      maintenanceMode,
    });
    await refreshSettings();
    setSaved(true);
  };

  const handleSendTestWelcomeMail = async () => {
    setTestingMail(true);
    setTestMailMsg(null);
    try {
      const res = await triggerManualWelcomeEmailTest();
      if (res.sent) {
        setTestMailMsg(`Test welcome email delivered via ${res.fromEmail}.`);
      } else {
        setTestMailMsg(
          `Logged to Firestore emailLogs as queued (${res.reason || 'Configure SMTP_USER and SMTP_PASS server env vars to dispatch live Gmail SMTP mail.'}).`
        );
      }
    } catch (err) {
      setTestMailMsg(err instanceof Error ? err.message : 'Unable to trigger test mail.');
    } finally {
      setTestingMail(false);
    }
  };

  return (
    <AdminShell title="Platform Settings &amp; Branding">
      <form
        onSubmit={handleSave}
        className="max-w-4xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5 text-xs"
      >
        <div className="flex items-center gap-2 text-sm font-bold font-display">
          <SettingsIcon className="w-4 h-4 text-[#1D4ED8]" />
          Academy Identity, Contact &amp; Billing Configuration
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block font-semibold mb-1">Academy Brand Name</label>
            <input
              required
              minLength={2}
              value={siteName}
              onChange={(e) => setSiteName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Tagline</label>
            <input
              required
              minLength={2}
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div className="md:col-span-2">
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-1">
              <label className="block font-semibold">Footer Copyright Text</label>
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Supports letters, numbers, symbols (©, ·, —), and {'{year}'} · Leave blank to auto-generate
              </span>
            </div>
            <input
              maxLength={300}
              value={footerCopyright}
              onChange={(e) => setFooterCopyright(e.target.value)}
              placeholder="© 2026 Professional's Academy · A Unit of M.A.P. Enterprises. All rights reserved."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div className="md:col-span-2 space-y-2">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <label className="block font-semibold">Custom Brand Logo URL</label>
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Recommended: 256 × 256 px (1:1 emblem) or 400 × 120 px · Transparent PNG / SVG / WEBP up to 20 MB
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                value={logo}
                onChange={(e) => {
                  setLogo(e.target.value);
                  setLogoUploadError(null);
                }}
                placeholder="Leave blank to use clean text-based wordmark"
                className="flex-1 min-w-[220px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <label className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 cursor-pointer flex items-center gap-1.5 font-semibold hover:border-[#1D4ED8]">
                <Upload className="w-3.5 h-3.5 text-[#1D4ED8]" />
                {uploadingLogo ? 'Uploading...' : 'Upload Logo'}
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploadingLogo}
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    setLogoUploadError(null);
                    setUploadingLogo(true);
                    try {
                      const { url } = await uploadCmsImageWithFallback('public/branding', f);
                      setLogo(url);
                    } catch (err) {
                      setLogoUploadError(
                        err instanceof Error ? err.message : 'Unable to upload brand logo.'
                      );
                    } finally {
                      setUploadingLogo(false);
                      e.target.value = '';
                    }
                  }}
                />
              </label>
            </div>
            {logoUploadError && (
              <p className="text-[11px] font-semibold text-red-600 dark:text-red-400">
                {logoUploadError}
              </p>
            )}
            {logo && (
              <div className="inline-flex items-center gap-3 p-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                <img
                  src={logo}
                  alt="Brand logo preview"
                  referrerPolicy="no-referrer"
                  className="h-10 w-auto max-w-[180px] object-contain"
                />
                <button
                  type="button"
                  onClick={() => setLogo('')}
                  className="text-[11px] font-semibold text-red-600 dark:text-red-400 hover:underline"
                >
                  Remove
                </button>
              </div>
            )}
            <div className="pt-2">
              <HeaderBrandEditor logoUrlOverride={logo} />
            </div>
          </div>

          <div>
            <label className="block font-semibold mb-1">Support Email</label>
            <input
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Enquiry Email</label>
            <input
              value={enquiryEmail}
              onChange={(e) => setEnquiryEmail(e.target.value)}
              placeholder="enquiry@mapeduseva.co.in"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Send an Inquiry Email</label>
            <input
              value={inquiryEmail}
              onChange={(e) => setInquiryEmail(e.target.value)}
              placeholder="info@mapeduseva.co.in"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Phone Number</label>
            <input
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">WhatsApp Number (with country code)</label>
            <input
              value={whatsappNumber}
              onChange={(e) => setWhatsappNumber(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>

          <div className="md:col-span-2 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-bold text-slate-900 dark:text-white text-sm">
                  GST Charges &amp; Tax Invoice Settings
                </p>
                <p className="text-[11px] text-slate-500">
                  Configure how GST is calculated across courses, checkout, and downloadable PDF invoices.
                </p>
              </div>
              <label className="inline-flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={gstEnabled}
                  onChange={(e) => setGstEnabled(e.target.checked)}
                  className="rounded border-slate-300 text-[#1D4ED8]"
                />
                Enable GST Charges
              </label>
            </div>

            {gstError && (
              <p className="text-xs font-semibold text-red-600 dark:text-red-400">{gstError}</p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-semibold">GST Rate (%)</label>
                  <div className="flex items-center gap-1">
                    {[0, 5, 12, 18, 28].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        disabled={!gstEnabled}
                        onClick={() => setGstRate(preset)}
                        className={`px-2 py-0.5 rounded text-[11px] font-semibold border transition-colors ${
                          gstRate === preset
                            ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                            : 'border-slate-300 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-800'
                        } disabled:opacity-40`}
                      >
                        {preset}%
                      </button>
                    ))}
                  </div>
                </div>
                <input
                  type="number"
                  min={0}
                  max={28}
                  step="0.5"
                  disabled={!gstEnabled}
                  value={gstRate}
                  onChange={(e) =>
                    setGstRate(Math.min(28, Math.max(0, Number(e.target.value) || 0)))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 disabled:opacity-50"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">GST Calculation Mode</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={!gstEnabled}
                    onClick={() => setGstMode('inclusive')}
                    className={`px-3 py-2 rounded-lg border text-left transition-colors ${
                      gstMode === 'inclusive'
                        ? 'border-[#1D4ED8] bg-[#1D4ED8]/10 text-[#1D4ED8] dark:text-blue-300 font-bold'
                        : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950'
                    } disabled:opacity-50`}
                  >
                    Inclusive (In Price)
                  </button>
                  <button
                    type="button"
                    disabled={!gstEnabled}
                    onClick={() => setGstMode('exclusive')}
                    className={`px-3 py-2 rounded-lg border text-left transition-colors ${
                      gstMode === 'exclusive'
                        ? 'border-[#1D4ED8] bg-[#1D4ED8]/10 text-[#1D4ED8] dark:text-blue-300 font-bold'
                        : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950'
                    } disabled:opacity-50`}
                  >
                    Exclusive (+ Extra)
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">Legal Entity Name (for Invoice)</label>
                <input
                  maxLength={160}
                  value={gstLegalName}
                  onChange={(e) => setGstLegalName(e.target.value)}
                  placeholder="e.g. M.A.P. Enterprises"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">Seller GSTIN / Tax ID (Optional)</label>
                <input
                  maxLength={20}
                  value={gstin}
                  onChange={(e) => {
                    setGstError('');
                    setGstin(e.target.value);
                  }}
                  placeholder="e.g. 09AABCM1234A1Z5 or MAP/TAX-2026"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">SAC Code (Education Services)</label>
                <input
                  maxLength={20}
                  value={gstSacCode}
                  onChange={(e) => setGstSacCode(e.target.value)}
                  placeholder="999293"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">Place of Supply / State</label>
                <input
                  maxLength={80}
                  value={gstState}
                  onChange={(e) => setGstState(e.target.value)}
                  placeholder="Uttar Pradesh"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
            </div>

            {(() => {
              const preview = calculateOrderGst({
                discountedBase: 1000,
                gstEnabled,
                gstRate,
                gstMode,
              });
              return (
                <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-[11px] tabular-nums">
                  <span className="font-semibold text-slate-600 dark:text-slate-300">
                    Live Preview (₹1,000 Course Price):
                  </span>
                  <div className="flex flex-wrap items-center gap-4">
                    <span>
                      Taxable Value: <strong>{formatINR(preview.taxableAmount)}</strong>
                    </span>
                    <span>
                      GST ({preview.gstRate}%): <strong>{formatINR(preview.tax)}</strong>
                    </span>
                    <span className="text-[#1D4ED8] dark:text-blue-400">
                      Total Payable: <strong>{formatINR(preview.totalAmount)}</strong>
                    </span>
                  </div>
                </div>
              );
            })()}
          </div>

          <div className="md:col-span-2">
            <label className="block font-semibold mb-1">Campus Address</label>
            <input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Campus Latitude</label>
            <input
              type="number"
              step="any"
              value={mapLat}
              onChange={(e) => setMapLat(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Campus Longitude</label>
            <input
              type="number"
              step="any"
              value={mapLng}
              onChange={(e) => setMapLng(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>

          <div>
            <label className="block font-semibold mb-1">Certificate Signer Name</label>
            <input
              value={signerName}
              onChange={(e) => setSignerName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Certificate Signer Title</label>
            <input
              value={signerTitle}
              onChange={(e) => setSignerTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Min Completion % for Certificate</label>
            <input
              type="number"
              min={0}
              max={100}
              value={minCompletionPercent}
              onChange={(e) => setMinCompletionPercent(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
        </div>

        {/* Social Media Platforms Section */}
        <div className="pt-5 border-t border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="flex items-center gap-2 text-sm font-bold font-display text-slate-900 dark:text-white">
                <Share2 className="w-4 h-4 text-[#1D4ED8]" />
                Social Media Platforms
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Add or update social channels displayed in the website footer and Contact page.
              </p>
            </div>
            <button
              type="button"
              onClick={handleAddSocialPlatform}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold bg-[#1D4ED8] text-white hover:bg-[#1E40AF] transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Social Platform
            </button>
          </div>

          {socialPlatforms.length === 0 ? (
            <div className="p-4 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 text-center text-slate-500">
              No social platforms configured. Click &ldquo;Add Social Platform&rdquo; to add links like YouTube, LinkedIn, Instagram, Facebook, Telegram, or X.
            </div>
          ) : (
            <div className="space-y-2.5">
              {socialPlatforms.map((item) => {
                const optionMeta = SOCIAL_PLATFORM_OPTIONS.find(
                  (o) => o.value === item.platform
                );
                return (
                  <div
                    key={item.id}
                    className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center"
                  >
                    <div className="md:col-span-3 flex items-center gap-2">
                      <span className="w-8 h-8 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-[#0B1F3A] dark:text-blue-400 shrink-0">
                        <SocialPlatformIcon platform={item.platform} className="w-4 h-4" />
                      </span>
                      <select
                        value={item.platform}
                        aria-label="Social platform type"
                        onChange={(e) =>
                          handleUpdateSocialPlatform(item.id, {
                            platform: e.target.value as SocialPlatformType,
                          })
                        }
                        className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                      >
                        {SOCIAL_PLATFORM_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="md:col-span-3">
                      <input
                        type="text"
                        value={item.label}
                        maxLength={60}
                        placeholder="Display label (e.g. YouTube)"
                        aria-label="Display label"
                        onChange={(e) =>
                          handleUpdateSocialPlatform(item.id, { label: e.target.value })
                        }
                        className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                      />
                    </div>

                    <div className="md:col-span-4">
                      <input
                        type="text"
                        value={item.url}
                        maxLength={500}
                        placeholder={optionMeta?.placeholder || 'https://...'}
                        aria-label="Profile or channel URL"
                        onChange={(e) =>
                          handleUpdateSocialPlatform(item.id, { url: e.target.value })
                        }
                        className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                      />
                    </div>

                    <div className="md:col-span-2 flex items-center justify-between md:justify-end gap-2">
                      <label className="inline-flex items-center gap-1.5 cursor-pointer text-[11px] font-medium text-slate-700 dark:text-slate-300">
                        <input
                          type="checkbox"
                          checked={item.enabled}
                          onChange={(e) =>
                            handleUpdateSocialPlatform(item.id, {
                              enabled: e.target.checked,
                            })
                          }
                        />
                        Show
                      </label>
                      <button
                        type="button"
                        onClick={() => handleRemoveSocialPlatform(item.id)}
                        aria-label={`Remove ${item.label}`}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {socialError && (
            <p className="text-red-600 font-semibold">{socialError}</p>
          )}
        </div>

        {/* Partners Management (with logo upload) */}
        <div className="pt-5 border-t border-slate-200 dark:border-slate-800">
          <PartnersEditor
            partners={partners}
            onChange={setPartners}
            sectionConfig={partnersSection}
            onChangeSectionConfig={setPartnersSection}
            saving={partnersSaving}
            saveStatus={partnersSaveStatus}
            saveError={partnersSaveError}
            onSaveNow={async () => {
              setPartnersSaving(true);
              setPartnersSaveStatus(null);
              setPartnersSaveError(null);
              try {
                const cleaned: PartnerItem[] = partners
                  .filter((p) => p.name.trim() || (p.logoUrl || '').trim())
                  .map((p) => ({
                    id: p.id || makeId('prt'),
                    name: p.name.trim().slice(0, 160),
                    role: (p.role || '').trim().slice(0, 160),
                    website: (p.website || '').trim()
                      ? sanitizeSocialUrl((p.website || '').trim()) || ''
                      : '',
                    logoUrl: (p.logoUrl || '').trim().slice(0, 400000),
                    visible: p.visible !== false,
                  }));
                const resolvedCfg = resolvePartnersSectionConfig(partnersSection);
                const cleanedCfg: PartnersSectionConfig = {
                  ...resolvedCfg,
                  eyebrow: resolvedCfg.eyebrow.trim().slice(0, 120),
                  title: (resolvedCfg.title.trim() || 'Our Partners').slice(0, 120),
                  subtitle: resolvedCfg.subtitle.trim().slice(0, 300),
                };
                await saveWebsiteSettings({
                  siteName: siteName.trim() || DEFAULT_WEBSITE_SETTINGS.siteName,
                  tagline: tagline.trim() || DEFAULT_WEBSITE_SETTINGS.tagline,
                  partners: cleaned,
                  partnersSection: cleanedCfg,
                });
                await refreshSettings();
                setPartnersSaveStatus(
                  `Saved "${cleanedCfg.title}" with ${cleaned.length} partner${cleaned.length === 1 ? '' : 's'} live to Firebase.`
                );
              } catch (err) {
                setPartnersSaveError(
                  err instanceof Error ? err.message : 'Unable to save partners segment.'
                );
              } finally {
                setPartnersSaving(false);
              }
            }}
            subtitle="Edit the segment name, control moving marquee behavior, upload partner logos, and manage partner cards displayed publicly."
          />
        </div>

        {/* Learner Outcomes Management (with student photo upload) */}
        <div className="pt-5 border-t border-slate-200 dark:border-slate-800">
          <LearnerOutcomesEditor outcomes={testimonials} onChange={setTestimonials} />
        </div>

        {/* Welcome Email (mapeducation@gmail.com) Configuration */}
        <div className="pt-5 border-t border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="flex items-center gap-2 text-sm font-bold font-display text-slate-900 dark:text-white">
                <Mail className="w-4 h-4 text-[#1D4ED8]" />
                Welcome Email Delivery ({welcomeEmailFrom || 'mapeducation@gmail.com'})
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Automatically dispatches a welcome email upon new learner registration and records delivery in Firebase emailLogs.
              </p>
            </div>
            <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={welcomeEmailEnabled}
                onChange={(e) => setWelcomeEmailEnabled(e.target.checked)}
              />
              Enable Welcome Email
            </label>
          </div>

          <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-2 text-[11px]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>
                Welcome Mail SMTP Status:{' '}
                {smtpStatus ? (
                  smtpStatus.configured ? (
                    <strong className="text-emerald-700 dark:text-emerald-400">
                      Connected &amp; Ready ({smtpStatus.fromEmail})
                    </strong>
                  ) : (
                    <strong className="text-amber-700 dark:text-amber-400">
                      Pending Secrets (Set SMTP_USER=mapeducation@gmail.com &amp; SMTP_PASS in server env)
                    </strong>
                  )
                ) : (
                  <span className="text-slate-500">Static hosting or awaiting server response (logs still saved to Firestore)</span>
                )}
              </span>
              <button
                type="button"
                disabled={testingMail}
                onClick={handleSendTestWelcomeMail}
                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold hover:border-[#1D4ED8] disabled:opacity-50"
              >
                {testingMail ? 'Sending Test...' : 'Send Test Welcome Mail'}
              </button>
            </div>
            {smtpStatus?.passwordReset && (
              <div className="pt-1.5 border-t border-slate-200/80 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
                <span>
                  Password Reset Mail ({smtpStatus.passwordReset.senderName} · {smtpStatus.passwordReset.host}):{' '}
                  {smtpStatus.passwordReset.adminSdkReady && smtpStatus.passwordReset.smtpConfigured ? (
                    <strong className="text-emerald-700 dark:text-emerald-400">
                      Ready ({smtpStatus.passwordReset.fromEmail})
                    </strong>
                  ) : (
                    <strong className="text-amber-700 dark:text-amber-400">
                      Pending Hostinger Secrets (Set HOSTINGER_SMTP_USER &amp; HOSTINGER_SMTP_PASS in server env)
                    </strong>
                  )}
                </span>
              </div>
            )}
          </div>

          {testMailMsg && (
            <p className="text-xs font-semibold text-[#1D4ED8] dark:text-blue-400">
              {testMailMsg}
            </p>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">Sender Email Address</label>
              <input
                type="email"
                value={welcomeEmailFrom}
                onChange={(e) => setWelcomeEmailFrom(e.target.value)}
                placeholder="mapeducation@gmail.com"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Welcome Email Subject</label>
              <input
                value={welcomeEmailSubject}
                maxLength={200}
                onChange={(e) => setWelcomeEmailSubject(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block font-semibold mb-1">Welcome Email Message Body</label>
              <textarea
                rows={3}
                maxLength={3000}
                value={welcomeEmailBody}
                onChange={(e) => setWelcomeEmailBody(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
          </div>
        </div>

        {/* Payment Gateways Management */}
        <div id="payment-gateways" className="pt-5 border-t border-slate-200 dark:border-slate-800">
          <PaymentGatewaysManager gateways={paymentGateways} onChange={setPaymentGateways} />
        </div>

        <label className="flex items-center gap-2 font-semibold pt-2 border-t border-slate-200 dark:border-slate-800">
          <input
            type="checkbox"
            checked={maintenanceMode}
            onChange={(e) => setMaintenanceMode(e.target.checked)}
          />
          Enable Maintenance Banner Mode
        </label>

        {saved && <p className="text-emerald-600 font-semibold">Settings saved successfully.</p>}

        <button type="submit" className="px-5 py-2.5 rounded-lg font-semibold bg-[#0B1F3A] text-white hover:bg-[#1D4ED8] transition-colors">
          Save Platform Settings
        </button>
      </form>
    </AdminShell>
  );
}

export function AdminPaymentGatewaysPage() {
  const { settings, refreshSettings } = useSettings();
  const [gateways, setGateways] = useState<PaymentGatewayConfig[]>(settings.paymentGateways || []);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setGateways(settings.paymentGateways || []);
  }, [settings.paymentGateways]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    try {
      const cleanedGateways: PaymentGatewayConfig[] = gateways
        .filter((g) => g.displayName.trim() || g.provider)
        .map((g) => ({
          id: g.id || makeId('gw'),
          provider: g.provider,
          displayName: (g.displayName || g.provider).trim().slice(0, 120),
          description: (g.description || '').trim().slice(0, 400),
          enabled: g.enabled !== false,
          isDefault: Boolean(g.isDefault),
          environment: g.environment === 'sandbox' ? 'sandbox' : 'production',
          supportedMethods: Array.isArray(g.supportedMethods) ? g.supportedMethods.slice(0, 10) : [],
          upiId: (g.upiId || '').trim().slice(0, 160),
          bankDetails: (g.bankDetails || '').trim().slice(0, 500),
          paymentLinkUrl: (g.paymentLinkUrl || '').trim()
            ? sanitizeSocialUrl((g.paymentLinkUrl || '').trim()) || ''
            : '',
          instructions: (g.instructions || '').trim().slice(0, 600),
          logoUrl: (g.logoUrl || '').trim().slice(0, 400000),
        }));

      await saveWebsiteSettings({ paymentGateways: cleanedGateways });
      await refreshSettings();
      setSaved(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell title="Payment Gateways Configuration">
      <form
        onSubmit={handleSave}
        className="max-w-5xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5 text-xs"
      >
        <PaymentGatewaysManager gateways={gateways} onChange={setGateways} />

        {saved && (
          <p className="text-emerald-600 font-semibold">
            Payment gateway checkout options saved and published live.
          </p>
        )}

        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <p className="text-[11px] text-slate-500">
            Active gateways appear immediately on the public /checkout page.
          </p>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-lg font-semibold bg-[#1D4ED8] text-white hover:bg-[#1E40AF] transition-colors disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Payment Gateways'}
          </button>
        </div>
      </form>
    </AdminShell>
  );
}
