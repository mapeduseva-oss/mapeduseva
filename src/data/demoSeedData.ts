import { serverTimestamp, writeBatch, doc, getDoc, getDocs, getCountFromServer, collection, query, where } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../services/firebase';
import type {
  BlogPostItem,
  CareerOpening,
  Category,
  Course,
  CourseBundle,
  CourseDocumentItem,
  Instructor,
  PartnerItem,
  PartnerSchoolItem,
  PaymentGatewayConfig,
  PaymentGatewayProvider,
  SocialPlatformItem,
  SocialPlatformType,
  StudyMaterial,
  SubscriptionPlanItem,
  TutorialItem,
  WebsiteSettings,
  WhyChooseCardItem,
} from '../types/academy';

export const PAYMENT_GATEWAY_CATALOG: Array<{
  provider: PaymentGatewayProvider;
  label: string;
  description: string;
  defaultMethods: string[];
  supportsServerCheckout: boolean;
  envHint?: string;
}> = [
  {
    provider: 'razorpay',
    label: 'Razorpay',
    description: 'UPI, Credit & Debit Cards, NetBanking, Wallets & EMI via Razorpay Checkout.',
    defaultMethods: ['UPI', 'Credit/Debit Cards', 'NetBanking', 'Wallets'],
    supportsServerCheckout: true,
    envHint: 'RAZORPAY_KEY_ID & RAZORPAY_KEY_SECRET',
  },
  {
    provider: 'cashfree',
    label: 'Cashfree Payments',
    description: 'Fast Indian PG supporting UPI Intent, RuPay/Visa/Mastercard, NetBanking & Pay Later.',
    defaultMethods: ['UPI', 'Credit/Debit Cards', 'NetBanking', 'Wallets'],
    supportsServerCheckout: true,
    envHint: 'CASHFREE_APP_ID & CASHFREE_SECRET_KEY',
  },
  {
    provider: 'enkash',
    label: 'Enkash',
    description: 'Corporate & student checkout supporting commercial cards, UPI, and bank transfers.',
    defaultMethods: ['Credit/Debit Cards', 'UPI', 'NetBanking'],
    supportsServerCheckout: true,
    envHint: 'ENKASH_MID & ENKASH_SECRET_KEY',
  },
  {
    provider: 'payu',
    label: 'PayU India',
    description: 'Trusted checkout across UPI, domestic/international cards, and 50+ Indian banks.',
    defaultMethods: ['UPI', 'Credit/Debit Cards', 'NetBanking', 'Wallets'],
    supportsServerCheckout: true,
    envHint: 'PAYU_MERCHANT_KEY & PAYU_SALT',
  },
  {
    provider: 'easebuzz',
    label: 'Easebuzz',
    description: 'Education fee collection gateway with UPI QR, cards, and instant bank splits.',
    defaultMethods: ['UPI', 'Credit/Debit Cards', 'NetBanking'],
    supportsServerCheckout: true,
    envHint: 'EASEBUZZ_KEY & EASEBUZZ_SALT',
  },
  {
    provider: 'phonepe',
    label: 'PhonePe Payment Gateway',
    description: 'Zero-friction PhonePe UPI intent, QR collect, cards, and NetBanking.',
    defaultMethods: ['UPI', 'Credit/Debit Cards', 'NetBanking'],
    supportsServerCheckout: true,
    envHint: 'PHONEPE_MERCHANT_ID & PHONEPE_SALT_KEY',
  },
  {
    provider: 'instamojo',
    label: 'Instamojo',
    description: 'Quick hosted checkout and payment links for courses and workshops.',
    defaultMethods: ['UPI', 'Credit/Debit Cards', 'NetBanking', 'Wallets'],
    supportsServerCheckout: true,
    envHint: 'INSTAMOJO_API_KEY & INSTAMOJO_AUTH_TOKEN',
  },
  {
    provider: 'paytm',
    label: 'Paytm Payment Gateway',
    description: 'Paytm UPI, Paytm Wallet, Postpaid, cards, and NetBanking.',
    defaultMethods: ['UPI', 'Wallets', 'Credit/Debit Cards', 'NetBanking'],
    supportsServerCheckout: true,
    envHint: 'PAYTM_MID & PAYTM_MERCHANT_KEY',
  },
  {
    provider: 'stripe',
    label: 'Stripe',
    description: 'Global Visa/Mastercard/Amex, Apple Pay & Google Pay for international learners.',
    defaultMethods: ['Credit/Debit Cards', 'Wallets'],
    supportsServerCheckout: true,
    envHint: 'STRIPE_SECRET_KEY',
  },
  {
    provider: 'manual_upi',
    label: 'Direct UPI Transfer (QR / VPA)',
    description: 'Pay directly via PhonePe, Google Pay, or BHIM UPI and submit UTR for quick approval.',
    defaultMethods: ['UPI'],
    supportsServerCheckout: false,
  },
  {
    provider: 'bank_transfer',
    label: 'Bank Transfer (NEFT / IMPS / RTGS)',
    description: 'Remit course fees directly to academy bank account and submit UTR reference.',
    defaultMethods: ['Bank Transfer'],
    supportsServerCheckout: false,
  },
  {
    provider: 'custom',
    label: 'Custom Gateway / Payment Link',
    description: 'Custom payment partner or hosted checkout link configured by Academy Admin.',
    defaultMethods: ['UPI', 'Credit/Debit Cards', 'NetBanking'],
    supportsServerCheckout: false,
  },
];

export const SOCIAL_PLATFORM_OPTIONS: Array<{
  value: SocialPlatformType;
  label: string;
  placeholder: string;
}> = [
  { value: 'youtube', label: 'YouTube', placeholder: 'https://youtube.com/@yourchannel' },
  { value: 'linkedin', label: 'LinkedIn', placeholder: 'https://linkedin.com/company/youracademy' },
  { value: 'instagram', label: 'Instagram', placeholder: 'https://instagram.com/yourhandle' },
  { value: 'twitter', label: 'X (Twitter)', placeholder: 'https://x.com/yourhandle' },
  { value: 'facebook', label: 'Facebook', placeholder: 'https://facebook.com/yourpage' },
  { value: 'telegram', label: 'Telegram', placeholder: 'https://t.me/yourchannel' },
  { value: 'whatsapp', label: 'WhatsApp Channel', placeholder: 'https://whatsapp.com/channel/...' },
  { value: 'github', label: 'GitHub', placeholder: 'https://github.com/yourorg' },
  { value: 'discord', label: 'Discord', placeholder: 'https://discord.gg/yourinvite' },
  { value: 'threads', label: 'Threads', placeholder: 'https://threads.net/@yourhandle' },
  { value: 'website', label: 'Blog / Website', placeholder: 'https://yourwebsite.com' },
  { value: 'other', label: 'Custom Platform', placeholder: 'https://...' },
];

export function resolveAssetPath(assetPath: string): string {
  if (!assetPath) return assetPath;
  if (/^(https?:|data:|blob:)/i.test(assetPath)) return assetPath;
  const base =
    typeof import.meta !== 'undefined' && import.meta.env
      ? import.meta.env.BASE_URL || '/'
      : '/';
  const clean = assetPath.replace(/^\/+/, '');
  if (base === './' || base === '.') return `./${clean}`;
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  return `${normalizedBase}${clean}`;
}

export const BRAND_LOGO_PATH = resolveAssetPath(
  '/assets/aistudio/M.A.P._Enterprises_Gold-Blue_Emblem_e5e8b813.png'
);
export const BRAND_PARENT_UNIT = 'A Unit of M.A.P. Enterprises';

export const GENERATED_ASSETS = {
  hero: resolveAssetPath('/src/assets/images/hero_academy_learning_1795692120331.jpg'),
  webEng: resolveAssetPath('/src/assets/images/course_web_engineering_1795692119778.jpg'),
  dataAi: resolveAssetPath('/src/assets/images/course_data_ai_1795692120824.jpg'),
  finance: resolveAssetPath('/src/assets/images/course_finance_banking_1795692121259.jpg'),
  instructor: resolveAssetPath('/src/assets/images/instructor_portrait_1_1795692121451.jpg'),
};

export const DEFAULT_WEBSITE_SETTINGS: Omit<WebsiteSettings, 'updatedAt'> = {
  settingsId: 'main',
  siteName: "Professional's Academy",
  tagline: 'Learn Today, Lead Tomorrow.',
  footerCopyright: `© ${new Date().getFullYear()} Professional's Academy · ${BRAND_PARENT_UNIT}. All rights reserved.`,
  logo: BRAND_LOGO_PATH,
  favicon: BRAND_LOGO_PATH,
  heroTitle: 'Structured Education for Career & Competitive Excellence',
  heroSubtitle:
    'Master competitive examinations, modern software engineering, banking & finance, and applied artificial intelligence with mentor-led courses, curated study materials, and verified certificates.',
  heroBadge: 'Academic & Career Learning Platform',
  heroCard: {
    enabled: true,
    cardSize: 'large',
    aspectRatio: '4/3',
    minHeightPx: 440,
    imageUrl: GENERATED_ASSETS.hero,
    imageAlt: "Learners studying at Professional's Academy",
    imageFit: 'cover',
    backgroundType: 'solid',
    backgroundColor: '#0B1F3A',
    gradientFrom: '#0B1F3A',
    gradientTo: '#1D4ED8',
    gradientDirection: 'to-br',
    overlayEnabled: true,
    overlayColor: '#0B1120',
    showCaption: true,
    captionBadge: BRAND_PARENT_UNIT,
    captionTitle: 'Mentor-led cohorts, timed mock exams & QR-verified credentials.',
    captionBadgeColor: '#FCD34D',
    captionTextColor: '#FFFFFF',
    borderColor: '#FBBF24',
    slides: [],
    autoPlay: true,
    slideIntervalSec: 4,
    transitionStyle: 'slide',
    showControls: true,
  },
  heroBackground: {
    imageUrl: GENERATED_ASSETS.hero,
    imageOpacity: 20,
    backgroundType: 'solid',
    backgroundColor: '#0B1120',
    gradientFrom: '#0B1120',
    gradientTo: '#1E293B',
    overlayOpacity: 85,
  },
  promoBanner: '',
  popupBannerEnabled: true,
  popupBannerBadge: 'Admissions Open 2026',
  popupBannerTitle: 'New Batches & Scholarship Offers Live',
  popupBannerMessage:
    "Join mentor-led cohorts in Competitive Exams, Banking & Finance, Full-Stack Engineering, and Applied AI. Use code WELCOME10 at checkout for 10% instant fee savings.",
  popupBannerImage: GENERATED_ASSETS.hero,
  popupBannerCtaText: 'Explore Courses',
  popupBannerCtaLink: '/courses',
  tutorialsSectionTitle: 'Focused Video Tutorials',
  tutorialsSectionSubtitle:
    'The valuable tutorials crafted by our community of certified educators and industry experts',
  whyChooseSectionTitle: "Why Choose Professional's Academy?",
  whyChooseSectionSubtitle: "We're committed to providing the best learning experience",
  whyChooseCards: [
    {
      id: 'wc-1',
      icon: 'graduation',
      title: 'Expert Instructors',
      description: 'Learn from industry professionals with years of experience.',
    },
    {
      id: 'wc-2',
      icon: 'laptop',
      title: 'Hands-on Projects',
      description: 'Apply your knowledge with real-world projects and assignments.',
    },
    {
      id: 'wc-3',
      icon: 'award',
      title: 'Certificates',
      description: 'Earn certificates to showcase your skills to employers.',
    },
    {
      id: 'wc-4',
      icon: 'clock',
      title: 'Learn at Your Pace',
      description: 'Access course materials anytime, anywhere, at your convenience.',
    },
  ] satisfies WhyChooseCardItem[],
  learningJourneyTitle: 'Your Learning Journey',
  learningJourneySubtitle: 'Follow a structured path to success',
  welcomeEmailEnabled: true,
  welcomeEmailFrom: 'mapeducation@gmail.com',
  welcomeEmailSubject: "Welcome to Professional's Academy — Your Learning Journey Begins!",
  welcomeEmailBody:
    "Welcome to Professional's Academy (A Unit of M.A.P. Enterprises). Your learner account is ready—explore structured courses, focused video tutorials, and mock tests anytime from your Student Dashboard.",
  aboutStory:
    "Professional's Academy was established to bridge the gap between theoretical coursework and real-world examination and industry readiness. We bring together academic scholars, banking specialists, and senior software architects to deliver structured, outcome-oriented learning.",
  aboutMission:
    'To make rigorous, mentor-guided education accessible across India and globally through transparent curricula, practice assessments, and verifiable credentials.',
  aboutVision:
    'Building a lifelong learning institution where ambitious students and working professionals transform capability into measurable career growth.',
  aboutMethodology:
    'Every course combines concept-first video lectures, structured chapter notes, timed mock examinations, and practical assignments reviewed against clear rubrics.',
  aboutApproach:
    'Learn at your pace with chapter-wise milestones, track completion automatically, and validate knowledge with real assessments.',
  whyChooseUs: [
    'Structured chapter-by-chapter curriculum built by domain practitioners',
    'Downloadable study notes, worksheets, and timed mock test series',
    'Verifiable QR-coded completion certificates upon meeting course criteria',
    'Transparent pricing with instant enrollment and GST invoices',
  ],
  achievements: [
    { label: 'Structured Tracks', value: '12+ Domains' },
    { label: 'Assessment Format', value: 'MCQ & Projects' },
    { label: 'Certification', value: 'QR-Verified PDF' },
    { label: 'Support Window', value: 'Mon–Sat, 9–7 IST' },
  ],
  teamMembers: [
    {
      id: 'team-1',
      name: 'Dr. Arvind Raghavan',
      role: 'Academic Director',
      bio: '18+ years designing quantitative aptitude and executive engineering curricula.',
      photo: GENERATED_ASSETS.instructor,
    },
    {
      id: 'team-2',
      name: 'Meera Deshmukh',
      role: 'Head of Banking & Finance',
      bio: 'Former treasury analyst mentoring national banking and regulatory exam aspirants.',
      photo: GENERATED_ASSETS.instructor,
    },
    {
      id: 'team-3',
      name: 'Siddharth Nair',
      role: 'Principal Systems Instructor',
      bio: 'Distributed systems architect teaching full-stack TypeScript and cloud engineering.',
      photo: GENERATED_ASSETS.instructor,
    },
  ],
  testimonials: [
    {
      id: 'demo-t1',
      name: 'Rohan Kulkarni (Demo)',
      role: 'Software Engineer',
      organization: 'FinTech Systems',
      courseTitle: 'Full-Stack Web Engineering with TypeScript & Cloud',
      quote:
        'Sample review: Moving from unstructured tutorials to chapter-based milestones and code reviews helped me ship a complete production capstone in six weeks.',
      photoUrl: '',
      isDemo: true,
    },
    {
      id: 'demo-t2',
      name: 'Ananya Verma (Demo)',
      role: 'Probationary Officer Aspirant',
      organization: 'Banking Cohort',
      courseTitle: 'Banking, Finance & Quantitative Mastery',
      quote:
        'Sample review: The timed mock tests and downloadable formula sheets improved my speed and accuracy noticeably during practice rounds.',
      photoUrl: '',
      isDemo: true,
    },
    {
      id: 'demo-t3',
      name: 'Karthik Subramanian (Demo)',
      role: 'Data Analyst',
      organization: 'Analytics Practice',
      courseTitle: 'Applied Data Science & Machine Learning',
      quote:
        'Sample review: Clear statistical foundations paired with practical worksheets made complex modeling concepts straightforward to apply at work.',
      photoUrl: '',
      isDemo: true,
    },
  ],
  faqHeadline: 'Frequently Asked Questions',
  faqSubtitle: 'Answers regarding enrollments, certificates, payments, and learning access.',
  faqs: [
    {
      question: 'How do I access a course after enrollment?',
      answer:
        'Once your payment is completed and verified, the course appears immediately under My Courses in your Student Dashboard with full access to video lectures, study notes, and assessments.',
    },
    {
      question: 'Do courses include completion certificates?',
      answer:
        'Yes. Courses with certification enabled issue a downloadable PDF certificate containing a unique verification ID and QR code once you complete the required lessons.',
    },
    {
      question: 'What payment methods are accepted?',
      answer:
        'We support UPI, debit and credit cards, net banking, wallets, and bank transfers through our integrated payment gateways with GST-compliant invoicing.',
    },
    {
      question: 'Can I access course videos before completing payment?',
      answer:
        'Full course curriculum outlines are visible on every course detail page. Video lectures, downloadable notes, and assessments unlock once payment is completed.',
    },
  ],
  corporateContactCard: {
    enabled: true,
    showOnPrivacy: true,
    showOnTerms: true,
    showOnRefund: true,
    showOnAgreements: true,
    cardTitle: 'Official Corporate & Grievance Contact Details',
    organizationLabel: 'Organization',
    organizationName: 'M.A.P. Enterprises',
    organizationSubtext: 'A Unit of M.A.P. Enterprises',
    supportDeskLabel: 'Support Desk',
    supportEmail: 'admissions@professionalsacademy.edu.in',
    supportPhone: '+91 80 4120 8900',
    addressLabel: 'Registered Office Address',
    officeAddress: '42 Academic Plaza, Indiranagar 100 Feet Road, Bengaluru, Karnataka 560038',
    hoursLabel: 'Support Hours',
    supportHours: 'Monday – Saturday, 9:00 AM – 7:00 PM IST',
    extraNote: '',
  },
  needAssistanceCard: {
    enabled: true,
    showOnPrivacy: true,
    showOnTerms: true,
    showOnRefund: true,
    showOnAgreements: true,
    title: 'Need Assistance?',
    description: 'Reach our official support desk for any policy, billing, or privacy clarification.',
    email: 'admissions@professionalsacademy.edu.in',
    phone: '+91 80 4120 8900',
    ctaLabel: 'Contact Support Desk',
    ctaUrl: '/contact',
  },
  privacyPolicy: `1. Introduction
Welcome to Professional's Academy (A Unit of M.A.P. Enterprises). We are committed to protecting your personal information and your right to privacy. This Privacy Policy explains how we collect, use, store, disclose, and safeguard your information when you visit our platform, register for an account, enroll in paid courses, or use our learning services.

2. Information We Collect
We collect only the information necessary to provide a secure and personalized learning experience:
- Account & Profile Details: Full name, email address, mobile number, profile picture, and login credentials.
- Billing & Transaction Details: Billing address, state, optional company GSTIN for tax invoices, order IDs, and payment reference numbers.
- Learning & Activity Data: Enrolled courses, lesson completion progress, quiz/assignment submissions, and issued certificate records.
- Technical & Usage Information: Browser type, device information, IP address, and session timestamps used strictly for security and platform reliability.

3. How We Use Your Information
We process your personal information for the following legitimate educational and operational purposes:
- Creating and managing your student or instructor account.
- Processing course purchases, generating GST-compliant invoices, and verifying enrollments.
- Delivering video lessons, study materials, assessments, and QR-verified completion certificates.
- Sending transactional emails including account confirmations, password resets, payment receipts, and support updates.
- Preventing unauthorized access, fraud, account sharing, and copyright violations.

4. Payment Security & Third-Party Gateways
All online payments are processed through authorized third-party payment gateways using encrypted connections. Professional's Academy never stores your full debit/credit card number, CVV, UPI PIN, or net-banking passwords on our servers.

5. Cookies & Local Storage
We use essential browser storage and cookies to maintain active sign-in sessions, preserve your shopping cart, remember theme preferences, and keep the platform fast and responsive.

6. Data Sharing & Disclosure
We do not sell, rent, or trade your personal data to third parties. Information may be shared only with:
- Payment gateway partners solely to process and verify your transactions.
- Cloud infrastructure and email delivery providers operating under strict confidentiality obligations.
- Regulatory or legal authorities when required to comply with applicable Indian law or court orders.

7. Data Retention & Security Measures
Your account, enrollment, and certificate verification records are retained for as long as your account remains active or as required by tax and legal regulations. Access to user data is strictly isolated through role-based security rules and encrypted transport.

8. Your Rights & Choices
You may review and update your profile information from your Student Dashboard at any time. To request account updates, data access, or account deletion, please write to our official support email listed below.

9. Eligibility & Minor Privacy
Our services are intended for learners aged 18 years and above, or minors accessing the platform under the direct supervision and consent of a parent or legal guardian.

10. Grievance Officer & Contact Information
If you have any questions, concerns, or grievances regarding this Privacy Policy or how your data is handled, please contact our support desk using the official email, phone number, and registered address provided below.

11. Updates to This Policy
We may update this Privacy Policy periodically to reflect operational, legal, or regulatory changes. The updated version becomes effective immediately upon publication on this page.`,
  termsConditions: `1. Acceptance of Terms
By accessing, browsing, registering on, or purchasing any course, bundle, or tutorial from Professional's Academy (A Unit of M.A.P. Enterprises), you agree to be legally bound by these Terms & Conditions and our Privacy Policy and Refund & Returns Policy.

2. Eligibility
You must be at least 18 years of age to create an account and purchase courses independently. Learners under 18 may use the platform only with the involvement, consent, and supervision of a parent or legal guardian who agrees to be bound by these Terms.

3. User Accounts & Account Security
- You agree to provide accurate, complete, and current registration and billing information.
- You are solely responsible for maintaining the confidentiality of your login credentials.
- Each enrollment grants a strictly personal, single-user account. Sharing login credentials with others is prohibited and may result in suspension without refund.

4. Course Enrollment, Payments & GST
- Access to any course, video tutorial, downloadable resource, or assessment requires completed and verified payment of the listed fee.
- Prices are listed in Indian Rupees (INR) and are subject to applicable Goods and Services Tax (GST) as configured at checkout.
- GST-compliant invoices are generated for verified paid orders using the billing details provided by you.
- We reserve the right to update course fees, launch promotional offers, or discontinue specific bundles at any time prior to purchase.

5. Intellectual Property Rights
All platform content—including video lectures, live session recordings, PDF notes, source code, mock tests, graphics, branding, and software—is the exclusive intellectual property of Professional's Academy or its licensed educators and is protected under applicable Indian copyright laws.
- Upon verified payment, you receive a limited, non-exclusive, non-transferable license to access the content strictly for personal, non-commercial educational use.
- Recording, downloading unauthorized copies, redistributing, reselling, or publicly sharing course material is strictly prohibited.

6. Acceptable Use & Prohibited Conduct
You agree not to:
- Attempt to bypass payment gates, security controls, or access restrictions.
- Reverse engineer, scrape, mirror, or disrupt platform services.
- Post unlawful, abusive, defamatory, or infringing content in reviews, assignments, or support tickets.

7. Course Access, Updates & Certificates
- Course validity follows the access duration displayed on the respective course page at the time of purchase.
- Completion certificates with unique verification IDs and QR codes are issued only after meeting the course's completion criteria.
- Certificates verify completion of our academy curriculum and do not represent a university degree unless explicitly stated.

8. Disclaimers & Limitation of Liability
All courses and services are provided on an "as is" and "as available" basis without warranties of any kind, whether express or implied. While we strive for academic excellence, we do not guarantee specific exam ranks, job placements, or earnings outcomes. To the maximum extent permitted by law, our total aggregate liability for any claim arising out of or relating to the platform is strictly limited to the fee actually paid by you for the specific course in question.

9. Indemnification
You agree to indemnify and hold harmless Professional's Academy, M.A.P. Enterprises, its leadership, instructors, and staff from any claims, damages, or expenses arising from your violation of these Terms or misuse of platform content.

10. Governing Law & Jurisdiction
These Terms & Conditions are governed by and construed in accordance with the laws of India. Any disputes arising under or in connection with these Terms shall be subject to the exclusive jurisdiction of the competent courts in India at the location of our registered office.

11. Modifications to Terms
We reserve the right to revise these Terms & Conditions at any time. Continued use of the platform after updated Terms are posted constitutes your acceptance of the revised Terms.

12. Contact Information
For any questions regarding these Terms & Conditions, please contact our admissions and support team using the official contact details listed below.`,
  refundPolicy: `1. Overview & Digital Course Policy
At Professional's Academy (A Unit of M.A.P. Enterprises), we are committed to delivering high-quality, structured online education and transparent billing. Because our courses, bundles, and tutorials are digital educational products, refunds and returns are governed strictly by the guidelines outlined below.

2. Eligibility for Refund
A learner may submit a refund request only if all of the following conditions are satisfied:
- The request is raised within 7 calendar days of the original verified payment date.
- Less than 20% of the total course curriculum (videos, modules, or assessments) has been accessed or completed.
- No downloadable course resources, mock test packs, or completion certificates have been downloaded or issued.

3. Non-Refundable Items & Conditions
Refunds or returns are not applicable in the following cases:
- Refund requests submitted after 7 calendar days from the date of purchase.
- Courses where 20% or more of the lessons have been viewed or completed.
- Individual short-format video tutorials, downloadable PDF study materials, or already issued certificates.
- Promotional combo bundles once content from any included course exceeds the eligibility threshold.
- Accounts suspended due to credential sharing, unauthorized recording, piracy, or violation of our Terms & Conditions.

4. How to Request a Refund
To request a refund review, please submit a request through one of the following official channels:
- Raise a billing support ticket from your Student Dashboard, or
- Email our official support address listed below with your registered email, Order ID, payment transaction/UTR reference, course name, and reason for request.

5. Refund Review & Processing Timeline
- Every request is reviewed by our billing team within 2–3 business days of receiving complete order details.
- Once approved, the corresponding course enrollment is deactivated immediately.
- Approved refunds are processed back to the original payment method (bank account, UPI, or card) within 5–7 business days, subject to banking and payment gateway settlement timelines.
- Applicable payment gateway transaction charges or non-recoverable bank fees may be deducted where required.

6. Duplicate Payments & Technical Errors
If you were charged twice for the same order due to a payment gateway or network error, please share both transaction references with our support team. Verified duplicate payments are refunded in full within 5–7 business days.

7. Physical Goods & Shipping
All courses, tutorials, and certificates on this platform are delivered digitally online. No physical shipments or courier returns apply unless explicitly stated on a specific program page.`,
  cancellationPolicy: `1. Unpaid & Pending Orders
Orders with pending or incomplete payments may be cancelled prior to payment confirmation without any penalty. Unverified pending orders do not grant access to course content.

2. Cohort & Live Batch Cancellations
Enrolled learners wishing to cancel a scheduled cohort seat prior to batch commencement may submit a request via email or the Student Dashboard support desk. Approved cancellations follow the refund eligibility rules above.

3. Platform-Initiated Cancellations
In the rare event that a scheduled live cohort is cancelled or rescheduled by the academy, affected paid learners will be offered either a transfer to an equivalent batch or a full refund of the paid fee.`,
  courseAgreementTitle: 'Student Enrollment & Course Learning Agreement',
  courseAgreementUrl: '',
  courseAgreementBody: `1. Enrollment & Course Access Agreement
This Enrollment Agreement governs all courses, cohorts, mock test series, and downloadable study materials offered by Professional's Academy (A Unit of M.A.P. Enterprises). By enrolling in any course, you confirm that you have reviewed the course schedule, syllabus, and fee structure.

2. Single-Learner License & Intellectual Property
All course PDFs, lecture notes, recordings, worksheets, and assessments are licensed exclusively for the registered learner's personal study. Unauthorized copying, commercial redistribution, or sharing of credentials is strictly prohibited.

3. Academic Integrity & Certification
Course completion certificates with QR verification are issued upon completing required modules and passing milestone evaluations within the active validity window.`,
  allCoursesDocuments: [] satisfies CourseDocumentItem[],
  contactHeadline: 'Contact Admissions & Support',
  contactSubtitle:
    'Have a question about a course syllabus, institutional cohort, or enrollment? Reach us directly.',
  officeHours: 'Monday – Saturday, 9:00 AM – 7:00 PM IST',
  contactEmail: 'admissions@professionalsacademy.edu.in',
  enquiryEmail: 'enquiry@mapeduseva.co.in',
  inquiryEmail: 'info@mapeduseva.co.in',
  contactPhone: '+91 80 4120 8900',
  whatsappNumber: '918041208900',
  address: '42 Academic Plaza, Indiranagar 100 Feet Road, Bengaluru, Karnataka 560038',
  mapLat: 12.9784,
  mapLng: 77.6408,
  careersHeadline: "Careers at Professional's Academy",
  careersSubtitle:
    'Join educators, curriculum architects, and technologists shaping accessible career and competitive education.',
  careersIntro:
    "As a Unit of M.A.P. Enterprises, Professional's Academy partners with subject-matter practitioners, mentors, and platform engineers who care deeply about measurable learner outcomes.",
  careersEmail: 'careers@professionalsacademy.edu.in',
  careersOpenings: [
    {
      id: 'job-quant-mentor',
      title: 'Senior Quantitative Aptitude & Reasoning Mentor',
      department: 'Academics & Competitive Exams',
      location: 'Bengaluru / Hybrid',
      type: 'Full-Time',
      experience: '4+ Years',
      description:
        'Design structured chapter curricula, record crisp concept lectures, author timed mock exams, and mentor Banking, SSC, and UPSC aspirants.',
      active: true,
    },
    {
      id: 'job-ts-lead',
      title: 'Full-Stack TypeScript & Cloud Curriculum Lead',
      department: 'Engineering & AI Tracks',
      location: 'Remote / Hybrid',
      type: 'Full-Time',
      experience: '5+ Years',
      description:
        'Lead project-based cohorts in React, Node.js, TypeScript, and cloud architecture with practical code reviews and capstone assessments.',
      active: true,
    },
    {
      id: 'job-counselor',
      title: 'Academic Counselor & Student Success Advisor',
      department: 'Admissions & Learner Support',
      location: 'Bengaluru',
      type: 'Full-Time',
      experience: '2+ Years',
      description:
        'Guide prospective learners toward the right examination or upskilling track, coordinate cohort onboarding, and support active student milestones.',
      active: true,
    },
  ] satisfies CareerOpening[],
  blogHeadline: "Academic Insights & Career Journal",
  blogSubtitle:
    'Exam preparation frameworks, industry career roadmaps, study techniques, and announcements from our faculty.',
  blogPosts: [
    {
      id: 'blog-quant-accuracy',
      slug: 'how-to-build-speed-and-accuracy-for-competitive-exams',
      title: 'How to Build Speed and Accuracy for Competitive Examinations',
      category: 'Competitive Exams',
      author: 'Dr. Arvind Raghavan',
      publishedDate: '2026-11-18',
      readTime: '5 min read',
      coverImage: GENERATED_ASSETS.hero,
      excerpt:
        'A structured 4-step mock-analysis routine to reduce negative marking and boost percentile consistency under timed pressure.',
      content:
        "High scores in competitive examinations rarely come from memorizing isolated shortcuts. Consistent rankers treat every mock test as a diagnostic exercise.\n\n1. Separate Concept Gaps from Time Traps: Review wrong answers first, then review questions you answered correctly in over 90 seconds.\n\n2. Build an Error Log: Record recurring calculation slips, misread constraints, and formula gaps in a chapter-wise notebook.\n\n3. Practice in Two Passes: In Pass 1, secure every high-confidence question within 40 seconds; reserve Pass 2 for multi-step problems.\n\n4. Weekly Cumulative Revision: Re-solve 20 flagged problems every Sunday so speed stays sharp without sacrificing accuracy.",
      published: true,
    },
    {
      id: 'blog-fullstack-roadmap',
      slug: 'production-typescript-roadmap-for-working-developers',
      title: 'The Production TypeScript & Cloud Roadmap for Career Switchers',
      category: 'Software Engineering',
      author: 'Siddharth Nair',
      publishedDate: '2026-11-10',
      readTime: '6 min read',
      coverImage: GENERATED_ASSETS.webEng,
      excerpt:
        'Why building end-to-end typed APIs, authentication boundaries, and real deployments matters more than watching isolated syntax tutorials.',
      content:
        "Employers hiring full-stack engineers look for engineers who understand how data flows safely from the database to the browser.\n\nStart with strong TypeScript fundamentals—discriminated unions, schema validation, and predictable async state handling. Pair frontend mastery in React with real backend API design, role-based access rules, and automated builds.\n\nEvery Professional's Academy engineering cohort culminates in an evaluated capstone with architecture notes, clean security boundaries, and verifiable deployment.",
      published: true,
    },
    {
      id: 'blog-banking-finance',
      slug: 'financial-statement-literacy-for-banking-interviews',
      title: 'Financial Statement Literacy for Banking & Treasury Interviews',
      category: 'Banking & Finance',
      author: 'Meera Deshmukh',
      publishedDate: '2026-11-02',
      readTime: '4 min read',
      coverImage: GENERATED_ASSETS.finance,
      excerpt:
        'Essential liquidity ratios, credit appraisal metrics, and macroeconomic indicators every banking aspirant should articulate clearly.',
      content:
        "Whether preparing for Probationary Officer interviews or corporate treasury roles, interviewers test whether you can connect financial ratios to real business decisions.\n\nFocus on understanding why Debt-to-Equity, Interest Coverage, Current Ratio, and Net Interest Margin move together. Practice explaining a sample balance sheet in plain, structured language in under two minutes.",
      published: true,
    },
  ] satisfies BlogPostItem[],
  socialLinks: {
    youtube: 'https://youtube.com',
    linkedin: 'https://linkedin.com',
    instagram: 'https://instagram.com',
    twitter: 'https://x.com',
  },
  socialPlatforms: [
    { id: 'soc-youtube', platform: 'youtube', label: 'YouTube', url: 'https://youtube.com', enabled: true },
    { id: 'soc-linkedin', platform: 'linkedin', label: 'LinkedIn', url: 'https://linkedin.com', enabled: true },
    { id: 'soc-instagram', platform: 'instagram', label: 'Instagram', url: 'https://instagram.com', enabled: true },
    { id: 'soc-twitter', platform: 'twitter', label: 'X (Twitter)', url: 'https://x.com', enabled: true },
  ] satisfies SocialPlatformItem[],
  seoTitle: "Professional's Academy — Online Courses, Mock Tests & Career Certification",
  seoDescription:
    'Learn Today, Lead Tomorrow. Explore structured courses across Competitive Exams, Banking, Web Development, Data Science, and AI.',
  currency: 'INR',
  gstEnabled: true,
  gstRate: 18,
  gstMode: 'inclusive',
  gstin: '',
  gstLegalName: 'M.A.P. Enterprises',
  gstSacCode: '999293',
  gstState: 'Uttar Pradesh',
  certificateSettings: {
    signerName: 'Dr. Arvind Raghavan',
    signerTitle: "Academic Director, Professional's Academy",
    minCompletionPercent: 80,
  },
  maintenanceMode: false,
  paymentGateways: [
    {
      id: 'gw-razorpay',
      provider: 'razorpay',
      displayName: 'Razorpay Secure Checkout',
      description: 'Pay instantly via UPI, Credit/Debit Cards, NetBanking & Wallets.',
      enabled: true,
      isDefault: true,
      environment: 'production',
      supportedMethods: ['UPI', 'Credit/Debit Cards', 'NetBanking', 'Wallets'],
      instructions: 'Instant server-verified payment. Course unlocks immediately upon verification.',
    },
    {
      id: 'gw-cashfree',
      provider: 'cashfree',
      displayName: 'Cashfree Payments',
      description: 'Fast UPI Intent, Cards, NetBanking & EMI powered by Cashfree PG.',
      enabled: true,
      isDefault: false,
      environment: 'production',
      supportedMethods: ['UPI', 'Credit/Debit Cards', 'NetBanking', 'Wallets'],
      instructions: 'Supports all major Indian UPI apps, RuPay/Visa/Mastercard, and NetBanking.',
    },
    {
      id: 'gw-enkash',
      provider: 'enkash',
      displayName: 'Enkash Checkout',
      description: 'Commercial cards, student cards, UPI & NetBanking powered by Enkash.',
      enabled: true,
      isDefault: false,
      environment: 'production',
      supportedMethods: ['Credit/Debit Cards', 'UPI', 'NetBanking'],
      instructions: 'Pay securely via Enkash checkout or submit your Enkash payment reference.',
    },
    {
      id: 'gw-manual-upi',
      provider: 'manual_upi',
      displayName: 'Direct UPI / Bank NEFT Transfer',
      description: 'Transfer directly to academy UPI / bank account and enter UTR reference.',
      enabled: true,
      isDefault: false,
      environment: 'production',
      supportedMethods: ['UPI', 'Bank Transfer'],
      upiId: '',
      bankDetails: '',
      instructions: 'Complete payment to the displayed UPI ID or bank account and enter your 12-digit UTR number.',
    },
  ] satisfies PaymentGatewayConfig[],
  subscriptionPlans: [] satisfies SubscriptionPlanItem[],
  partnerSchools: [
    {
      id: 'sch-national-public',
      schoolName: "National Public High School, Indiranagar",
      city: 'Bengaluru',
      pincode: '560038',
      board: 'CBSE',
      sampleStudentId: 'NPHS-2026-1042',
      sampleParentMobile: '9876543210',
      sampleDob: '2012-05-14',
      tuitionFee: 14500,
      activityFee: 1800,
    },
    {
      id: 'sch-st-xavier',
      schoolName: "St. Xavier's Collegiate Academy",
      city: 'Kolkata',
      pincode: '700016',
      board: 'ICSE / ISC',
      sampleStudentId: 'SXCA-2026-2198',
      sampleParentMobile: '9830011223',
      sampleDob: '2011-08-22',
      tuitionFee: 16200,
      activityFee: 2100,
    },
    {
      id: 'sch-delhi-scholar',
      schoolName: 'Delhi Scholars Modern Vidyalaya',
      city: 'New Delhi',
      pincode: '110017',
      board: 'CBSE',
      sampleStudentId: 'DSMV-2026-3081',
      sampleParentMobile: '9811122334',
      sampleDob: '2013-02-09',
      tuitionFee: 13800,
      activityFee: 1500,
    },
    {
      id: 'sch-maharashtra-convent',
      schoolName: 'Sahyadri International School',
      city: 'Pune',
      pincode: '411004',
      board: 'Maharashtra State & CBSE',
      sampleStudentId: 'SIS-2026-4410',
      sampleParentMobile: '9822055667',
      sampleDob: '2010-11-30',
      tuitionFee: 12900,
      activityFee: 1450,
    },
  ] satisfies PartnerSchoolItem[],
  partners: [] satisfies PartnerItem[],
  partnersSection: {
    enabled: true,
    eyebrow: 'Trusted Collaborations',
    title: 'Our Partners',
    subtitle: 'Academic institutions, training allies & partner organizations',
    autoScroll: true,
    direction: 'left',
    speedSec: 28,
    pauseOnHover: true,
    repeatToFill: false,
    showLogo: true,
    showRole: true,
    showWebsiteLink: true,
    showOnAboutPage: true,
    cardStyle: 'card',
  },
  learningPathSteps: [
    {
      step: '1',
      title: 'Choose Your Course',
      description: 'Browse our catalog and find the perfect course that matches your goals and interests.',
    },
    {
      step: '2',
      title: 'Learn at Your Pace',
      description: 'Access course materials anytime, anywhere, and learn at a pace that suits your schedule.',
    },
    {
      step: '3',
      title: 'Practice with Projects',
      description: 'Apply your knowledge through hands-on projects and assignments designed for real-world scenarios.',
    },
    {
      step: '4',
      title: 'Get Certified',
      description: 'Earn a certificate upon completion to showcase your new skills to employers and advance your career.',
    },
  ],
  numberFormatting: {
    enabled: true,
    threshold: 1000,
    decimals: 1,
    trimTrailingZeros: true,
    uppercaseSuffix: true,
    applyToPrices: false,
    applyToCounts: true,
  },
  designSettings: {
    accentColor: '#1D4ED8',
    borderRadiusPx: 12,
    segments: {},
  },
};

export const DEMO_CATEGORIES: Array<Omit<Category, 'createdAt' | 'updatedAt'>> = [
  { categoryId: 'cat_comp_exams', name: 'Competitive Examinations', slug: 'competitive-examinations', description: 'Structured prep for JEE, NEET, UPSC, CAT, CLAT, NDA & state civil services.', status: 'active', sortOrder: 1, isDemo: true },
  { categoryId: 'cat_school_ed', name: 'School Education', slug: 'school-education', description: 'Board exam foundations for Class 8–10 and Class 11–12 PCM/PCB.', status: 'active', sortOrder: 2, isDemo: true },
  { categoryId: 'cat_banking_fin', name: 'Banking and Finance', slug: 'banking-and-finance', description: 'IBPS, SBI PO, CA Foundation, Tally Prime, Stock Markets & treasury.', status: 'active', sortOrder: 3, isDemo: true },
  { categoryId: 'cat_govt_prep', name: 'Government Job Preparation', slug: 'government-job-preparation', description: 'SSC CGL, CHSL, Railways, and quantitative speed drills.', status: 'active', sortOrder: 4, isDemo: true },
  { categoryId: 'cat_cloud_devops', name: 'Cloud & DevOps', slug: 'cloud-and-devops', description: 'AWS Cloud Fundamentals, containers, CI/CD pipelines, and cloud infrastructure.', status: 'active', sortOrder: 5, isDemo: true },
  { categoryId: 'cat_web_dev', name: 'Web & Mobile Development', slug: 'web-development', description: 'Modern full-stack React, Node.js, TypeScript, and Flutter mobile apps.', status: 'active', sortOrder: 6, isDemo: true },
  { categoryId: 'cat_programming', name: 'Programming', slug: 'programming', description: 'Python, JavaScript, data structures, and system algorithms.', status: 'active', sortOrder: 7, isDemo: true },
  { categoryId: 'cat_data_science', name: 'Data Science', slug: 'data-science', description: 'Statistics, SQL analytics, Python visualization, and modeling.', status: 'active', sortOrder: 8, isDemo: true },
  { categoryId: 'cat_ai', name: 'Artificial Intelligence', slug: 'artificial-intelligence', description: 'Applied machine learning, Generative AI, and LLM engineering.', status: 'active', sortOrder: 9, isDemo: true },
  { categoryId: 'cat_digital_mkt', name: 'Digital Marketing', slug: 'digital-marketing', description: 'Performance marketing, SEO, analytics, and brand growth.', status: 'active', sortOrder: 10, isDemo: true },
  { categoryId: 'cat_prof_skills', name: 'Career Guidance & Skills', slug: 'professional-skills', description: 'Spoken English, interview mastery, leadership, and career roadmaps.', status: 'active', sortOrder: 11, isDemo: true },
];

export const DEMO_INSTRUCTORS: Array<Omit<Instructor, 'createdAt' | 'updatedAt'>> = [
  {
    instructorId: 'inst_arvind',
    name: 'Dr. Arvind Raghavan',
    photo: GENERATED_ASSETS.instructor,
    qualification: 'Ph.D. Applied Mathematics, IIT Madras',
    specialization: 'Quantitative Aptitude & Data Science',
    biography: 'Mentor to over 15,000 competitive exam and analytics learners with 18 years of academic teaching.',
    status: 'active',
    isDemo: true,
  },
  {
    instructorId: 'inst_meera',
    name: 'Meera Deshmukh',
    photo: GENERATED_ASSETS.instructor,
    qualification: 'CFA Charterholder, MBA Finance',
    specialization: 'Banking, Regulatory Exams & Corporate Finance',
    biography: 'Former institutional banking analyst specializing in IBPS, RBI Grade B, and financial valuation.',
    status: 'active',
    isDemo: true,
  },
  {
    instructorId: 'inst_siddharth',
    name: 'Siddharth Nair',
    photo: GENERATED_ASSETS.instructor,
    qualification: 'M.Tech Computer Science, Principal Architect',
    specialization: 'Full-Stack Web Engineering & Cloud Systems',
    biography: 'Builds resilient SaaS platforms and teaches modern TypeScript, React, and distributed architecture.',
    status: 'active',
    isDemo: true,
  },
  {
    instructorId: 'inst_kavita',
    name: 'Prof. Kavita Krishnan',
    photo: GENERATED_ASSETS.instructor,
    qualification: 'M.S. Machine Learning, Research Lead',
    specialization: 'Artificial Intelligence & Python',
    biography: 'Guides engineers from foundational statistics to production machine learning pipelines.',
    status: 'active',
    isDemo: true,
  },
  {
    instructorId: 'inst_vikram',
    name: 'Vikramaditya Sen',
    photo: GENERATED_ASSETS.instructor,
    qualification: 'PGDM IIM Kozhikode',
    specialization: 'Digital Marketing & Executive Communication',
    biography: 'Growth strategist helping professionals master acquisition funnels and analytical storytelling.',
    status: 'active',
    isDemo: true,
  },
];

export const DEMO_COURSES: Array<Omit<Course, 'createdAt' | 'updatedAt'>> = [
  {
    courseId: 'course_fullstack_ts',
    title: 'Full-Stack Web Engineering with TypeScript & Cloud',
    slug: 'full-stack-web-engineering-typescript-cloud',
    shortDescription: 'Design, build, and deploy scalable web applications with React, Node.js, TypeScript, and Firestore.',
    description: 'A comprehensive engineering program covering modern frontend architecture, REST APIs, database modeling, authentication, security rules, and cloud deployment.',
    thumbnail: GENERATED_ASSETS.webEng,
    banner: GENERATED_ASSETS.webEng,
    categoryId: 'cat_web_dev',
    categoryName: 'Web Development',
    instructorId: 'inst_siddharth',
    instructorName: 'Siddharth Nair',
    price: 5999,
    discountedPrice: 3499,
    level: 'Intermediate',
    duration: '36 Hours',
    language: 'English',
    learningObjectives: [
      'Architect modular React & TypeScript interfaces with clean state management',
      'Build hardened Express APIs with server-side validation and authentication',
      'Model scalable Firestore collections and author zero-trust security rules',
    ],
    requirements: ['Basic familiarity with HTML, CSS, and JavaScript fundamentals'],
    faqs: [
      { question: 'Is a capstone project included?', answer: 'Yes, you build and deploy a complete production web app.' },
    ],
    featured: true,
    published: true,
    certificateEnabled: true,
    enrollmentCount: 0,
    rating: 4.9,
    reviewCount: 0,
    seoTitle: "Full-Stack Web Engineering | Professional's Academy",
    seoDescription: 'Learn React, TypeScript, Express, and cloud deployment.',
    isDemo: true,
  },
  {
    courseId: 'course_banking_quant',
    title: 'Banking, Finance & Quantitative Mastery (IBPS / SBI / RBI)',
    slug: 'banking-finance-quantitative-mastery',
    shortDescription: 'Complete quantitative aptitude, data interpretation, banking awareness, and timed mock test series.',
    description: 'Engineered for serious banking and regulatory exam aspirants. Covers arithmetic shortcuts, DI sets, monetary policy, financial ratios, and full-length mock simulations.',
    thumbnail: GENERATED_ASSETS.finance,
    banner: GENERATED_ASSETS.finance,
    categoryId: 'cat_banking_fin',
    categoryName: 'Banking and Finance',
    instructorId: 'inst_meera',
    instructorName: 'Meera Deshmukh',
    price: 4499,
    discountedPrice: 2499,
    level: 'All Levels',
    duration: '42 Hours',
    language: 'English & Hindi',
    learningObjectives: [
      'Solve complex Data Interpretation sets under strict exam time limits',
      'Master Indian banking regulations, RBI frameworks, and fiscal indicators',
      'Benchmark readiness with timed MCQ mock tests and detailed explanations',
    ],
    requirements: ['High-school mathematics foundation'],
    featured: true,
    published: true,
    certificateEnabled: true,
    enrollmentCount: 0,
    rating: 4.8,
    reviewCount: 0,
    isDemo: true,
  },
  {
    courseId: 'course_applied_ai',
    title: 'Applied Data Science & Machine Learning Foundations',
    slug: 'applied-data-science-machine-learning',
    shortDescription: 'Hands-on statistics, Python data pipelines, supervised learning, and model evaluation.',
    description: 'Bridge statistical reasoning and practical machine learning. Includes Jupyter notebooks, regression/classification workflows, feature engineering, and business metrics.',
    thumbnail: GENERATED_ASSETS.dataAi,
    banner: GENERATED_ASSETS.dataAi,
    categoryId: 'cat_ai',
    categoryName: 'Artificial Intelligence',
    instructorId: 'inst_kavita',
    instructorName: 'Prof. Kavita Krishnan',
    price: 6499,
    discountedPrice: 3999,
    level: 'Intermediate',
    duration: '40 Hours',
    language: 'English',
    learningObjectives: [
      'Clean, transform, and visualize complex datasets in Python',
      'Train and validate regression, tree-based, and neural models',
      'Evaluate precision, recall, ROC-AUC, and real-world deployment trade-offs',
    ],
    requirements: ['Basic Python syntax familiarity'],
    featured: true,
    published: true,
    certificateEnabled: true,
    enrollmentCount: 0,
    rating: 4.9,
    reviewCount: 0,
    isDemo: true,
  },
  {
    courseId: 'course_career_free',
    title: 'Career Readiness, Quantitative Logic & Interview Prep',
    slug: 'career-readiness-quantitative-logic-free',
    shortDescription: 'Structured foundation program covering problem solving, resume architecture, and interview frameworks.',
    description: 'Designed as a practical foundation track for students and early-career professionals preparing for campus placements and competitive screening tests.',
    thumbnail: GENERATED_ASSETS.hero,
    banner: GENERATED_ASSETS.hero,
    categoryId: 'cat_prof_skills',
    categoryName: 'Professional Skills',
    instructorId: 'inst_arvind',
    instructorName: 'Dr. Arvind Raghavan',
    price: 1999,
    discountedPrice: 999,
    level: 'Beginner',
    duration: '12 Hours',
    language: 'English',
    learningObjectives: [
      'Approach aptitude and logical puzzles systematically',
      'Structure technical and business resumes for hiring panels',
    ],
    requirements: ['Open to all learners'],
    featured: true,
    published: true,
    certificateEnabled: true,
    enrollmentCount: 0,
    rating: 4.7,
    reviewCount: 0,
    isDemo: true,
  },
  {
    courseId: 'course_upsc_gs',
    title: 'Civil Services & Competitive General Studies Foundation',
    slug: 'civil-services-general-studies-foundation',
    shortDescription: 'Polity, economy, modern history, geography, and current affairs answer-writing frameworks.',
    description: 'Comprehensive syllabus coverage tailored for UPSC and State PSC prelims and mains with structured PDF handouts and practice test papers.',
    thumbnail: GENERATED_ASSETS.finance,
    banner: GENERATED_ASSETS.finance,
    categoryId: 'cat_comp_exams',
    categoryName: 'Competitive Examinations',
    instructorId: 'inst_arvind',
    instructorName: 'Dr. Arvind Raghavan',
    price: 7999,
    discountedPrice: 4999,
    level: 'All Levels',
    duration: '60 Hours',
    language: 'English & Hindi',
    featured: false,
    published: true,
    certificateEnabled: true,
    enrollmentCount: 0,
    rating: 4.8,
    reviewCount: 0,
    isDemo: true,
  },
  {
    courseId: 'course_govt_ssc',
    title: 'Government Job Mastery: SSC CGL, Railways & State Exams',
    slug: 'government-job-mastery-ssc-cgl',
    shortDescription: 'Targeted reasoning, quantitative speed drills, English comprehension, and general awareness.',
    description: 'High-yield exam preparation with chapter worksheets, formula compendiums, and timed mock papers.',
    thumbnail: GENERATED_ASSETS.finance,
    banner: GENERATED_ASSETS.finance,
    categoryId: 'cat_govt_prep',
    categoryName: 'Government Job Preparation',
    instructorId: 'inst_meera',
    instructorName: 'Meera Deshmukh',
    price: 3499,
    discountedPrice: 1999,
    level: 'Beginner',
    duration: '34 Hours',
    language: 'English & Hindi',
    featured: false,
    published: true,
    certificateEnabled: true,
    enrollmentCount: 0,
    rating: 4.7,
    reviewCount: 0,
    isDemo: true,
  },
  {
    courseId: 'course_python_dsa',
    title: 'Python Programming & Data Structures Intensive',
    slug: 'python-programming-data-structures',
    shortDescription: 'Master core Python, object-oriented design, recursion, trees, graphs, and coding interviews.',
    description: 'Build strong algorithmic thinking from scratch with step-by-step trace walkthroughs and coding assignments.',
    thumbnail: GENERATED_ASSETS.webEng,
    banner: GENERATED_ASSETS.webEng,
    categoryId: 'cat_programming',
    categoryName: 'Programming',
    instructorId: 'inst_siddharth',
    instructorName: 'Siddharth Nair',
    price: 3999,
    discountedPrice: 2299,
    level: 'Beginner',
    duration: '30 Hours',
    language: 'English',
    featured: false,
    published: true,
    certificateEnabled: true,
    enrollmentCount: 0,
    rating: 4.8,
    reviewCount: 0,
    isDemo: true,
  },
  {
    courseId: 'course_sql_analytics',
    title: 'SQL, Business Intelligence & Analytics Dashboards',
    slug: 'sql-business-intelligence-analytics',
    shortDescription: 'Write complex analytical SQL queries, design KPI metrics, and build executive reports.',
    description: 'Essential data skills for business analysts, product managers, and finance specialists.',
    thumbnail: GENERATED_ASSETS.dataAi,
    banner: GENERATED_ASSETS.dataAi,
    categoryId: 'cat_data_science',
    categoryName: 'Data Science',
    instructorId: 'inst_kavita',
    instructorName: 'Prof. Kavita Krishnan',
    price: 2999,
    discountedPrice: 1799,
    level: 'Beginner',
    duration: '22 Hours',
    language: 'English',
    featured: false,
    published: true,
    certificateEnabled: true,
    enrollmentCount: 0,
    rating: 4.7,
    reviewCount: 0,
    isDemo: true,
  },
  {
    courseId: 'course_digital_growth',
    title: 'Strategic Digital Marketing, SEO & Performance Analytics',
    slug: 'strategic-digital-marketing-seo-analytics',
    shortDescription: 'Full-funnel search optimization, paid acquisition ROI, content systems, and conversion measurement.',
    description: 'Practical marketing playbook for specialists and founders managing measurable customer acquisition.',
    thumbnail: GENERATED_ASSETS.hero,
    banner: GENERATED_ASSETS.hero,
    categoryId: 'cat_digital_mkt',
    categoryName: 'Digital Marketing',
    instructorId: 'inst_vikram',
    instructorName: 'Vikramaditya Sen',
    price: 3499,
    discountedPrice: 1999,
    level: 'All Levels',
    duration: '24 Hours',
    language: 'English',
    featured: false,
    published: true,
    certificateEnabled: true,
    enrollmentCount: 0,
    rating: 4.6,
    reviewCount: 0,
    isDemo: true,
  },
  {
    courseId: 'course_school_math',
    title: 'Senior Secondary Mathematics & Analytical Problem Solving',
    slug: 'senior-secondary-mathematics-problem-solving',
    shortDescription: 'Calculus, vectors, probability, and coordinate geometry taught visually for Class 11–12.',
    description: 'Concept clarity for board examinations and engineering entrance foundations with solved sample papers.',
    thumbnail: GENERATED_ASSETS.dataAi,
    banner: GENERATED_ASSETS.dataAi,
    categoryId: 'cat_school_ed',
    categoryName: 'School Education',
    instructorId: 'inst_arvind',
    instructorName: 'Dr. Arvind Raghavan',
    price: 2499,
    discountedPrice: 1499,
    level: 'Beginner',
    duration: '28 Hours',
    language: 'English',
    featured: false,
    published: true,
    certificateEnabled: true,
    enrollmentCount: 0,
    rating: 4.8,
    reviewCount: 0,
    isDemo: true,
  },
  {
    courseId: 'course_fin_modeling',
    title: 'Corporate Financial Modeling & Valuation Workshop',
    slug: 'corporate-financial-modeling-valuation',
    shortDescription: 'Three-statement modeling, DCF valuation, sensitivity tables, and credit risk analysis.',
    description: 'Built for finance graduates and analysts preparing for investment banking and corporate FP&A roles.',
    thumbnail: GENERATED_ASSETS.finance,
    banner: GENERATED_ASSETS.finance,
    categoryId: 'cat_banking_fin',
    categoryName: 'Banking and Finance',
    instructorId: 'inst_meera',
    instructorName: 'Meera Deshmukh',
    price: 4999,
    discountedPrice: 2999,
    level: 'Advanced',
    duration: '26 Hours',
    language: 'English',
    featured: false,
    published: true,
    certificateEnabled: true,
    enrollmentCount: 0,
    rating: 4.9,
    reviewCount: 0,
    isDemo: true,
  },
  {
    courseId: 'course_llm_engineering',
    title: 'Generative AI & Production LLM Engineering',
    slug: 'generative-ai-production-llm-engineering',
    shortDescription: 'Prompt architecture, retrieval-augmented generation, evaluation rubrics, and safe AI systems.',
    description: 'Practical engineering guide for building reliable AI-enabled software applications with structured evaluation.',
    thumbnail: GENERATED_ASSETS.dataAi,
    banner: GENERATED_ASSETS.dataAi,
    categoryId: 'cat_ai',
    categoryName: 'Artificial Intelligence',
    instructorId: 'inst_kavita',
    instructorName: 'Prof. Kavita Krishnan',
    price: 5499,
    discountedPrice: 3299,
    level: 'Advanced',
    duration: '25 Hours',
    language: 'English',
    featured: false,
    published: true,
    certificateEnabled: true,
    seoTitle: 'Generative AI & Production LLM Engineering',
    seoDescription: 'Master LLM orchestration, evaluation rubrics, and safe AI workflows.',
    isDemo: true,
  },
  {
    courseId: 'course_jee_mastery',
    title: 'JEE Main & Advanced Complete Physics, Chemistry & Math',
    slug: 'jee-main-advanced-complete-pcm',
    shortDescription: 'Concept-first problem solving, rank-booster DPPs, and full NTA mock test series for engineering aspirants.',
    description: 'Comprehensive 2-year aligned Physics, Chemistry, and Mathematics track featuring visual derivations, past 15 years PYQ discussions, and timed CBT practice.',
    thumbnail: GENERATED_ASSETS.hero,
    banner: GENERATED_ASSETS.hero,
    categoryId: 'cat_comp_exams',
    categoryName: 'Competitive Examinations',
    instructorId: 'inst_arvind',
    instructorName: 'Dr. Arvind Raghavan',
    price: 9999,
    discountedPrice: 5999,
    level: 'Advanced',
    duration: '120 Hours',
    language: 'English & Hindi',
    learningObjectives: [
      'Solve multi-concept JEE Advanced mechanics, electrodynamics, and calculus questions',
      'Master organic mechanisms and inorganic trends without rote memorization',
      'Benchmark speed across full 3-hour NTA mock papers',
    ],
    requirements: ['Class 10 Science & Mathematics completion'],
    featured: true,
    published: true,
    certificateEnabled: true,
    enrollmentCount: 0,
    rating: 4.9,
    reviewCount: 0,
    isDemo: true,
  },
  {
    courseId: 'course_neet_ug',
    title: 'NEET UG Biology, Physics & Chemistry Ranker Program',
    slug: 'neet-ug-biology-physics-chemistry',
    shortDescription: 'NCERT line-by-line mastery, high-yield numericals, and medical entrance mock drills.',
    description: 'Designed for medical aspirants targeting top government colleges. Covers Botany, Zoology, Organic/Inorganic Chemistry, and NEET-focused Physics problem patterns.',
    thumbnail: GENERATED_ASSETS.dataAi,
    banner: GENERATED_ASSETS.dataAi,
    categoryId: 'cat_comp_exams',
    categoryName: 'Competitive Examinations',
    instructorId: 'inst_kavita',
    instructorName: 'Prof. Kavita Krishnan',
    price: 8999,
    discountedPrice: 5499,
    level: 'All Levels',
    duration: '110 Hours',
    language: 'English & Hindi',
    learningObjectives: [
      'Master every diagram, assertion-reason, and NCERT statement for 340+ in Biology',
      'Improve Physics & Physical Chemistry calculation accuracy under 60 seconds',
    ],
    requirements: ['Class 11–12 Science track'],
    featured: false,
    published: true,
    certificateEnabled: true,
    enrollmentCount: 0,
    rating: 4.8,
    reviewCount: 0,
    isDemo: true,
  },
  {
    courseId: 'course_cat_gmat',
    title: 'CAT & GMAT Quantitative, DILR & Verbal Aptitude',
    slug: 'cat-gmat-aptitude-mastery',
    shortDescription: '99-percentile strategies for Data Interpretation, Logical Reasoning, Reading Comprehension, and Quant.',
    description: 'Intensive MBA entrance preparation featuring curated RC passages, DILR tournament sets, and adaptive time-budgeting simulations.',
    thumbnail: GENERATED_ASSETS.finance,
    banner: GENERATED_ASSETS.finance,
    categoryId: 'cat_comp_exams',
    categoryName: 'Competitive Examinations',
    instructorId: 'inst_vikram',
    instructorName: 'Vikramaditya Sen',
    price: 6999,
    discountedPrice: 3999,
    level: 'Intermediate',
    duration: '55 Hours',
    language: 'English',
    featured: false,
    published: true,
    certificateEnabled: true,
    enrollmentCount: 0,
    rating: 4.8,
    reviewCount: 0,
    isDemo: true,
  },
  {
    courseId: 'course_clat_law',
    title: 'CLAT Legal Reasoning, Logical & Current Affairs Foundation',
    slug: 'clat-legal-reasoning-foundation',
    shortDescription: 'Passage-based legal reasoning, constitutional frameworks, and critical analysis for NLU admissions.',
    description: 'Prepare systematically for CLAT and AILET with daily reading comprehensions, landmark judgments, and quantitative techniques.',
    thumbnail: GENERATED_ASSETS.hero,
    banner: GENERATED_ASSETS.hero,
    categoryId: 'cat_comp_exams',
    categoryName: 'Competitive Examinations',
    instructorId: 'inst_vikram',
    instructorName: 'Vikramaditya Sen',
    price: 5499,
    discountedPrice: 3199,
    level: 'Beginner',
    duration: '45 Hours',
    language: 'English',
    featured: false,
    published: true,
    certificateEnabled: true,
    enrollmentCount: 0,
    rating: 4.7,
    reviewCount: 0,
    isDemo: true,
  },
  {
    courseId: 'course_ca_tally',
    title: 'CA Foundation, GST Accounting & Tally Prime Practical',
    slug: 'ca-foundation-tally-prime-gst',
    shortDescription: 'Principles of accounting, business laws, economics, plus hands-on GST billing and Tally Prime.',
    description: 'Combines Chartered Accountancy foundation clarity with real-world bookkeeping, TDS, and GST return workflows used across Indian enterprises.',
    thumbnail: GENERATED_ASSETS.finance,
    banner: GENERATED_ASSETS.finance,
    categoryId: 'cat_banking_fin',
    categoryName: 'Banking and Finance',
    instructorId: 'inst_meera',
    instructorName: 'Meera Deshmukh',
    price: 4999,
    discountedPrice: 2799,
    level: 'Beginner',
    duration: '38 Hours',
    language: 'English & Hindi',
    featured: false,
    published: true,
    certificateEnabled: true,
    enrollmentCount: 0,
    rating: 4.8,
    reviewCount: 0,
    isDemo: true,
  },
  {
    courseId: 'course_aws_cloud',
    title: 'AWS Cloud Fundamentals & DevOps Deployment Lab',
    slug: 'aws-cloud-fundamentals-devops',
    shortDescription: 'EC2, S3, IAM security, serverless architectures, Docker containers, and CI/CD automation.',
    description: 'Hands-on cloud architecture track guiding developers through production AWS infrastructure, cost governance, and automated pipelines.',
    thumbnail: GENERATED_ASSETS.webEng,
    banner: GENERATED_ASSETS.webEng,
    categoryId: 'cat_cloud_devops',
    categoryName: 'Cloud & DevOps',
    instructorId: 'inst_siddharth',
    instructorName: 'Siddharth Nair',
    price: 5499,
    discountedPrice: 3299,
    level: 'Intermediate',
    duration: '32 Hours',
    language: 'English',
    featured: false,
    published: true,
    certificateEnabled: true,
    enrollmentCount: 0,
    rating: 4.9,
    reviewCount: 0,
    isDemo: true,
  },
  {
    courseId: 'course_school_foundation_8_10',
    title: 'Class 8–10 School Board & Olympiad Excellence Batch',
    slug: 'class-8-10-board-olympiad-batch',
    shortDescription: 'Strong foundation in Mathematics, Science, English, and Olympiad reasoning for CBSE & ICSE students.',
    description: 'Helps high-school students master fundamentals early with visual experiments, chapter worksheets, and board paper writing strategies.',
    thumbnail: GENERATED_ASSETS.hero,
    banner: GENERATED_ASSETS.hero,
    categoryId: 'cat_school_ed',
    categoryName: 'School Education',
    instructorId: 'inst_arvind',
    instructorName: 'Dr. Arvind Raghavan',
    price: 2999,
    discountedPrice: 1799,
    level: 'Beginner',
    duration: '40 Hours',
    language: 'English & Hindi',
    featured: false,
    published: true,
    certificateEnabled: true,
    enrollmentCount: 0,
    rating: 4.8,
    reviewCount: 0,
    isDemo: true,
  },
  {
    courseId: 'course_stock_market',
    title: 'Stock Market Fundamentals & Portfolio Risk Management',
    slug: 'stock-market-fundamentals-risk',
    shortDescription: 'Equity research, balance-sheet screening, index investing, and disciplined risk frameworks.',
    description: 'Teaches individual investors and finance students how capital markets price businesses, analyze financial health, and diversify across asset classes.',
    thumbnail: GENERATED_ASSETS.finance,
    banner: GENERATED_ASSETS.finance,
    categoryId: 'cat_banking_fin',
    categoryName: 'Banking and Finance',
    instructorId: 'inst_meera',
    instructorName: 'Meera Deshmukh',
    price: 3499,
    discountedPrice: 1899,
    level: 'Beginner',
    duration: '18 Hours',
    language: 'English',
    featured: false,
    published: true,
    certificateEnabled: true,
    enrollmentCount: 0,
    rating: 4.7,
    reviewCount: 0,
    isDemo: true,
  },
];

export const DEMO_STUDY_MATERIALS: Array<Omit<StudyMaterial, 'createdAt' | 'updatedAt'>> = [
  {
    materialId: 'mat_quant_handbook',
    title: 'Quantitative Aptitude Formula Compendium (Demo)',
    description: 'Concise reference sheet covering percentages, ratios, permutations, probability, and speed-distance equations.',
    categoryId: 'cat_banking_fin',
    courseId: 'course_banking_quant',
    materialType: 'Study Notes',
    fileURL: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    fileType: 'PDF',
    accessType: 'free',
    downloadable: true,
    published: true,
    isDemo: true,
  },
  {
    materialId: 'mat_ts_architecture',
    title: 'TypeScript & Firestore Security Rules Reference Guide (Demo)',
    description: 'Architectural checklist for modeling collections, composite keys, and RBAC validation rules.',
    categoryId: 'cat_web_dev',
    courseId: 'course_fullstack_ts',
    materialType: 'PDF Document',
    fileURL: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    fileType: 'PDF',
    accessType: 'free',
    downloadable: true,
    published: true,
    isDemo: true,
  },
  {
    materialId: 'mat_career_worksheet',
    title: 'Structured Resume & Behavioral Interview Worksheet (Demo)',
    description: 'Step-by-step impact bullet template and STAR interview preparation sheet.',
    categoryId: 'cat_prof_skills',
    courseId: 'course_career_free',
    materialType: 'Worksheet',
    fileURL: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    fileType: 'PDF',
    accessType: 'free',
    downloadable: true,
    published: true,
    isDemo: true,
  },
  {
    materialId: 'mat_ml_sample_paper',
    title: 'Applied ML Practice Problem Set & Evaluation Rubric (Demo)',
    description: 'Sample diagnostic exercises covering bias-variance trade-off, cross-validation, and feature scaling.',
    categoryId: 'cat_ai',
    courseId: 'course_applied_ai',
    materialType: 'Sample Paper',
    fileURL: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    fileType: 'PDF',
    accessType: 'enrolled',
    downloadable: true,
    published: true,
    isDemo: true,
  },
];

export const DEMO_TUTORIALS: Array<Omit<TutorialItem, 'createdAt' | 'updatedAt'>> = [
  {
    tutorialId: 'tut_angular_react_arch',
    title: 'Modern Frontend Architecture: Component State & Routing',
    slug: 'modern-frontend-architecture-state-routing',
    description:
      'Step-by-step walkthrough building fast, accessible SPA interfaces with typed state stores, route guards, and responsive design tokens.',
    thumbnailUrl: GENERATED_ASSETS.webEng,
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    price: 499,
    mentorName: 'Siddharth Nair',
    mentorAvatarUrl: GENERATED_ASSETS.instructor,
    mentorRole: 'Principal Systems Instructor',
    mentorBio: 'Full-stack TypeScript and distributed cloud architect with 12+ years mentoring product engineers.',
    duration: '48 min',
    views: 3420,
    likes: 284,
    tags: ['TypeScript', 'React', 'Architecture', 'Routing'],
    category: 'Web Dev',
    publishedDate: '2026-11-15',
    keyPoints: [
      'Structure clean feature folders and typed context providers',
      'Implement optimistic state updates and role-protected route wrappers',
      'Avoid prop-drilling and unnecessary re-renders in complex dashboards',
    ],
    prerequisites: ['Basic JavaScript ES6+ and HTML/CSS familiarity'],
    resources: [
      { title: 'Frontend Architecture Reference Guide (PDF)', type: 'pdf', url: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf' },
      { title: 'Starter Workspace Patterns', type: 'github', url: 'https://github.com' },
    ],
    published: true,
    featured: true,
    isDemo: true,
  },
  {
    tutorialId: 'tut_jee_calculus_marathon',
    title: 'JEE Calculus Problem-Solving Sprint: Definite Integrals & Limits',
    slug: 'jee-calculus-problem-solving-sprint',
    description:
      'High-yield derivation techniques, King Property shortcuts, and graphical analysis for solving multi-concept JEE integrals under 90 seconds.',
    thumbnailUrl: GENERATED_ASSETS.hero,
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    price: 399,
    mentorName: 'Dr. Arvind Raghavan',
    mentorAvatarUrl: GENERATED_ASSETS.instructor,
    mentorRole: 'Academic Director',
    mentorBio: 'Ph.D. Applied Mathematics, IIT Madras. Mentored thousands of top rankers in national engineering exams.',
    duration: '62 min',
    views: 5180,
    likes: 492,
    tags: ['JEE Advanced', 'Calculus', 'Shortcuts', 'PYQ'],
    category: 'Competitive Exams',
    publishedDate: '2026-11-12',
    keyPoints: [
      'Identify symmetry and periodic reductions immediately in integrals',
      'Solve Leibnitz rule differentiation problems without algebraic clutter',
      'Verify boundary conditions to avoid subtle negative-marking traps',
    ],
    prerequisites: ['Differentiation & Indefinite Integration basics'],
    resources: [
      { title: 'Calculus Formula & Identity Sheet', type: 'pdf', url: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf' },
      { title: 'Practice Problem Workbook', type: 'documentation', url: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf' },
    ],
    published: true,
    featured: true,
    isDemo: true,
  },
  {
    tutorialId: 'tut_rag_llm_agents',
    title: 'Applied AI: Building Grounded Retrieval Pipelines & Evaluators',
    slug: 'applied-ai-grounded-retrieval-pipelines',
    description:
      'Learn chunking heuristics, semantic ranking, structured JSON outputs, and automated evaluation rubrics for reliable AI systems.',
    thumbnailUrl: GENERATED_ASSETS.dataAi,
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    price: 599,
    mentorName: 'Prof. Kavita Krishnan',
    mentorAvatarUrl: GENERATED_ASSETS.instructor,
    mentorRole: 'AI & Data Science Lead',
    mentorBio: 'Machine learning researcher helping software engineers deploy measurable, grounded AI workflows.',
    duration: '54 min',
    views: 4190,
    likes: 375,
    tags: ['AI & ML', 'Python', 'RAG', 'Evaluation'],
    category: 'AI & ML',
    publishedDate: '2026-11-10',
    keyPoints: [
      'Chunk technical documents cleanly without breaking semantic context',
      'Combine keyword and vector scoring for high-precision retrieval',
      'Measure hallucination rate using reproducible rubric benchmarks',
    ],
    prerequisites: ['Python scripting familiarity'],
    resources: [
      { title: 'RAG Architecture Checklist', type: 'article', url: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf' },
    ],
    published: true,
    featured: true,
    isDemo: true,
  },
  {
    tutorialId: 'tut_banking_di_masterclass',
    title: 'Banking & SSC Data Interpretation: Ratio & Approximation Drills',
    slug: 'banking-ssc-data-interpretation-drills',
    description:
      'Master stacked bar charts, missing-value tables, and percentage change approximations to maximize Banking & SSC prelims speed.',
    thumbnailUrl: GENERATED_ASSETS.finance,
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    price: 299,
    mentorName: 'Meera Deshmukh',
    mentorAvatarUrl: GENERATED_ASSETS.instructor,
    mentorRole: 'Head of Banking & Finance',
    mentorBio: 'CFA Charterholder & former institutional treasury analyst coaching PO and regulatory aspirants.',
    duration: '44 min',
    views: 2980,
    likes: 245,
    tags: ['IBPS PO', 'SSC CGL', 'Data Interpretation', 'Quant'],
    category: 'Competitive Exams',
    publishedDate: '2026-11-08',
    keyPoints: [
      'Convert awkward fractions directly to mental percentages in under 3 seconds',
      'Spot elimination options before multiplying large multi-digit tables',
    ],
    prerequisites: ['Basic percentage and ratio concepts'],
    resources: [
      { title: 'Mental Arithmetic & Fraction Table PDF', type: 'pdf', url: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf' },
    ],
    published: true,
    featured: true,
    isDemo: true,
  },
  {
    tutorialId: 'tut_aws_serverless_deploy',
    title: 'Cloud & DevOps: Zero-Downtime Container & Cloud Deployments',
    slug: 'cloud-devops-zero-downtime-deployments',
    description:
      'Practical guide to Docker multi-stage builds, IAM least-privilege roles, environment secrets, and automated health checks.',
    thumbnailUrl: GENERATED_ASSETS.webEng,
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    price: 499,
    mentorName: 'Siddharth Nair',
    mentorAvatarUrl: GENERATED_ASSETS.instructor,
    mentorRole: 'Principal Systems Instructor',
    mentorBio: 'Cloud architect teaching infrastructure reliability, security boundaries, and CI/CD automation.',
    duration: '51 min',
    views: 2150,
    likes: 189,
    tags: ['AWS', 'Docker', 'DevOps', 'CI/CD'],
    category: 'Cloud',
    publishedDate: '2026-11-05',
    keyPoints: [
      'Shrink production Docker images cleanly using multi-stage builds',
      'Enforce secret separation and IAM least-privilege policies',
    ],
    prerequisites: ['Command-line Linux basics'],
    resources: [
      { title: 'Deployment Security Checklist', type: 'documentation', url: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf' },
    ],
    published: true,
    featured: true,
    isDemo: true,
  },
  {
    tutorialId: 'tut_school_physics_optics',
    title: 'Class 10–12 Physics: Ray Optics & Lens Formula Mastery',
    slug: 'class-10-12-physics-ray-optics',
    description:
      'Crystal-clear sign conventions, mirror/lens combinations, and board-exam ray diagrams explained visually step by step.',
    thumbnailUrl: GENERATED_ASSETS.hero,
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    price: 249,
    mentorName: 'Dr. Arvind Raghavan',
    mentorAvatarUrl: GENERATED_ASSETS.instructor,
    mentorRole: 'Academic Director',
    mentorBio: 'Passionate educator helping school board students visualize Physics & Mathematics effortlessly.',
    duration: '39 min',
    views: 3640,
    likes: 318,
    tags: ['CBSE Class 12', 'ICSE', 'Ray Optics', 'Boards'],
    category: 'School',
    publishedDate: '2026-11-02',
    keyPoints: [
      'Apply Cartesian sign convention reliably without sign-flip mistakes',
      'Draw full-mark board examination ray diagrams quickly',
    ],
    prerequisites: ['Class 9 Light chapter fundamentals'],
    resources: [
      { title: 'Ray Diagrams Practice Sheet', type: 'pdf', url: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf' },
    ],
    published: true,
    featured: true,
    isDemo: true,
  },
  {
    tutorialId: 'tut_career_interview_prep',
    title: 'Career Guidance: Technical Resume Architecture & HR Interviews',
    slug: 'career-guidance-resume-hr-interviews',
    description:
      'Transform generic resume bullets into measurable impact statements and master structured STAR interview storytelling.',
    thumbnailUrl: GENERATED_ASSETS.hero,
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    price: 499,
    mentorName: 'Vikramaditya Sen',
    mentorAvatarUrl: GENERATED_ASSETS.instructor,
    mentorRole: 'Career & Leadership Mentor',
    mentorBio: 'PGDM IIM Kozhikode. Coached 4,000+ graduates and working professionals into tier-1 companies.',
    duration: '35 min',
    views: 6890,
    likes: 612,
    tags: ['Resume', 'Interviews', 'Spoken English', 'Placements'],
    category: 'Career Guidance',
    publishedDate: '2026-10-28',
    keyPoints: [
      'Pass ATS screening without keyword stuffing',
      'Answer salary, conflict, and leadership questions with confidence',
    ],
    prerequisites: ['Open to all students and professionals'],
    resources: [
      { title: 'STAR Story Template & Resume Checklist', type: 'pdf', url: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf' },
    ],
    published: true,
    featured: true,
    isDemo: true,
  },
  {
    tutorialId: 'tut_sql_window_functions',
    title: 'Data Science: SQL Window Functions & Cohort Retention Analytics',
    slug: 'sql-window-functions-cohort-analytics',
    description:
      'Use RANK, DENSE_RANK, LAG, LEAD, and rolling averages to compute real product retention and revenue cohorts.',
    thumbnailUrl: GENERATED_ASSETS.dataAi,
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    price: 349,
    mentorName: 'Prof. Kavita Krishnan',
    mentorAvatarUrl: GENERATED_ASSETS.instructor,
    mentorRole: 'AI & Data Science Lead',
    mentorBio: 'Teaches practical SQL analytics, statistical evaluation, and business intelligence.',
    duration: '46 min',
    views: 2740,
    likes: 230,
    tags: ['SQL', 'Data Science', 'Cohorts', 'Analytics'],
    category: 'Data Science',
    publishedDate: '2026-10-25',
    keyPoints: [
      'Partition and frame analytical windows without slow self-joins',
      'Calculate month-over-month churn and LTV in clean SQL CTEs',
    ],
    prerequisites: ['Basic SELECT, JOIN, and GROUP BY syntax'],
    resources: [
      { title: 'SQL Window Queries Cheat Sheet', type: 'pdf', url: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf' },
    ],
    published: true,
    featured: true,
    isDemo: true,
  },
];

export const DEMO_BUNDLES: Array<Omit<CourseBundle, 'createdAt' | 'updatedAt'>> = [
  {
    bundleId: 'bundle_tech_ai_pro',
    title: 'Full-Stack Web Engineering & Applied AI Track',
    slug: 'full-stack-web-applied-ai-bundle',
    shortDescription:
      'Combine Full-Stack TypeScript Engineering and Applied Machine Learning in a single discounted career track.',
    description:
      'Built for aspiring software and AI engineers who want end-to-end product engineering plus practical data modeling skills with verified certification.',
    thumbnail: GENERATED_ASSETS.webEng,
    courseIds: ['course_fullstack_ts', 'course_applied_ai'],
    courseTitles: [
      'Full-Stack Web Engineering with TypeScript & Cloud',
      'Applied Data Science & Machine Learning Foundations',
    ],
    originalPrice: 7498,
    bundlePrice: 5499,
    featured: true,
    published: true,
    enrollmentCount: 0,
    isDemo: true,
  },
  {
    bundleId: 'bundle_banking_govt_combo',
    title: 'Complete Banking, SSC & Quantitative Aptitude Combo',
    slug: 'banking-ssc-quantitative-combo-bundle',
    shortDescription:
      'Integrated IBPS, SBI PO, SSC CGL, and Railway preparation with timed speed drills and formula compendiums.',
    description:
      'Covers every quantitative, reasoning, banking awareness, and English comprehension topic required across major national public-sector examinations.',
    thumbnail: GENERATED_ASSETS.finance,
    courseIds: ['course_banking_quant', 'course_govt_ssc'],
    courseTitles: [
      'Banking, Finance & Quantitative Mastery (IBPS / SBI / RBI)',
      'Government Job Mastery: SSC CGL, Railways & State Exams',
    ],
    originalPrice: 4498,
    bundlePrice: 3199,
    featured: true,
    published: true,
    enrollmentCount: 0,
    isDemo: true,
  },
];

async function loadExistingCreatedAtMap(collectionName: string): Promise<Map<string, any>> {
  const map = new Map<string, any>();
  try {
    const snap = await getDocs(collection(db, collectionName));
    snap.forEach((d) => {
      const data = d.data();
      if (data && data.createdAt) {
        map.set(d.id, data.createdAt);
      }
    });
  } catch {
    // Proceed cleanly if collection is empty or unreadable prior to seeding
  }
  return map;
}

async function commitCollectionSeed(
  collectionName: string,
  entries: Array<{ id: string; data: Record<string, any> }>
): Promise<void> {
  if (entries.length === 0) return;
  try {
    const batch = writeBatch(db);
    for (const entry of entries) {
      batch.set(doc(db, collectionName, entry.id), entry.data);
    }
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, collectionName);
  }
}

export interface SeedDatabaseReport {
  collectionsSeeded: string[];
  collectionsPreserved: string[];
  totalDocsWritten: number;
  superAdminInitialized: boolean;
  userProfileInitialized: boolean;
}

export async function verifyDatabaseCollections(): Promise<Record<string, number>> {
  const names = [
    'categories',
    'instructors',
    'courses',
    'courseBundles',
    'chapters',
    'lessons',
    'lessonContent',
    'assignments',
    'studyMaterials',
    'tutorials',
    'coupons',
    'admins',
    'users',
  ];
  const counts: Record<string, number> = {};
  await Promise.all(
    names.map(async (name) => {
      try {
        const snap = await getCountFromServer(collection(db, name));
        counts[name] = snap.data().count;
      } catch {
        counts[name] = -1;
      }
    })
  );
  const [settingsSnap, statsSnap] = await Promise.all([
    getDoc(doc(db, 'websiteSettings', 'main')).catch(() => null),
    getDoc(doc(db, 'publicStats', 'main')).catch(() => null),
  ]);
  counts.websiteSettings = settingsSnap?.exists() ? 1 : 0;
  counts.publicStats = statsSnap?.exists() ? 1 : 0;
  return counts;
}

export async function seedDemoDataToFirestore(): Promise<SeedDatabaseReport> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Please sign in as an authorized administrator before initializing Firestore data.');
  }
  try {
    await currentUser.getIdToken(true);
  } catch {
    // Proceed cleanly even if offline token cache is already valid
  }

  const now = serverTimestamp();
  const report: SeedDatabaseReport = {
    collectionsSeeded: [],
    collectionsPreserved: [],
    totalDocsWritten: 0,
    superAdminInitialized: false,
    userProfileInitialized: false,
  };

  const trackWrite = (collectionName: string, count: number) => {
    if (count > 0) {
      report.collectionsSeeded.push(collectionName);
      report.totalDocsWritten += count;
    }
  };

  const [
    existingCats,
    existingInsts,
    existingCourses,
    existingBundles,
    existingMats,
    existingTuts,
    existingChapters,
    existingLessons,
    existingAssignments,
    existingCoupons,
    settingsSnap,
    statsSnap,
    adminSnap,
    userSnap,
  ] = await Promise.all([
    loadExistingCreatedAtMap('categories'),
    loadExistingCreatedAtMap('instructors'),
    loadExistingCreatedAtMap('courses'),
    loadExistingCreatedAtMap('courseBundles'),
    loadExistingCreatedAtMap('studyMaterials'),
    loadExistingCreatedAtMap('tutorials'),
    loadExistingCreatedAtMap('chapters'),
    loadExistingCreatedAtMap('lessons'),
    loadExistingCreatedAtMap('assignments'),
    loadExistingCreatedAtMap('coupons'),
    getDoc(doc(db, 'websiteSettings', 'main')).catch(() => null),
    getDoc(doc(db, 'publicStats', 'main')).catch(() => null),
    getDoc(doc(db, 'admins', currentUser.uid)).catch(() => null),
    getDoc(doc(db, 'users', currentUser.uid)).catch(() => null),
  ]);

  // 0. Ensure bootstrapped Super Admin & user profile records exist cleanly
  const normalizedEmail = (currentUser.email || '').trim().toLowerCase();
  const isBootstrappedEmail =
    normalizedEmail === 'mapeduseva@gmail.com' && currentUser.emailVerified === true;
  const fallbackName = (currentUser.displayName || "Professional's Academy Admin")
    .trim()
    .slice(0, 120);

  if (isBootstrappedEmail && (!adminSnap || !adminSnap.exists())) {
    await commitCollectionSeed('admins', [
      {
        id: currentUser.uid,
        data: {
          uid: currentUser.uid,
          email: normalizedEmail,
          fullName: fallbackName.length >= 2 ? fallbackName : 'Super Admin',
          role: 'super_admin',
          status: 'active',
          createdAt: now,
          updatedAt: now,
        },
      },
    ]);
    report.superAdminInitialized = true;
    trackWrite('admins', 1);
  } else if (adminSnap?.exists()) {
    report.collectionsPreserved.push('admins');
  }

  if (normalizedEmail && (!userSnap || !userSnap.exists())) {
    await commitCollectionSeed('users', [
      {
        id: currentUser.uid,
        data: {
          uid: currentUser.uid,
          fullName: fallbackName.length >= 2 ? fallbackName : 'Academy User',
          email: normalizedEmail,
          role: isBootstrappedEmail ? 'super_admin' : 'student',
          status: 'active',
          emailVerified: Boolean(currentUser.emailVerified),
          createdAt: now,
          updatedAt: now,
        },
      },
    ]);
    report.userProfileInitialized = true;
    trackWrite('users', 1);
  } else if (userSnap?.exists()) {
    report.collectionsPreserved.push('users');
  }

  // 1. Seed core catalog & reference collections per collection for exact error boundaries
  await commitCollectionSeed(
    'categories',
    DEMO_CATEGORIES.map((cat) => ({
      id: cat.categoryId,
      data: {
        ...cat,
        createdAt: existingCats.get(cat.categoryId) || now,
        updatedAt: now,
      },
    }))
  );
  trackWrite('categories', DEMO_CATEGORIES.length);

  await commitCollectionSeed(
    'instructors',
    DEMO_INSTRUCTORS.map((inst) => ({
      id: inst.instructorId,
      data: {
        ...inst,
        createdAt: existingInsts.get(inst.instructorId) || now,
        updatedAt: now,
      },
    }))
  );
  trackWrite('instructors', DEMO_INSTRUCTORS.length);

  await commitCollectionSeed(
    'courses',
    DEMO_COURSES.map((course) => ({
      id: course.courseId,
      data: {
        ...course,
        createdAt: existingCourses.get(course.courseId) || now,
        updatedAt: now,
      },
    }))
  );
  trackWrite('courses', DEMO_COURSES.length);

  await commitCollectionSeed(
    'courseBundles',
    DEMO_BUNDLES.map((bundle) => ({
      id: bundle.bundleId,
      data: {
        ...bundle,
        createdAt: existingBundles.get(bundle.bundleId) || now,
        updatedAt: now,
      },
    }))
  );
  trackWrite('courseBundles', DEMO_BUNDLES.length);

  await commitCollectionSeed(
    'studyMaterials',
    DEMO_STUDY_MATERIALS.map((mat) => ({
      id: mat.materialId,
      data: {
        ...mat,
        createdAt: existingMats.get(mat.materialId) || now,
        updatedAt: now,
      },
    }))
  );
  trackWrite('studyMaterials', DEMO_STUDY_MATERIALS.length);

  await commitCollectionSeed(
    'tutorials',
    DEMO_TUTORIALS.map((tut) => ({
      id: tut.tutorialId,
      data: {
        ...tut,
        createdAt: existingTuts.get(tut.tutorialId) || now,
        updatedAt: now,
      },
    }))
  );
  trackWrite('tutorials', DEMO_TUTORIALS.length);

  await commitCollectionSeed('coupons', [
    {
      id: 'coupon_welcome10',
      data: {
        couponId: 'coupon_welcome10',
        code: 'WELCOME10',
        discountType: 'percentage',
        discountValue: 10,
        minPurchaseAmount: 500,
        usageLimit: 500,
        usedCount: 0,
        expiryDate: '2027-12-31',
        status: 'active',
        createdAt: existingCoupons.get('coupon_welcome10') || now,
        updatedAt: now,
      },
    },
  ]);
  trackWrite('coupons', 1);

  // Only initialize websiteSettings/main if it does not already exist so Admin customizations stay intact
  if (!settingsSnap || !settingsSnap.exists()) {
    await commitCollectionSeed('websiteSettings', [
      {
        id: 'main',
        data: {
          ...DEFAULT_WEBSITE_SETTINGS,
          settingsId: 'main',
          updatedAt: now,
        },
      },
    ]);
    trackWrite('websiteSettings', 1);
  } else {
    report.collectionsPreserved.push('websiteSettings');
  }

  // Only initialize publicStats/main if missing so Admin dashboard counter edits stay intact
  if (!statsSnap || !statsSnap.exists()) {
    await commitCollectionSeed('publicStats', [
      {
        id: 'main',
        data: {
          statsId: 'main',
          items: [
            {
              id: 'stat_total_courses',
              label: 'Professional Courses',
              value: '15+',
              order: 0,
              sourceKey: 'totalCourses',
            },
            {
              id: 'stat_expert_instructors',
              label: 'Expert Instructors',
              value: '50+',
              order: 1,
              sourceKey: 'expertInstructors',
            },
            {
              id: 'stat_registered_students',
              label: 'Happy Students',
              value: '10000+',
              order: 2,
              sourceKey: 'registeredStudents',
            },
            {
              id: 'stat_successful_enrollments',
              label: 'Success Rate',
              value: '95%',
              order: 3,
              sourceKey: 'successfulEnrollments',
            },
          ],
          totalCourses: 15,
          registeredStudents: 10000,
          expertInstructors: 50,
          successfulEnrollments: 95,
          updatedAt: now,
        },
      },
    ]);
    trackWrite('publicStats', 1);
  } else {
    report.collectionsPreserved.push('publicStats');
  }

  // 2. Child curriculum docs (chapters, lessons, lessonContent, assignments)
  const sampleCourseIds = [
    'course_fullstack_ts',
    'course_banking_quant',
    'course_applied_ai',
    'course_career_free',
  ];

  const chapterEntries: Array<{ id: string; data: Record<string, any> }> = [];
  const lessonEntries: Array<{ id: string; data: Record<string, any> }> = [];
  const lessonContentEntries: Array<{ id: string; data: Record<string, any> }> = [];
  const assignmentEntries: Array<{ id: string; data: Record<string, any> }> = [];

  for (const cId of sampleCourseIds) {
    const ch1 = `${cId}_ch1`;
    const ch2 = `${cId}_ch2`;
    chapterEntries.push(
      {
        id: ch1,
        data: {
          chapterId: ch1,
          courseId: cId,
          title: 'Module 01: Core Foundations & Mental Models',
          description: 'Establish the foundational principles, terminology, and study roadmap.',
          sortOrder: 1,
          createdAt: existingChapters.get(ch1) || now,
          updatedAt: now,
        },
      },
      {
        id: ch2,
        data: {
          chapterId: ch2,
          courseId: cId,
          title: 'Module 02: Applied Workflows & Exam Mastery',
          description: 'Apply concepts to real-world case problems and timed assessments.',
          sortOrder: 2,
          createdAt: existingChapters.get(ch2) || now,
          updatedAt: now,
        },
      }
    );

    const lessons = [
      { id: `${cId}_l1`, ch: ch1, title: '1.1 Program Orientation & Study Architecture', dur: '14:20', order: 1 },
      { id: `${cId}_l2`, ch: ch1, title: '1.2 Core Frameworks & Problem Decomposition', dur: '22:45', order: 2 },
      { id: `${cId}_l3`, ch: ch2, title: '2.1 Guided Walkthrough & Practice Case', dur: '28:10', order: 3 },
      { id: `${cId}_l4`, ch: ch2, title: '2.2 Review Checklist & Assessment Preparation', dur: '18:00', order: 4 },
    ];

    for (const l of lessons) {
      lessonEntries.push({
        id: l.id,
        data: {
          lessonId: l.id,
          courseId: cId,
          chapterId: l.ch,
          title: l.title,
          duration: l.dur,
          isFreePreview: false,
          published: true,
          sortOrder: l.order,
          createdAt: existingLessons.get(l.id) || now,
          updatedAt: now,
        },
      });
      lessonContentEntries.push({
        id: l.id,
        data: {
          lessonId: l.id,
          courseId: cId,
          isFreePreview: false,
          description: `Structured lesson notes for "${l.title}". Review key takeaways, work through the companion examples, and mark this lesson complete to advance your progress.`,
          videoURL: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
          notesURL: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
          updatedAt: now,
        },
      });
    }

    const assignId = `mock_${cId}`;
    assignmentEntries.push({
      id: assignId,
      data: {
        assignmentId: assignId,
        courseId: cId,
        title: 'Module Diagnostic Mock Test (Demo)',
        description: 'Timed 10-minute checkpoint assessment covering foundational concepts.',
        type: 'mock_test',
        durationMinutes: 10,
        totalMarks: 20,
        passingMarks: 12,
        questions: [
          {
            id: 'q1',
            question: 'Which habit most reliably improves long-term concept retention?',
            options: [
              'Passive re-reading without practice',
              'Active recall paired with timed problem sets',
              'Skipping foundational modules',
              'Memorizing answers without derivations',
            ],
            correctIndex: 1,
            marks: 10,
          },
          {
            id: 'q2',
            question: 'When verifying accuracy under time constraints, what is the recommended first step?',
            options: [
              'Guess immediately on hard items',
              'Identify known constraints and eliminate impossible choices',
              'Spend half the test on question 1',
              'Ignore unit conversions',
            ],
            correctIndex: 1,
            marks: 10,
          },
        ],
        published: true,
        createdAt: existingAssignments.get(assignId) || now,
        updatedAt: now,
      },
    });
  }

  await commitCollectionSeed('chapters', chapterEntries);
  trackWrite('chapters', chapterEntries.length);
  await commitCollectionSeed('lessons', lessonEntries);
  trackWrite('lessons', lessonEntries.length);
  await commitCollectionSeed('lessonContent', lessonContentEntries);
  trackWrite('lessonContent', lessonContentEntries.length);
  await commitCollectionSeed('assignments', assignmentEntries);
  trackWrite('assignments', assignmentEntries.length);

  return report;
}

export async function removeDemoDataFromFirestore(): Promise<number> {
  const collectionsToClean = [
    'courses',
    'courseBundles',
    'categories',
    'instructors',
    'studyMaterials',
    'tutorials',
  ] as const;
  let removed = 0;

  for (const colName of collectionsToClean) {
    try {
      const snap = await getDocs(query(collection(db, colName), where('isDemo', '==', true)));
      if (!snap.empty) {
        const batch = writeBatch(db);
        snap.docs.forEach((d) => {
          batch.delete(d.ref);
          removed++;
        });
        await batch.commit();
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, colName);
    }
  }
  return removed;
}
