import { GENERATED_ASSETS } from '../data/demoSeedData';
import { isSafeDocumentUrl, sanitizeSafeDocHref, sanitizeSafeImageSrc } from './safeUrl';
import type {
  ContactPageLayoutConfig,
  DocumentCardItem,
  DocumentSectionConfig,
  TutorialsPageLayoutConfig,
  WebsiteSettings,
} from '../types/academy';

const SAFE_COLOR_RE = /^(#[0-9a-fA-F]{3,8}|rgb\([\d\s.,%]+\)|rgba\([\d\s.,%]+\))$/;

export function sanitizeDocColor(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  return SAFE_COLOR_RE.test(trimmed) ? trimmed : fallback;
}

export function isSafeDocUrl(raw?: string | null): boolean {
  return isSafeDocumentUrl(raw);
}

export function isSafeBgImageUrl(raw?: string | null): boolean {
  return Boolean(sanitizeSafeImageSrc(raw));
}

export function makeDocId(prefix = 'doc'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export function inferFileType(fileNameOrUrl?: string): string {
  const s = (fileNameOrUrl || '').toLowerCase();
  if (s.includes('.pdf') || s.startsWith('data:application/pdf')) return 'PDF';
  if (s.includes('.docx') || s.includes('.doc')) return 'DOC';
  if (s.includes('.pptx') || s.includes('.ppt')) return 'PPT';
  if (s.includes('.xlsx') || s.includes('.xls') || s.includes('.csv')) return 'XLS';
  if (/\.(png|jpe?g|webp|gif|svg)/i.test(s) || s.startsWith('data:image/')) return 'IMG';
  return 'PDF';
}

export function getDocumentDownloadFilename(item: DocumentCardItem): string {
  const ext = (item.fileType || 'pdf').toLowerCase();
  const safeExt = ext === 'img' ? 'png' : ext.replace(/[^a-z0-9]/g, '') || 'pdf';
  const baseName = (item.fileName || item.title || 'document')
    .trim()
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/^_+|_+$/g, '') || 'document';
  return baseName.includes('.') ? baseName : `${baseName}.${safeExt}`;
}

export function dataUrlToBlob(dataUrl: string): Blob | null {
  try {
    const commaIdx = dataUrl.indexOf(',');
    if (commaIdx < 0) return null;
    const header = dataUrl.slice(0, commaIdx);
    const body = dataUrl.slice(commaIdx + 1);
    const mimeMatch = /^data:([^;,]+)/i.exec(header);
    const mime = mimeMatch?.[1] || 'application/octet-stream';
    const isBase64 = /;base64/i.test(header);
    if (isBase64) {
      const binary = atob(body.replace(/\s+/g, ''));
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i += 1) {
        bytes[i] = binary.charCodeAt(i);
      }
      return new Blob([bytes], { type: mime });
    }
    return new Blob([decodeURIComponent(body)], { type: mime });
  } catch {
    return null;
  }
}

function triggerBlobSave(blob: Blob, fileName: string): void {
  const objUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = objUrl;
  a.download = fileName;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(objUrl), 4000);
}

export function formatFileSize(bytes?: number): string {
  if (typeof bytes !== 'number' || !Number.isFinite(bytes) || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatDocUploadDate(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function isItemDownloadable(item?: Pick<DocumentCardItem, 'downloadable' | 'accessMode'> | null): boolean {
  if (!item) return false;
  if (item.accessMode === 'view_only') return false;
  if (item.downloadable === false) return false;
  return true;
}

export function isServerProtectedPdfUrl(url?: string | null): boolean {
  if (!url) return false;
  return url.startsWith('/api/pdfs/') || /^https?:\/\/[^/]+\/api\/pdfs\//i.test(url);
}

export async function triggerDocumentDownload(item: DocumentCardItem): Promise<boolean> {
  if (!isItemDownloadable(item)) return false;
  const safeUrl = sanitizeSafeDocHref(item.fileUrl);
  if (!safeUrl) return false;
  const fileName = getDocumentDownloadFilename(item);

  // 0) Server-hosted PDF endpoint -> enforce Content-Disposition: attachment download
  if (isServerProtectedPdfUrl(safeUrl)) {
    const sep = safeUrl.includes('?') ? '&' : '?';
    const dlUrl = `${safeUrl}${sep}download=1`;
    try {
      const res = await fetch(dlUrl);
      if (res.ok) {
        const blob = await res.blob();
        if (blob && blob.size > 0) {
          triggerBlobSave(blob, fileName);
          return true;
        }
      }
      return false;
    } catch {
      return false;
    }
  }

  // 1) Inline data: URL -> convert to Blob so browser reliably saves attachment with proper filename
  if (safeUrl.toLowerCase().startsWith('data:')) {
    const blob = dataUrlToBlob(safeUrl);
    if (blob) {
      triggerBlobSave(blob, fileName);
      return true;
    }
  }

  // 2) Same-origin or CORS-enabled remote URL (e.g. Firebase Storage) -> fetch Blob for true attachment download
  if (/^https?:\/\//i.test(safeUrl) || safeUrl.startsWith('/')) {
    try {
      const res = await fetch(safeUrl, { mode: 'cors' });
      if (res.ok) {
        const blob = await res.blob();
        if (blob && blob.size > 0) {
          triggerBlobSave(blob, fileName);
          return true;
        }
      }
    } catch {
      // Cross-origin host blocked CORS fetch — fall back to direct anchor download/open below
    }
  }

  const a = document.createElement('a');
  a.href = safeUrl;
  a.download = fileName;
  if (/^https?:\/\//i.test(safeUrl)) {
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
  }
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  return true;
}

export const COUNTRY_OPTIONS = [
  'India',
  'United States',
  'United Kingdom',
  'Canada',
  'Australia',
  'Singapore',
  'United Arab Emirates',
  'Germany',
  'New Zealand',
  'Other',
];

function clampStr(raw: unknown, fallback: string, maxLen: number): string {
  if (typeof raw !== 'string') return fallback;
  return raw.slice(0, maxLen);
}

function clampNum(raw: unknown, fallback: number, min: number, max: number): number {
  const n = Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

export function getDefaultContactPageLayout(
  settings?: Partial<Pick<WebsiteSettings, 'siteName' | 'contactHeadline' | 'contactSubtitle'>> | null
): Required<ContactPageLayoutConfig> {
  const siteName = settings?.siteName?.trim() || "Professional's Academy";
  return {
    heroBgImageUrl: GENERATED_ASSETS.hero,
    heroOverlayOpacity: 72,
    heroHeading: settings?.contactHeadline?.trim() || 'Contact Us',
    heroSubtitle:
      settings?.contactSubtitle?.trim() ||
      `Get in touch with the team behind ${siteName} for any questions or inquiries.`,
    helpCardTitle: 'Need more help?',
    callLabel: 'Call Now',
    emailLabel: 'Email Address',
    locationLabel: 'Location',
    showSocialIcons: true,
    showWhatsappButton: false,
    showOfficeHours: false,
    showMap: false,
    formCardTitle: 'Get in touch with us.',
    nameLabel: 'Name',
    namePlaceholder: 'Your name',
    emailFieldLabel: 'Email',
    emailPlaceholder: 'Your email address',
    phoneLabel: 'Phone',
    phonePlaceholder: 'Your phone number',
    showCountryField: true,
    countryLabel: 'Country',
    defaultCountry: 'India',
    showSubjectField: false,
    subjectLabel: 'Subject',
    messageLabel: 'Message',
    messagePlaceholder: 'Your message',
    submitButtonText: 'Send Message',
    accentColor: '#3B51A3',
    showNewsletter: true,
    newsletterHeading: 'Subscribe for newsletters',
    newsletterSubtitle: 'Subscribe to our newsletter for latest updates',
    newsletterPlaceholder: 'Enter your email',
    newsletterButtonText: 'Subscribe',
    newsletterButtonColor: '#E91E63',
    newsletterBgColor: '#3949AB',
    newsletterConsentText: 'I agree with privacy policy and terms',
  };
}

export function resolveContactPageLayout(
  raw?: ContactPageLayoutConfig | null,
  settings?: Partial<Pick<WebsiteSettings, 'siteName' | 'contactHeadline' | 'contactSubtitle'>> | null
): Required<ContactPageLayoutConfig> {
  const d = getDefaultContactPageLayout(settings);
  const s = raw || {};
  return {
    heroBgImageUrl:
      typeof s.heroBgImageUrl === 'string'
        ? s.heroBgImageUrl.trim().slice(0, 400000)
        : d.heroBgImageUrl,
    heroOverlayOpacity: clampNum(s.heroOverlayOpacity, d.heroOverlayOpacity, 0, 95),
    heroHeading: clampStr(s.heroHeading, d.heroHeading, 140),
    heroSubtitle: clampStr(s.heroSubtitle, d.heroSubtitle, 320),
    helpCardTitle: clampStr(s.helpCardTitle, d.helpCardTitle, 100),
    callLabel: clampStr(s.callLabel, d.callLabel, 60),
    emailLabel: clampStr(s.emailLabel, d.emailLabel, 60),
    locationLabel: clampStr(s.locationLabel, d.locationLabel, 60),
    showSocialIcons: s.showSocialIcons !== false,
    showWhatsappButton: Boolean(s.showWhatsappButton),
    showOfficeHours: Boolean(s.showOfficeHours),
    showMap: Boolean(s.showMap),
    formCardTitle: clampStr(s.formCardTitle, d.formCardTitle, 100),
    nameLabel: clampStr(s.nameLabel, d.nameLabel, 50),
    namePlaceholder: clampStr(s.namePlaceholder, d.namePlaceholder, 80),
    emailFieldLabel: clampStr(s.emailFieldLabel, d.emailFieldLabel, 50),
    emailPlaceholder: clampStr(s.emailPlaceholder, d.emailPlaceholder, 80),
    phoneLabel: clampStr(s.phoneLabel, d.phoneLabel, 50),
    phonePlaceholder: clampStr(s.phonePlaceholder, d.phonePlaceholder, 80),
    showCountryField: s.showCountryField !== false,
    countryLabel: clampStr(s.countryLabel, d.countryLabel, 50),
    defaultCountry: clampStr(s.defaultCountry, d.defaultCountry, 60),
    showSubjectField: Boolean(s.showSubjectField),
    subjectLabel: clampStr(s.subjectLabel, d.subjectLabel, 50),
    messageLabel: clampStr(s.messageLabel, d.messageLabel, 50),
    messagePlaceholder: clampStr(s.messagePlaceholder, d.messagePlaceholder, 100),
    submitButtonText: clampStr(s.submitButtonText, d.submitButtonText, 60),
    accentColor: sanitizeDocColor(s.accentColor, d.accentColor),
    showNewsletter: s.showNewsletter !== false,
    newsletterHeading: clampStr(s.newsletterHeading, d.newsletterHeading, 120),
    newsletterSubtitle: clampStr(s.newsletterSubtitle, d.newsletterSubtitle, 200),
    newsletterPlaceholder: clampStr(s.newsletterPlaceholder, d.newsletterPlaceholder, 80),
    newsletterButtonText: clampStr(s.newsletterButtonText, d.newsletterButtonText, 50),
    newsletterButtonColor: sanitizeDocColor(s.newsletterButtonColor, d.newsletterButtonColor),
    newsletterBgColor: sanitizeDocColor(s.newsletterBgColor, d.newsletterBgColor),
    newsletterConsentText: clampStr(s.newsletterConsentText, d.newsletterConsentText, 160),
  };
}

export function getDefaultTutorialsPageLayout(
  settings?: Partial<Pick<WebsiteSettings, 'siteName'>> | null
): Required<TutorialsPageLayoutConfig> {
  const siteName = settings?.siteName?.trim() || "Professional's Academy";
  return {
    heroBgImageUrl: '',
    heroBgColor: '#0B1F3A',
    heroOverlayOpacity: 75,
    heroShowBrandLockup: true,
    heroHeading: 'Tutor Material & Video Tutorials',
    heroSubtitle: `Focused topic workshops, problem-solving sprints, and downloadable reference sheets recorded by ${siteName} faculty.`,
    heroTextAlign: 'left',
    pageBgColor: '',
    filterBarBgColor: '',
    accentColor: '#1D4ED8',
    showCategoryFilters: true,
    showSearchBar: true,
    searchPlaceholder: 'Search tutorials or tags...',
    gridColumns: 4,
    emptyStateText: 'No tutorials match your selected category or search query.',
    showNewsletter: true,
    newsletterHeading: 'Subscribe for newsletters',
    newsletterSubtitle: 'Get new video tutorials, study notes, and exam sprint alerts in your inbox.',
    newsletterPlaceholder: 'Enter your email',
    newsletterButtonText: 'Subscribe',
    newsletterButtonColor: '#E91E63',
    newsletterBgColor: '#3949AB',
    newsletterConsentText: 'I agree with privacy policy and terms',
  };
}

export function resolveTutorialsPageLayout(
  raw?: TutorialsPageLayoutConfig | null,
  settings?: Partial<Pick<WebsiteSettings, 'siteName'>> | null
): Required<TutorialsPageLayoutConfig> {
  const d = getDefaultTutorialsPageLayout(settings);
  const s = raw || {};
  const optionalColor = (val: unknown): string => {
    if (typeof val !== 'string' || !val.trim()) return '';
    return SAFE_COLOR_RE.test(val.trim()) ? val.trim() : '';
  };
  return {
    heroBgImageUrl:
      typeof s.heroBgImageUrl === 'string'
        ? s.heroBgImageUrl.trim().slice(0, 400000)
        : d.heroBgImageUrl,
    heroBgColor: sanitizeDocColor(s.heroBgColor, d.heroBgColor),
    heroOverlayOpacity: clampNum(s.heroOverlayOpacity, d.heroOverlayOpacity, 0, 95),
    heroShowBrandLockup: s.heroShowBrandLockup !== false,
    heroHeading: clampStr(s.heroHeading, d.heroHeading, 140),
    heroSubtitle: clampStr(s.heroSubtitle, d.heroSubtitle, 320),
    heroTextAlign: s.heroTextAlign === 'center' ? 'center' : 'left',
    pageBgColor: optionalColor(s.pageBgColor),
    filterBarBgColor: optionalColor(s.filterBarBgColor),
    accentColor: sanitizeDocColor(s.accentColor, d.accentColor),
    showCategoryFilters: s.showCategoryFilters !== false,
    showSearchBar: s.showSearchBar !== false,
    searchPlaceholder: clampStr(s.searchPlaceholder, d.searchPlaceholder, 80),
    gridColumns: ([2, 3, 4].includes(Number(s.gridColumns)) ? Number(s.gridColumns) : 4) as
      | 2
      | 3
      | 4,
    emptyStateText: clampStr(s.emptyStateText, d.emptyStateText, 180),
    showNewsletter: s.showNewsletter !== false,
    newsletterHeading: clampStr(s.newsletterHeading, d.newsletterHeading, 120),
    newsletterSubtitle: clampStr(s.newsletterSubtitle, d.newsletterSubtitle, 200),
    newsletterPlaceholder: clampStr(s.newsletterPlaceholder, d.newsletterPlaceholder, 80),
    newsletterButtonText: clampStr(s.newsletterButtonText, d.newsletterButtonText, 50),
    newsletterButtonColor: sanitizeDocColor(s.newsletterButtonColor, d.newsletterButtonColor),
    newsletterBgColor: sanitizeDocColor(s.newsletterBgColor, d.newsletterBgColor),
    newsletterConsentText: clampStr(s.newsletterConsentText, d.newsletterConsentText, 160),
  };
}

export function createEmptyDocumentSection(
  heading = 'Agreements',
  subtitle = 'Read our official documents and agreements. Click a document to open or download.'
): DocumentSectionConfig {
  return {
    id: makeDocId('dsec'),
    heading,
    subtitle,
    enabled: true,
    defaultView: 'grid',
    columns: 4,
    accentColor: '#D4AF37',
    iconBgColor: '#FEE2E2',
    iconColor: '#B91C1C',
    categoryColor: '#B8860B',
    showCategoryFilter: false,
    showOpenButton: true,
    showDownloadButton: true,
    openButtonLabel: 'Open',
    downloadButtonLabel: 'Download',
    items: [],
  };
}

export function getDefaultContactDocumentSections(): DocumentSectionConfig[] {
  return [
    {
      id: 'contact_agreements',
      heading: 'Agreements',
      subtitle: 'Read our course and faculty agreements. Click a document to open or download.',
      enabled: true,
      defaultView: 'grid',
      columns: 4,
      accentColor: '#D4AF37',
      iconBgColor: '#FEE2E2',
      iconColor: '#B91C1C',
      categoryColor: '#B8860B',
      showCategoryFilter: false,
      showOpenButton: true,
      showDownloadButton: true,
      openButtonLabel: 'Open',
      downloadButtonLabel: 'Download',
      items: [],
    },
  ];
}

export function resolveDocumentSections(
  raw: unknown,
  fallback: DocumentSectionConfig[] = []
): DocumentSectionConfig[] {
  if (!Array.isArray(raw)) return fallback;
  return raw
    .filter((sec): sec is DocumentSectionConfig => Boolean(sec && typeof sec === 'object'))
    .slice(0, 12)
    .map((sec, sIdx) => {
      const items: DocumentCardItem[] = Array.isArray(sec.items)
        ? sec.items
            .filter((it): it is DocumentCardItem => Boolean(it && typeof it === 'object'))
            .slice(0, 40)
            .map((it, iIdx) => {
              const mode: 'view_only' | 'view_download' =
                it.accessMode === 'view_only' || it.downloadable === false
                  ? 'view_only'
                  : 'view_download';
              const sizeNum = Number(it.fileSizeBytes);
              return {
                id: clampStr(it.id, `doc_${sIdx}_${iIdx}`, 64) || `doc_${sIdx}_${iIdx}`,
                title: clampStr(it.title, 'Untitled Document', 180).trim() || 'Untitled Document',
                category: clampStr(it.category, '', 60).trim(),
                subtitle: clampStr(it.subtitle, '', 140).trim(),
                description: clampStr(it.description, '', 400).trim(),
                fileUrl: clampStr(it.fileUrl, '', 400000).trim(),
                fileName: clampStr(it.fileName, '', 180).trim(),
                fileType: clampStr(it.fileType, inferFileType(it.fileName || it.fileUrl), 16)
                  .trim()
                  .toUpperCase(),
                ...(Number.isFinite(sizeNum) && sizeNum > 0
                  ? { fileSizeBytes: Math.round(sizeNum) }
                  : {}),
                ...(typeof it.uploadedAt === 'string' && it.uploadedAt.trim()
                  ? { uploadedAt: it.uploadedAt.trim().slice(0, 64) }
                  : {}),
                ...(typeof it.storagePath === 'string' && it.storagePath.trim()
                  ? { storagePath: it.storagePath.trim().slice(0, 300) }
                  : {}),
                accessMode: mode,
                downloadable: mode === 'view_download',
                enabled: it.enabled !== false,
              };
            })
        : [];
      return {
        id: clampStr(sec.id, `dsec_${sIdx}`, 64) || `dsec_${sIdx}`,
        heading: clampStr(sec.heading, 'Documents', 140).trim() || 'Documents',
        subtitle: clampStr(sec.subtitle, '', 300).trim(),
        enabled: sec.enabled !== false,
        defaultView: sec.defaultView === 'list' ? 'list' : 'grid',
        columns: ([2, 3, 4].includes(Number(sec.columns)) ? Number(sec.columns) : 4) as 2 | 3 | 4,
        accentColor: sanitizeDocColor(sec.accentColor, '#D4AF37'),
        iconBgColor: sanitizeDocColor(sec.iconBgColor, '#FEE2E2'),
        iconColor: sanitizeDocColor(sec.iconColor, '#B91C1C'),
        categoryColor: sanitizeDocColor(sec.categoryColor, '#B8860B'),
        showCategoryFilter: Boolean(sec.showCategoryFilter),
        showOpenButton: sec.showOpenButton !== false,
        showDownloadButton: sec.showDownloadButton !== false,
        openButtonLabel: clampStr(sec.openButtonLabel, 'View', 40) || 'View',
        downloadButtonLabel: clampStr(sec.downloadButtonLabel, 'Download', 40) || 'Download',
        items,
      };
    });
}

export function getLegacyDocumentSectionsFromSettings(
  settings?: Partial<
    Pick<
      WebsiteSettings,
      | 'contactDocumentSections'
      | 'tutorialDocumentSections'
      | 'allCoursesDocuments'
      | 'courseAgreementTitle'
      | 'courseAgreementUrl'
    >
  > | null
): DocumentSectionConfig[] {
  if (!settings) return [];
  const merged: DocumentSectionConfig[] = [];
  const contactSecs = resolveDocumentSections(settings.contactDocumentSections, []);
  const tutorialSecs = resolveDocumentSections(settings.tutorialDocumentSections, []);

  for (const sec of [...contactSecs, ...tutorialSecs]) {
    if ((sec.items || []).length > 0) {
      merged.push(sec);
    }
  }

  const courseItems: DocumentCardItem[] = [];
  if (settings.courseAgreementUrl && settings.courseAgreementUrl.trim()) {
    courseItems.push({
      id: 'legacy_course_agreement',
      title: settings.courseAgreementTitle?.trim() || 'Official Agreement Copy',
      category: 'AGREEMENTS',
      subtitle: 'Agreement · PDF',
      description: 'Standard student enrollment and academy agreement copy.',
      fileUrl: settings.courseAgreementUrl.trim(),
      fileType: inferFileType(settings.courseAgreementUrl),
      downloadable: true,
      enabled: true,
    });
  }
  for (const d of settings.allCoursesDocuments || []) {
    if (d && d.enabled !== false && d.fileUrl?.trim()) {
      courseItems.push({
        id: d.id || makeDocId('doc'),
        title: d.title || 'Document',
        category:
          d.docType === 'agreement'
            ? 'AGREEMENTS'
            : d.docType === 'study_material'
            ? 'STUDY MATERIALS'
            : 'DOCUMENTS',
        subtitle: d.fileType ? d.fileType.toUpperCase() : 'PDF',
        description: d.description || '',
        fileUrl: d.fileUrl.trim(),
        fileType: d.fileType || inferFileType(d.fileUrl),
        downloadable: true,
        enabled: true,
      });
    }
  }

  if (courseItems.length > 0) {
    merged.push({
      id: 'legacy_agreements_materials',
      heading: 'Study Materials & Agreements',
      subtitle: 'Official PDFs, agreements, and shared learning documents.',
      enabled: true,
      defaultView: 'grid',
      columns: 4,
      accentColor: '#D4AF37',
      iconBgColor: '#FEE2E2',
      iconColor: '#B91C1C',
      categoryColor: '#B8860B',
      showCategoryFilter: true,
      showOpenButton: true,
      showDownloadButton: true,
      openButtonLabel: 'View',
      downloadButtonLabel: 'Download',
      items: courseItems,
    });
  }

  return merged;
}

export function getEffectiveCategoriesDocumentSections(
  settings?: Partial<
    Pick<
      WebsiteSettings,
      | 'categoriesDocumentSections'
      | 'contactDocumentSections'
      | 'tutorialDocumentSections'
      | 'allCoursesDocuments'
      | 'courseAgreementTitle'
      | 'courseAgreementUrl'
    >
  > | null
): DocumentSectionConfig[] {
  if (!settings) return [];
  if (Array.isArray(settings.categoriesDocumentSections)) {
    return resolveDocumentSections(settings.categoriesDocumentSections, []);
  }
  return getLegacyDocumentSectionsFromSettings(settings);
}
