export type UserRole =
  | 'student'
  | 'instructor'
  | 'course_manager'
  | 'support_staff'
  | 'admin'
  | 'super_admin';

export type AccountStatus = 'active' | 'inactive';

export interface AdminUser {
  uid: string;
  email: string;
  fullName: string;
  role: Exclude<UserRole, 'student'>;
  status: AccountStatus;
  createdAt: any;
  updatedAt: any;
}

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  mobile?: string;
  photoURL?: string;
  role: UserRole;
  status: AccountStatus;
  emailVerified: boolean;
  adminNotes?: string;
  createdAt: any;
  updatedAt: any;
}

export interface Category {
  categoryId: string;
  name: string;
  slug: string;
  description?: string;
  image?: string;
  status: AccountStatus;
  sortOrder: number;
  isDemo?: boolean;
  createdAt: any;
  updatedAt: any;
}

export interface Instructor {
  instructorId: string;
  uid?: string;
  name: string;
  photo?: string;
  qualification: string;
  specialization?: string;
  biography: string;
  commissionRate?: number;
  payoutAccountName?: string;
  payoutUpiId?: string;
  payoutBankDetails?: string;
  status: AccountStatus;
  isDemo?: boolean;
  createdAt: any;
  updatedAt: any;
}

export type PayoutStatus = 'requested' | 'approved' | 'paid' | 'rejected';

export interface InstructorPayout {
  payoutId: string;
  instructorId: string;
  instructorUid?: string;
  instructorName: string;
  requestedByUid: string;
  requestedByRole: 'admin' | 'instructor';
  amount: number;
  grossRevenueSnapshot: number;
  commissionRateSnapshot: number;
  paymentMethod: 'upi' | 'bank_transfer' | 'neft_imps' | 'cheque';
  accountDetails: string;
  notes?: string;
  status: PayoutStatus;
  transactionRef?: string;
  adminRemarks?: string;
  paidAt?: any;
  createdAt: any;
  updatedAt: any;
}

export interface CourseFaq {
  question: string;
  answer: string;
}

export interface Course {
  courseId: string;
  title: string;
  subtitle?: string;
  slug: string;
  shortDescription: string;
  description: string;
  thumbnail?: string;
  banner?: string;
  promoVideoUrl?: string;
  brochureUrl?: string;
  agreementTitle?: string;
  agreementUrl?: string;
  categoryId: string;
  categoryName?: string;
  instructorId: string;
  instructorUid?: string;
  instructorName?: string;
  price: number;
  discountedPrice: number;
  level: 'Beginner' | 'Intermediate' | 'Advanced' | 'All Levels';
  deliveryMode?: 'Recorded' | 'Live Cohort' | 'Hybrid' | 'Workshop';
  batchSchedule?: string;
  accessValidity?: string;
  maxSeats?: number;
  enrollmentDeadline?: string;
  startDate?: string;
  endDate?: string;
  enrollmentOpenDate?: string;
  enrollmentCloseDate?: string;
  rescheduleNote?: string;
  isRescheduled?: boolean;
  duration: string;
  language: string;
  learningObjectives?: string[];
  requirements?: string[];
  targetAudience?: string[];
  whatsIncluded?: string[];
  topicsCovered?: string[];
  popupSections?: CoursePopupSection[];
  courseStyle?: CourseStyleConfig;
  tags?: string[];
  faqs?: CourseFaq[];
  featured: boolean;
  published: boolean;
  certificateEnabled: boolean;
  enrollmentCount?: number;
  rating?: number | null;
  ratingEnabled?: boolean;
  reviewCount?: number;
  seoTitle?: string;
  seoDescription?: string;
  isDemo?: boolean;
  createdAt: any;
  updatedAt: any;
}

export interface CourseBundle {
  bundleId: string;
  title: string;
  slug: string;
  shortDescription: string;
  description: string;
  thumbnail?: string;
  courseIds: string[];
  courseTitles?: string[];
  originalPrice: number;
  bundlePrice: number;
  featured: boolean;
  published: boolean;
  enrollmentCount?: number;
  isDemo?: boolean;
  createdAt: any;
  updatedAt: any;
}

export interface Chapter {
  chapterId: string;
  courseId: string;
  title: string;
  description?: string;
  sortOrder: number;
  createdAt: any;
  updatedAt: any;
}

export interface Lesson {
  lessonId: string;
  courseId: string;
  chapterId: string;
  title: string;
  duration: string;
  isFreePreview: boolean;
  published: boolean;
  sortOrder: number;
  createdAt: any;
  updatedAt: any;
}

export interface LessonContent {
  lessonId: string;
  courseId: string;
  isFreePreview: boolean;
  description: string;
  videoURL?: string;
  notesURL?: string;
  updatedAt: any;
}

export interface Enrollment {
  enrollmentId: string;
  studentId: string;
  studentName?: string;
  courseId: string;
  courseTitle?: string;
  orderId: string;
  paymentStatus: 'free' | 'paid' | 'pending' | 'refunded';
  enrollmentStatus: 'active' | 'suspended' | 'completed';
  progress: number;
  lastLessonId?: string;
  bundleId?: string;
  enrolledAt: any;
  updatedAt: any;
}

export interface LessonProgress {
  progressId: string;
  studentId: string;
  courseId: string;
  lessonId: string;
  completed: boolean;
  completedAt: any;
}

export interface TutorialResource {
  title: string;
  type: 'documentation' | 'tool' | 'article' | 'github' | 'pdf' | 'link' | 'template' | 'video';
  subtitle?: string;
  url?: string;
}

export interface TutorialHeroConfig {
  backgroundImageUrl?: string;
  backgroundColor?: string;
  overlayColor?: string;
  overlayOpacity?: number;
  titleFontSizePx?: number;
  titleColor?: string;
  metaColor?: string;
  categoryBadgeBg?: string;
  categoryBadgeColor?: string;
  tagBg?: string;
  tagColor?: string;
  tagBorderColor?: string;
  showBackButton?: boolean;
  backButtonLabel?: string;
  showStatsInHero?: boolean;
  showTagsInHero?: boolean;
  bannerHeightPx?: number;
  bannerMaxWidthPx?: number;
  bannerPaddingY?: number;
  bannerBorderRadiusPx?: number;
  bannerAspectRatio?: 'auto' | '21/9' | '3/1' | '8/3' | '16/6' | '16/9' | '4/3';
  backgroundImageFit?: 'cover' | 'contain' | 'auto';
  backgroundImagePosition?: string;
  contentVerticalAlign?: 'top' | 'center' | 'bottom';
}

export type TutorialPriceFeatureIcon =
  | 'infinity'
  | 'award'
  | 'smartphone'
  | 'download'
  | 'clock'
  | 'check'
  | 'shield'
  | 'sparkles';

export interface TutorialPriceFeature {
  id: string;
  icon: TutorialPriceFeatureIcon;
  text: string;
}

export interface TutorialPriceCardConfig {
  enabled?: boolean;
  subLabel?: string;
  customPriceText?: string;
  backgroundColor?: string;
  borderColor?: string;
  priceColor?: string;
  textColor?: string;
  subLabelColor?: string;
  accentColor?: string;
  buttonText?: string;
  buttonBg?: string;
  buttonTextColor?: string;
  buttonAction?: 'enroll' | 'cart' | 'link';
  buttonUrl?: string;
  buttonEnabled?: boolean;
  buttonDisabledMessage?: string;
  showSecondaryCartButton?: boolean;
  secondaryButtonText?: string;
  features?: TutorialPriceFeature[];
}

export type TutorialShareChannel =
  | 'facebook'
  | 'twitter'
  | 'linkedin'
  | 'whatsapp'
  | 'telegram'
  | 'copy';

export interface TutorialShareConfig {
  enabled?: boolean;
  title?: string;
  channels?: TutorialShareChannel[];
}

export interface TutorialSectionSettings {
  aboutEnabled?: boolean;
  aboutTitle?: string;
  learnEnabled?: boolean;
  learnTitle?: string;
  prerequisitesEnabled?: boolean;
  prerequisitesTitle?: string;
  resourcesEnabled?: boolean;
  resourcesTitle?: string;
  tagsCardEnabled?: boolean;
  tagsCardTitle?: string;
  mentorCardEnabled?: boolean;
  mentorVerified?: boolean;
  relatedEnabled?: boolean;
  relatedTitlePrefix?: string;
  videoFooterLeft?: string;
  videoFooterRightLabel?: string;
  showOpenExternalLink?: boolean;
}

export type TutorialCustomSegmentStyle =
  | 'checklist'
  | 'resources'
  | 'bullets'
  | 'tags'
  | 'text';

export type TutorialCustomSegmentIcon =
  | 'graduation'
  | 'wrench'
  | 'book'
  | 'list'
  | 'sparkles'
  | 'tag'
  | 'layers'
  | 'award'
  | 'share';

export interface TutorialCustomSegmentItem {
  id: string;
  title: string;
  subtitle?: string;
  url?: string;
  iconType?: 'doc' | 'tool' | 'link' | 'code' | 'check';
}

export interface TutorialCustomSegment {
  id: string;
  title: string;
  icon?: TutorialCustomSegmentIcon;
  placement: 'left' | 'right';
  style: TutorialCustomSegmentStyle;
  enabled: boolean;
  body?: string;
  items: TutorialCustomSegmentItem[];
}

export interface TutorialItem {
  tutorialId: string;
  title: string;
  slug: string;
  description: string;
  thumbnailUrl?: string;
  videoUrl: string;
  price: number;
  mentorName: string;
  mentorAvatarUrl?: string;
  mentorRole: string;
  mentorBio: string;
  duration: string;
  views: number;
  likes: number;
  tags: string[];
  category: string;
  publishedDate: string;
  keyPoints: string[];
  prerequisites: string[];
  resources: TutorialResource[];
  heroConfig?: TutorialHeroConfig;
  priceCardConfig?: TutorialPriceCardConfig;
  shareConfig?: TutorialShareConfig;
  sectionSettings?: TutorialSectionSettings;
  customSegments?: TutorialCustomSegment[];
  published: boolean;
  featured: boolean;
  isDemo?: boolean;
  createdAt: any;
  updatedAt: any;
}

export interface SubscriptionPlanItem {
  id: string;
  name: string;
  monthlyPrice: number;
  yearlyPrice: number;
  description: string;
  features: string[];
  recommended: boolean;
}

export interface PartnerSchoolItem {
  id: string;
  schoolName: string;
  city: string;
  pincode: string;
  board: string;
  sampleStudentId?: string;
  sampleParentMobile?: string;
  sampleDob?: string;
  tuitionFee: number;
  activityFee: number;
}

export interface SchoolFeePayment {
  feePaymentId: string;
  schoolId: string;
  schoolName: string;
  studentUniqueID: string;
  studentName: string;
  classGrade: string;
  feeTerm: string;
  parentMobile: string;
  dateOfBirth: string;
  tuitionFee: number;
  activityFee: number;
  totalAmount: number;
  paymentMethod: 'upi' | 'card' | 'netbanking';
  transactionRef: string;
  status: 'paid' | 'pending' | 'failed';
  userId?: string;
  createdAt: any;
}

export interface JobApplication {
  applicationId: string;
  jobId: string;
  jobTitle: string;
  department: string;
  fullName: string;
  email: string;
  phone: string;
  resumeUrl: string;
  coverLetter: string;
  status: 'submitted' | 'reviewed' | 'shortlisted' | 'rejected';
  createdAt: any;
}

export interface OrderItem {
  courseId: string;
  itemType?: 'course' | 'bundle' | 'tutorial' | 'plan';
  includedCourseIds?: string[];
  includedCourseTitles?: string[];
  title: string;
  slug: string;
  price: number;
  discountedPrice: number;
  thumbnail?: string;
  instructorName?: string;
  duration?: string;
  level?: string;
}

export interface Order {
  orderId: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  studentMobile?: string;
  billingAddress?: string;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  tax: number;
  taxableAmount?: number;
  gstRate?: number;
  gstMode?: 'inclusive' | 'exclusive';
  gstEnabled?: boolean;
  sellerGstin?: string;
  sacCode?: string;
  totalAmount: number;
  couponCode?: string;
  paymentStatus: 'pending' | 'paid' | 'failed' | 'cancelled' | 'refunded';
  orderStatus: 'pending' | 'completed' | 'cancelled' | 'refunded';
  createdAt: any;
  updatedAt: any;
}

export type PaymentGatewayProvider =
  | 'razorpay'
  | 'cashfree'
  | 'enkash'
  | 'payu'
  | 'easebuzz'
  | 'phonepe'
  | 'instamojo'
  | 'stripe'
  | 'paytm'
  | 'free'
  | 'manual_upi'
  | 'bank_transfer'
  | 'custom';

export interface PaymentGatewayConfig {
  id: string;
  provider: PaymentGatewayProvider;
  displayName: string;
  description?: string;
  enabled: boolean;
  isDefault?: boolean;
  environment: 'sandbox' | 'production';
  supportedMethods: string[];
  upiId?: string;
  bankDetails?: string;
  paymentLinkUrl?: string;
  instructions?: string;
  logoUrl?: string;
}

export interface Payment {
  paymentId: string;
  orderId: string;
  studentId: string;
  studentName?: string;
  courseNames?: string;
  gateway: PaymentGatewayProvider;
  gatewayOrderId?: string;
  gatewayTransactionId?: string;
  paymentMethod?: string;
  amount: number;
  currency: string;
  status: 'pending' | 'paid' | 'failed' | 'refunded';
  verifiedAt?: any;
  createdAt: any;
}

export interface Coupon {
  couponId: string;
  code: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  minPurchaseAmount: number;
  usageLimit: number;
  usedCount: number;
  expiryDate?: string;
  courseIds?: string[];
  status: AccountStatus;
  createdAt: any;
  updatedAt: any;
}

export interface StudyMaterial {
  materialId: string;
  title: string;
  description: string;
  categoryId: string;
  courseId?: string;
  materialType:
    | 'Study Notes'
    | 'PDF Document'
    | 'Video Tutorial'
    | 'Practice Material'
    | 'Worksheet'
    | 'Sample Paper';
  fileURL: string;
  fileType: string;
  accessType: 'free' | 'enrolled';
  downloadable: boolean;
  published: boolean;
  isDemo?: boolean;
  createdAt: any;
  updatedAt: any;
}

export interface McqQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  marks: number;
}

export interface Assignment {
  assignmentId: string;
  courseId: string;
  courseTitle?: string;
  title: string;
  description?: string;
  type: 'assignment' | 'mock_test';
  dueDate?: string;
  durationMinutes?: number;
  totalMarks: number;
  passingMarks: number;
  questions?: McqQuestion[];
  published: boolean;
  createdAt: any;
  updatedAt: any;
}

export interface Submission {
  submissionId: string;
  assignmentId: string;
  courseId: string;
  studentId: string;
  studentName: string;
  fileURL?: string;
  notes?: string;
  answers?: number[];
  marks?: number;
  feedback?: string;
  status: 'submitted' | 'graded' | 'passed' | 'failed';
  submittedAt: any;
  gradedAt?: any;
}

export interface Certificate {
  certificateId: string;
  studentId: string;
  studentName: string;
  courseId: string;
  courseTitle: string;
  certificateNumber: string;
  issueDate: any;
  status: 'issued' | 'revoked';
  verificationURL: string;
  createdAt: any;
}

export interface Review {
  reviewId: string;
  studentId: string;
  studentName: string;
  courseId: string;
  rating: number;
  comment: string;
  title?: string;
  studentRole?: string;
  verified?: boolean;
  published?: boolean;
  createdByAdmin?: boolean;
  createdAt: any;
  updatedAt?: any;
}

export interface Cart {
  cartId: string;
  studentId: string;
  items: OrderItem[];
  couponCode?: string;
  updatedAt: any;
}

export interface WishlistItem {
  wishlistId: string;
  studentId: string;
  courseId: string;
  createdAt: any;
}

export interface NotificationItem {
  notificationId: string;
  userId: string;
  title: string;
  message: string;
  type: 'announcement' | 'course' | 'payment' | 'enrollment' | 'assignment' | 'support';
  read: boolean;
  createdAt: any;
}

export interface TicketReply {
  senderId: string;
  senderName: string;
  senderRole: 'student' | 'staff';
  message: string;
  createdAt: string;
}

export interface SupportTicket {
  ticketId: string;
  studentId: string;
  studentName: string;
  subject: string;
  message: string;
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  assignedTo?: string;
  replies?: TicketReply[];
  internalNotes?: string;
  createdAt: any;
  updatedAt: any;
}

export interface ContactMessage {
  messageId: string;
  name: string;
  email: string;
  mobile: string;
  subject: string;
  message: string;
  status: 'new' | 'in_progress' | 'resolved';
  adminNotes?: string;
  createdAt: any;
}

export interface TestimonialItem {
  id: string;
  name: string;
  role: string;
  organization: string;
  quote: string;
  courseTitle: string;
  photoUrl?: string;
  isDemo?: boolean;
}

export interface TeamMemberItem {
  id: string;
  name: string;
  role: string;
  bio: string;
  photo?: string;
  photoFit?: 'cover' | 'contain';
  photoPosX?: number;
  photoPosY?: number;
  photoZoom?: number;
  photoBgColor?: string;
  hidden?: boolean;
  linkedinUrl?: string;
  twitterUrl?: string;
  email?: string;
}

export type SocialPlatformType =
  | 'youtube'
  | 'linkedin'
  | 'instagram'
  | 'twitter'
  | 'facebook'
  | 'telegram'
  | 'whatsapp'
  | 'github'
  | 'discord'
  | 'threads'
  | 'website'
  | 'other';

export interface SocialPlatformItem {
  id: string;
  platform: SocialPlatformType;
  label: string;
  url: string;
  enabled: boolean;
}

export interface CareerOpening {
  id: string;
  title: string;
  department: string;
  location: string;
  type: 'Full-Time' | 'Part-Time' | 'Contract' | 'Remote / Hybrid';
  experience: string;
  description: string;
  applyUrl?: string;
  active: boolean;
}

export interface BlogPostItem {
  id: string;
  slug: string;
  title: string;
  category: string;
  author: string;
  publishedDate: string;
  readTime: string;
  coverImage?: string;
  excerpt: string;
  content: string;
  published: boolean;
}

export interface PartnerItem {
  id: string;
  name: string;
  role?: string;
  website?: string;
  logoUrl?: string;
  visible?: boolean;
}

export interface PartnersSectionConfig {
  enabled?: boolean;
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  autoScroll?: boolean;
  direction?: 'left' | 'right';
  speedSec?: number;
  pauseOnHover?: boolean;
  repeatToFill?: boolean;
  showLogo?: boolean;
  showRole?: boolean;
  showWebsiteLink?: boolean;
  showOnAboutPage?: boolean;
  cardStyle?: 'card' | 'minimal' | 'compact';
}

export type WhyChooseIconType =
  | 'graduation'
  | 'laptop'
  | 'award'
  | 'clock'
  | 'book'
  | 'shield'
  | 'sparkles'
  | 'users';

export interface WhyChooseCardItem {
  id: string;
  title: string;
  description: string;
  icon: WhyChooseIconType;
}

export interface ActivityLogItem {
  logId: string;
  userId?: string;
  userEmail?: string;
  userName?: string;
  action: string;
  category: 'auth' | 'enrollment' | 'tutorial' | 'payment' | 'support' | 'admin' | 'email';
  resourceType?: string;
  resourceId?: string;
  details?: string;
  timestamp: any;
}

export interface EmailLogItem {
  emailId: string;
  userId?: string;
  recipientEmail: string;
  recipientName?: string;
  fromEmail: string;
  subject: string;
  type: 'welcome' | 'password_reset' | 'notification';
  status: 'sent' | 'queued' | 'failed';
  provider?: string;
  errorMessage?: string;
  createdAt: any;
}

export interface NumberFormattingConfig {
  enabled: boolean;
  threshold: number;
  decimals: number;
  trimTrailingZeros: boolean;
  uppercaseSuffix: boolean;
  applyToPrices: boolean;
  applyToCounts: boolean;
}

export type WebsiteSegmentKey =
  | 'global'
  | 'header'
  | 'hero'
  | 'heroEyebrow'
  | 'stats'
  | 'courses'
  | 'bundles'
  | 'categories'
  | 'tutorials'
  | 'whyChoose'
  | 'learningJourney'
  | 'partners'
  | 'testimonials'
  | 'cta'
  | 'promo'
  | 'about'
  | 'footer';

export interface SectionDesignStyle {
  fontFamily?: string;
  headingFontSizePx?: number;
  fontSizePx?: number;
  fontWeight?: '400' | '500' | '600' | '700' | '800' | '';
  fontStyle?: 'normal' | 'italic' | '';
  textTransform?: 'none' | 'uppercase' | 'capitalize' | 'lowercase' | '';
  headingColor?: string;
  textColor?: string;
  backgroundColor?: string;
  textAlign?: 'left' | 'center' | 'right' | 'justify' | '';
}

export interface WebsiteDesignSettings {
  accentColor?: string;
  borderRadiusPx?: number;
  segments: Partial<Record<WebsiteSegmentKey, SectionDesignStyle>>;
}

export interface CourseDocumentItem {
  id: string;
  title: string;
  description?: string;
  docType: 'agreement' | 'pdf' | 'study_material';
  fileUrl: string;
  fileType?: string;
  accessType: 'public' | 'enrolled';
  enabled: boolean;
}

export interface CorporateGrievanceCardConfig {
  enabled: boolean;
  showOnPrivacy: boolean;
  showOnTerms: boolean;
  showOnRefund: boolean;
  showOnAgreements: boolean;
  cardTitle: string;
  organizationLabel: string;
  organizationName: string;
  organizationSubtext: string;
  supportDeskLabel: string;
  supportEmail: string;
  supportPhone: string;
  addressLabel: string;
  officeAddress: string;
  hoursLabel: string;
  supportHours: string;
  extraNote?: string;
}

export interface NeedAssistanceCardConfig {
  enabled: boolean;
  showOnPrivacy: boolean;
  showOnTerms: boolean;
  showOnRefund: boolean;
  showOnAgreements: boolean;
  title: string;
  description: string;
  email: string;
  phone: string;
  ctaLabel?: string;
  ctaUrl?: string;
}

export interface HeroShowcaseSlide {
  id: string;
  imageUrl: string;
  imageAlt?: string;
  captionBadge?: string;
  captionTitle?: string;
}

export interface HeroShowcaseCardConfig {
  enabled?: boolean;
  cardSize?: 'compact' | 'standard' | 'large' | 'xlarge' | 'full';
  aspectRatio?: 'auto' | '4/3' | '3/2' | '16/10' | '16/9' | '1/1';
  minHeightPx?: number;
  imageUrl?: string;
  imageAlt?: string;
  imageFit?: ImageFitMode;
  backgroundType?: 'solid' | 'gradient';
  backgroundColor?: string;
  gradientFrom?: string;
  gradientTo?: string;
  gradientDirection?: 'to-br' | 'to-r' | 'to-b' | 'to-tr';
  overlayEnabled?: boolean;
  overlayColor?: string;
  showCaption?: boolean;
  captionBadge?: string;
  captionTitle?: string;
  captionBadgeColor?: string;
  captionTextColor?: string;
  borderColor?: string;
  slides?: HeroShowcaseSlide[];
  autoPlay?: boolean;
  slideIntervalSec?: number;
  transitionStyle?: 'slide' | 'fade';
  showControls?: boolean;
}

export type ImageFitMode = 'cover' | 'contain' | 'auto';

export type ShowcaseAspectRatio =
  | 'auto'
  | '16/9'
  | '16/10'
  | '3/2'
  | '4/3'
  | '8/3'
  | '1/1'
  | '3/4'
  | '9/16';

export type ShowcaseImageFormat = 'jpg' | 'jpeg' | 'png' | 'webp';

export interface ShowcaseResponsiveOverrides {
  widthPx?: number;
  heightPx?: number;
  minWidthPx?: number;
  maxWidthPx?: number;
  minHeightPx?: number;
  maxHeightPx?: number;
  paddingX?: number;
  paddingY?: number;
  marginTop?: number;
  marginBottom?: number;
  aspectRatio?: ShowcaseAspectRatio;
  cardsPerRow?: number;
  gapPx?: number;
}

export interface ShowcaseCardItem {
  id: string;
  sectionId: string;
  name: string;
  enabled: boolean;
  order: number;
  imageUrl: string;
  imageAlt?: string;
  captionBadge?: string;
  captionTitle?: string;
  description?: string;
  linkUrl?: string;
  objectPosition?: string;
  imageFit?: ImageFitMode;
  cropZoom?: number;
  focalX?: number;
  focalY?: number;
  cardWidthPx?: number;
  cardHeightPx?: number;
  aspectRatio?: ShowcaseAspectRatio;
  borderRadiusPx?: number;
  backgroundColor?: string;
  detectedWidth?: number;
  detectedHeight?: number;
  detectedBytes?: number;
  detectedFormat?: string;
}

export interface ShowcaseSectionConfig {
  id: string;
  name: string;
  description?: string;
  segmentKey: WebsiteSegmentKey;
  enabled: boolean;
  responsiveAutoSize: boolean;
  cardWidthPx: number;
  cardHeightPx: number;
  minWidthPx?: number;
  maxWidthPx?: number;
  minHeightPx?: number;
  maxHeightPx?: number;
  aspectRatio: ShowcaseAspectRatio;
  paddingX: number;
  paddingY: number;
  marginTop: number;
  marginBottom: number;
  borderRadiusPx: number;
  borderWidthPx: number;
  borderColor: string;
  borderStyle: 'none' | 'solid' | 'dashed';
  backgroundType: 'none' | 'solid' | 'gradient' | 'image';
  backgroundColor: string;
  gradientFrom: string;
  gradientTo: string;
  gradientDirection: 'to-br' | 'to-r' | 'to-b' | 'to-tr';
  backgroundImageUrl?: string;
  backgroundOpacity: number;
  overlayOpacity: number;
  imagePosition: string;
  imageFit: ImageFitMode;
  cardsPerRowDesktop: number;
  cardsPerRowTablet: number;
  cardsPerRowMobile: number;
  gapPx: number;
  desktop?: ShowcaseResponsiveOverrides;
  tablet?: ShowcaseResponsiveOverrides;
  mobile?: ShowcaseResponsiveOverrides;
  maxUploadSizeMb: number;
  allowedFormats: ShowcaseImageFormat[];
  /** Editable banner copy for promotional/CTA sections */
  eyebrowText?: string;
  headingText?: string;
  subtitleText?: string;
  ctaText?: string;
  ctaLink?: string;
  cards: ShowcaseCardItem[];
  updatedAt?: string;
}

export interface ShowcaseManagerConfig {
  sections: Record<string, ShowcaseSectionConfig>;
  draftSections?: Record<string, ShowcaseSectionConfig>;
  lastPublishedAt?: string;
  lastDraftAt?: string;
}

export interface HeroBackgroundConfig {
  imageUrl?: string;
  imageOpacity?: number;
  backgroundType?: 'solid' | 'gradient';
  backgroundColor?: string;
  gradientFrom?: string;
  gradientTo?: string;
  overlayOpacity?: number;
}

export interface WebsiteSettings {
  settingsId: string;
  siteName: string;
  tagline: string;
  footerCopyright?: string;
  logo?: string;
  favicon?: string;
  heroTitle: string;
  heroSubtitle: string;
  heroBadge?: string;
  heroCard?: HeroShowcaseCardConfig;
  heroBackground?: HeroBackgroundConfig;
  promoBanner?: string;
  popupBannerEnabled?: boolean;
  popupBannerBadge?: string;
  popupBannerTitle?: string;
  popupBannerMessage?: string;
  popupBannerImage?: string;
  popupBannerCtaText?: string;
  popupBannerCtaLink?: string;
  tutorialsSectionTitle?: string;
  tutorialsSectionSubtitle?: string;
  whyChooseSectionTitle?: string;
  whyChooseSectionSubtitle?: string;
  whyChooseCards?: WhyChooseCardItem[];
  learningJourneyTitle?: string;
  learningJourneySubtitle?: string;
  welcomeEmailEnabled?: boolean;
  welcomeEmailFrom?: string;
  welcomeEmailSubject?: string;
  welcomeEmailBody?: string;
  aboutStory: string;
  aboutMission: string;
  aboutVision: string;
  aboutMethodology: string;
  aboutApproach: string;
  whyChooseUs: string[];
  achievements: { label: string; value: string }[];
  teamMembers: TeamMemberItem[];
  testimonials: TestimonialItem[];
  faqHeadline?: string;
  faqSubtitle?: string;
  faqs: CourseFaq[];
  corporateContactCard?: CorporateGrievanceCardConfig;
  needAssistanceCard?: NeedAssistanceCardConfig;
  privacyPolicy: string;
  termsConditions: string;
  refundPolicy: string;
  cancellationPolicy: string;
  courseAgreementTitle?: string;
  courseAgreementUrl?: string;
  courseAgreementBody?: string;
  allCoursesDocuments?: CourseDocumentItem[];
  contactHeadline?: string;
  contactSubtitle?: string;
  officeHours?: string;
  contactEmail: string;
  enquiryEmail?: string;
  inquiryEmail?: string;
  contactPhone: string;
  whatsappNumber: string;
  address: string;
  mapLat: number;
  mapLng: number;
  careersHeadline?: string;
  careersSubtitle?: string;
  careersIntro?: string;
  careersEmail?: string;
  careersOpenings?: CareerOpening[];
  blogHeadline?: string;
  blogSubtitle?: string;
  blogPosts?: BlogPostItem[];
  subscriptionPlans?: SubscriptionPlanItem[];
  partnerSchools?: PartnerSchoolItem[];
  partners?: PartnerItem[];
  partnersSection?: PartnersSectionConfig;
  paymentGateways?: PaymentGatewayConfig[];
  learningPathSteps?: { step: string; title: string; description: string }[];
  socialLinks: {
    youtube?: string;
    linkedin?: string;
    instagram?: string;
    twitter?: string;
    facebook?: string;
    telegram?: string;
    whatsapp?: string;
    github?: string;
    discord?: string;
    threads?: string;
    website?: string;
  };
  socialPlatforms?: SocialPlatformItem[];
  seoTitle: string;
  seoDescription: string;
  currency: string;
  gstEnabled?: boolean;
  gstRate: number;
  gstMode?: 'inclusive' | 'exclusive';
  gstin?: string;
  gstLegalName?: string;
  gstSacCode?: string;
  gstState?: string;
  certificateSettings: {
    signerName: string;
    signerTitle: string;
    minCompletionPercent: number;
  };
  numberFormatting?: NumberFormattingConfig;
  designSettings?: WebsiteDesignSettings;
  showcaseConfig?: ShowcaseManagerConfig;
  checkoutPageConfig?: CheckoutPageConfig;
  aboutSections?: AboutSectionsConfig;
  contactPageLayout?: ContactPageLayoutConfig;
  contactDocumentSections?: DocumentSectionConfig[];
  tutorialsPageLayout?: TutorialsPageLayoutConfig;
  tutorialDocumentSections?: DocumentSectionConfig[];
  categoriesDocumentSections?: DocumentSectionConfig[];
  headerBrandConfig?: HeaderBrandConfig;
  headerNavConfig?: HeaderNavConfig;
  pageHeroConfig?: PageHeroManagerConfig;
  courseQuickViewConfig?: CourseQuickViewConfig;
  maintenanceMode: boolean;
  updatedAt: any;
}

export interface HeaderBrandConfig {
  headerHeightPx?: number;
  logoHeightPx?: number;
  logoMaxWidthPx?: number;
  logoFit?: 'contain' | 'cover';
  logoPaddingPx?: number;
  showLogoFrame?: boolean;
  showBrandText?: boolean;
  titleFontSizePx?: number;
  subtitleFontSizePx?: number;
  gapPx?: number;
  applyToFooter?: boolean;
}

export type HeaderNavItemKey = 'courses' | 'tutorials' | 'categories' | 'about' | 'contact';

export interface HeaderNavBreakpointSizes {
  desktop?: number;
  tablet?: number;
  mobile?: number;
}

export interface HeaderNavConfig {
  fontFamily?: string;
  fontWeight?: '400' | '500' | '600' | '700' | '800' | '';
  color?: string;
  hoverColor?: string;
  activeColor?: string;
  letterSpacingPx?: number;
  itemGapPx?: number;
  commonFontSize?: HeaderNavBreakpointSizes;
  itemFontSizes?: Partial<Record<HeaderNavItemKey, HeaderNavBreakpointSizes>>;
}

export type PageHeroKey =
  | 'tutorials'
  | 'courses'
  | 'categories'
  | 'about'
  | 'contact'
  | 'studyMaterials'
  | 'schoolFees'
  | 'blog'
  | 'careers'
  | 'faq'
  | 'policies';

export interface PageHeroLineStyle {
  fontFamily?: string;
  fontSizePx?: number;
  fontWeight?: '400' | '500' | '600' | '700' | '800' | '';
  color?: string;
  lineHeight?: number;
  letterSpacingPx?: number;
  visible?: boolean;
}

export interface PageHeroTextStyleConfig {
  verticalAlign?: 'top' | 'center' | 'bottom';
  horizontalAlign?: 'left' | 'center' | 'right';
  contentMaxWidthPx?: number;
  paddingLeftPx?: number;
  paddingRightPx?: number;
  lineGapPx?: number;
  eyebrow?: PageHeroLineStyle;
  heading?: PageHeroLineStyle;
  subtitle?: PageHeroLineStyle;
}

export interface PageHeroStyleConfig {
  bgImageUrl?: string;
  bgColor?: string;
  overlayColor?: string;
  overlayOpacity?: number;
  imageFit?: 'auto' | 'cover' | 'contain' | 'fill';
  imagePosition?: 'center' | 'top' | 'bottom';
  boxMode?: 'full' | 'boxed';
  maxWidthPx?: number;
  minHeightPx?: number;
  paddingY?: number;
  marginY?: number;
  borderRadiusPx?: number;
  textAlign?: 'left' | 'center' | 'right' | '';
  textStyle?: PageHeroTextStyleConfig;
}

export interface PageHeroManagerConfig {
  global?: PageHeroStyleConfig;
  pages?: Partial<Record<PageHeroKey, PageHeroStyleConfig>>;
}

export type CoursePopupSectionStyle =
  | 'paragraph'
  | 'check_green'
  | 'chevron_accent'
  | 'check_amber'
  | 'bullet'
  | 'numbered'
  | 'square'
  | 'dash'
  | 'star'
  | 'diamond'
  | 'arrow';

export type CoursePopupSectionIcon =
  | 'book'
  | 'graduation'
  | 'list'
  | 'gift'
  | 'award'
  | 'sparkles'
  | 'shield'
  | 'target'
  | 'check'
  | 'file';

export type CourseSectionFontWeight = '400' | '500' | '600' | '700' | '800';

export interface CoursePopupSection {
  id: string;
  heading: string;
  icon?: CoursePopupSectionIcon;
  style: CoursePopupSectionStyle;
  body?: string;
  items?: string[];
  enabled?: boolean;
  placement?: 'both' | 'popup' | 'page';
  accentColor?: string;
  fontFamily?: string;
  fontWeight?: CourseSectionFontWeight;
  headingSizePx?: number;
  bodySizePx?: number;
  headingColor?: string;
  textColor?: string;
  bgColor?: string;
  borderColor?: string;
  borderRadiusPx?: number;
}

export interface CourseSectionStyle {
  heading?: string;
  visible?: boolean;
  bulletStyle?: CoursePopupSectionStyle;
  icon?: CoursePopupSectionIcon;
  fontFamily?: string;
  fontWeight?: CourseSectionFontWeight;
  headingSizePx?: number;
  bodySizePx?: number;
  headingColor?: string;
  textColor?: string;
  bulletColor?: string;
  bgColor?: string;
  borderColor?: string;
}

export interface CourseHighlightItem {
  id: string;
  label: string;
  value: string;
  color?: string;
}

export type CourseBuiltInSectionKey =
  | 'description'
  | 'objectives'
  | 'requirements'
  | 'audience'
  | 'included'
  | 'topics'
  | 'faqs';

export interface CourseStyleConfig {
  titleFontFamily?: string;
  titleColor?: string;
  titleSizePx?: number;
  titleWeight?: CourseSectionFontWeight;
  subtitleColor?: string;
  shortDescColor?: string;
  bodyFontFamily?: string;
  bodyColor?: string;
  priceColor?: string;
  discountBadgeColor?: string;
  primaryBtnBg?: string;
  primaryBtnText?: string;
  primaryBtnLabel?: string;
  cardBgColor?: string;
  cardBorderColor?: string;
  heroBgColor?: string;
  sections?: Partial<Record<CourseBuiltInSectionKey, CourseSectionStyle>>;
  customHighlights?: CourseHighlightItem[];
}

export interface CourseQuickViewConfig {
  viewDetailsOpensPopup?: boolean;
  viewDetailsLabel?: string;
  addToCartLabel?: string;
  addedLabel?: string;
  modalMaxWidthPx?: number;
  headerHeightPx?: number;
  accentColor?: string;
  viewDetailsColor?: string;
  addToCartBg?: string;
  addToCartText?: string;
  addedBg?: string;
  addedText?: string;
  checkGreenColor?: string;
  checkAmberColor?: string;
  showLevelBadge?: boolean;
  showCertificateBadge?: boolean;
  showRating?: boolean;
  showDuration?: boolean;
  showInstructor?: boolean;
  showFullPageLink?: boolean;
  fullPageLinkLabel?: string;
  showSyllabusPdfLink?: boolean;
  defaultAboutHeading?: string;
  defaultLearnHeading?: string;
  defaultTopicsHeading?: string;
  defaultIncludedHeading?: string;
  showAboutSection?: boolean;
  showLearnSection?: boolean;
  showTopicsSection?: boolean;
  showIncludedSection?: boolean;
}

export interface DocumentCardItem {
  id: string;
  title: string;
  category?: string;
  subtitle?: string;
  description?: string;
  fileUrl: string;
  fileName?: string;
  fileType?: string;
  fileSizeBytes?: number;
  uploadedAt?: string;
  storagePath?: string;
  accessMode?: 'view_only' | 'view_download';
  downloadable?: boolean;
  enabled?: boolean;
}

export interface DocumentSectionConfig {
  id: string;
  heading: string;
  subtitle?: string;
  enabled?: boolean;
  defaultView?: 'grid' | 'list';
  columns?: 2 | 3 | 4;
  accentColor?: string;
  iconBgColor?: string;
  iconColor?: string;
  categoryColor?: string;
  showCategoryFilter?: boolean;
  showOpenButton?: boolean;
  showDownloadButton?: boolean;
  openButtonLabel?: string;
  downloadButtonLabel?: string;
  items: DocumentCardItem[];
}

export interface TutorialsPageLayoutConfig {
  heroBgImageUrl?: string;
  heroBgColor?: string;
  heroOverlayOpacity?: number;
  heroShowBrandLockup?: boolean;
  heroHeading?: string;
  heroSubtitle?: string;
  heroTextAlign?: 'left' | 'center';
  pageBgColor?: string;
  filterBarBgColor?: string;
  accentColor?: string;
  showCategoryFilters?: boolean;
  showSearchBar?: boolean;
  searchPlaceholder?: string;
  gridColumns?: 2 | 3 | 4;
  emptyStateText?: string;
  showNewsletter?: boolean;
  newsletterHeading?: string;
  newsletterSubtitle?: string;
  newsletterPlaceholder?: string;
  newsletterButtonText?: string;
  newsletterButtonColor?: string;
  newsletterBgColor?: string;
  newsletterConsentText?: string;
}

export interface ContactPageLayoutConfig {
  heroBgImageUrl?: string;
  heroOverlayOpacity?: number;
  heroHeading?: string;
  heroSubtitle?: string;
  helpCardTitle?: string;
  callLabel?: string;
  emailLabel?: string;
  locationLabel?: string;
  showSocialIcons?: boolean;
  showWhatsappButton?: boolean;
  showOfficeHours?: boolean;
  showMap?: boolean;
  formCardTitle?: string;
  nameLabel?: string;
  namePlaceholder?: string;
  emailFieldLabel?: string;
  emailPlaceholder?: string;
  phoneLabel?: string;
  phonePlaceholder?: string;
  showCountryField?: boolean;
  countryLabel?: string;
  defaultCountry?: string;
  showSubjectField?: boolean;
  subjectLabel?: string;
  messageLabel?: string;
  messagePlaceholder?: string;
  submitButtonText?: string;
  accentColor?: string;
  showNewsletter?: boolean;
  newsletterHeading?: string;
  newsletterSubtitle?: string;
  newsletterPlaceholder?: string;
  newsletterButtonText?: string;
  newsletterButtonColor?: string;
  newsletterBgColor?: string;
  newsletterConsentText?: string;
}

export type AboutFeatureIconKey =
  | 'book'
  | 'monitor'
  | 'award'
  | 'users'
  | 'graduation'
  | 'shield'
  | 'sparkles'
  | 'clock'
  | 'target'
  | 'check';

export interface AboutSpotlightFeature {
  id: string;
  label: string;
  icon?: AboutFeatureIconKey;
}

export interface AboutSpotlightConfig {
  enabled?: boolean;
  imageUrl?: string;
  imageAlt?: string;
  imagePosition?: 'left' | 'right';
  imageAspectRatio?: '1/1' | '4/3' | '3/4' | '16/10';
  imageFit?: 'cover' | 'contain';
  imageRadiusPx?: number;
  heading?: string;
  subheading?: string;
  body?: string;
  features?: AboutSpotlightFeature[];
  ctaText?: string;
  ctaUrl?: string;
  accentColor?: string;
}

export interface AboutPricingPlan {
  id: string;
  name: string;
  monthlyPrice: number;
  yearlyPrice?: number;
  monthlySuffix?: string;
  yearlySuffix?: string;
  recommended?: boolean;
  badgeText?: string;
  features: string[];
  ctaText: string;
  ctaUrl: string;
}

export interface AboutPricingSectionConfig {
  enabled?: boolean;
  heading?: string;
  subtitle?: string;
  showBillingToggle?: boolean;
  monthlyLabel?: string;
  yearlyLabel?: string;
  yearlyDiscountPercent?: number;
  accentColor?: string;
  plans?: AboutPricingPlan[];
}

export interface AboutTeamSectionConfig {
  enabled?: boolean;
  heading?: string;
  subtitle?: string;
  columns?: 2 | 3 | 4;
  imageAspectRatio?: '1/1' | '4/3' | '4/5';
  imageFit?: 'cover' | 'contain';
  accentColor?: string;
}

export interface AboutSectionsConfig {
  platformSpotlight?: AboutSpotlightConfig;
  pricingSection?: AboutPricingSectionConfig;
  teamSection?: AboutTeamSectionConfig;
}

export interface CheckoutPageConfig {
  // Copy & Headings
  pageTitle?: string;
  pageSubtitle?: string;
  titleAlignment?: 'left' | 'center' | 'right';
  titleFontSizePx?: number;
  titleColor?: string;
  summaryTitle?: string;
  subtotalLabel?: string;
  discountLabel?: string;
  totalLabel?: string;
  proceedButtonText?: string;
  clearCartButtonText?: string;
  removeButtonText?: string;
  fixedFeeCaption?: string;
  currencySymbol?: string;
  billingHeaderTitle?: string;
  billingHeaderSubtitle?: string;
  payButtonPrefix?: string;
  emptyCartTitle?: string;
  emptyCartSubtitle?: string;
  emptyPrimaryCtaText?: string;
  emptySecondaryCtaText?: string;

  // Layout & Dimensions
  layoutStyle?: 'two_column' | 'reversed' | 'stacked';
  containerMaxWidthPx?: number;
  pagePaddingY?: number;
  cardGapPx?: number;
  cardBorderRadiusPx?: number;
  cardPaddingPx?: number;
  cardShadow?: 'none' | 'soft' | 'medium' | 'strong';
  thumbnailWidthPx?: number;
  thumbnailHeightPx?: number;
  thumbnailRadiusPx?: number;
  buttonBorderRadiusPx?: number;

  // Colors & Background
  pageBgColor?: string;
  pageBgImageUrl?: string;
  cardBgColor?: string;
  cardBorderColor?: string;
  dividerColor?: string;
  summaryBgColor?: string;
  summaryBorderColor?: string;
  textColor?: string;
  mutedTextColor?: string;
  priceBoxBgColor?: string;
  priceBoxBorderColor?: string;
  priceTextColor?: string;
  removeButtonColor?: string;
  primaryButtonBg?: string;
  primaryButtonTextColor?: string;
  secondaryButtonBorderColor?: string;
  secondaryButtonTextColor?: string;
  billingHeaderBgColor?: string;
  billingHeaderTextColor?: string;
  billingAccentColor?: string;
  trustBadgeColor?: string;

  // Visibility Toggles
  showThumbnails?: boolean;
  showInstructor?: boolean;
  showMetadata?: boolean;
  showPriceBox?: boolean;
  showPriceCaption?: boolean;
  showRemoveButton?: boolean;
  showClearCartButton?: boolean;
  showDiscountRow?: boolean;
  showCouponInCart?: boolean;
  showTrustBadgesInCart?: boolean;
  showProgressSteps?: boolean;
  showSecurityBadge?: boolean;
  showGstinOption?: boolean;
  showGstBreakdown?: boolean;
  showListSavings?: boolean;

  // Promo / Notice Banner & Trust Notes
  bannerEnabled?: boolean;
  bannerText?: string;
  bannerBgColor?: string;
  bannerTextColor?: string;
  trustNotes?: string[];
  customFooterNote?: string;
}

export type PublicStatSourceKey =
  | 'totalCourses'
  | 'registeredStudents'
  | 'expertInstructors'
  | 'successfulEnrollments';

export interface PublicStatItem {
  id: string;
  label: string;
  value: string;
  order: number;
  sourceKey?: PublicStatSourceKey;
}

export interface PublicStats {
  statsId: string;
  items?: PublicStatItem[];
  totalCourses?: number | string;
  registeredStudents?: number | string;
  expertInstructors?: number | string;
  successfulEnrollments?: number | string;
  updatedAt: any;
}

export interface AuditLog {
  logId: string;
  adminId: string;
  adminEmail: string;
  action: string;
  resourceType: string;
  resourceId: string;
  details?: string;
  timestamp: any;
}
