import type {
  HeroBackgroundConfig,
  HeroShowcaseCardConfig,
  HeroShowcaseSlide,
  ImageFitMode,
  ShowcaseAspectRatio,
  ShowcaseCardItem,
  ShowcaseImageFormat,
  ShowcaseManagerConfig,
  ShowcaseSectionConfig,
  WebsiteSettings,
} from '../types/academy';
import {
  sanitizeCssBorderStyle,
  sanitizeCssSegmentKey,
  sanitizeSafeImageSrc,
  sanitizeSafeStyleText,
} from './safeUrl';

export const DEFAULT_ALLOWED_FORMATS: ShowcaseImageFormat[] = ['jpg', 'jpeg', 'png', 'webp'];

export const ASPECT_RATIO_OPTIONS: Array<{
  value: ShowcaseAspectRatio;
  label: string;
  numeric: number | null;
  css: string | null;
}> = [
  { value: 'auto', label: 'Auto (Natural)', numeric: null, css: null },
  { value: '16/9', label: '16:9 (Widescreen)', numeric: 16 / 9, css: '16 / 9' },
  { value: '16/10', label: '16:10 (Course Card)', numeric: 16 / 10, css: '16 / 10' },
  { value: '3/2', label: '3:2 (Classic)', numeric: 3 / 2, css: '3 / 2' },
  { value: '4/3', label: '4:3 (Showcase)', numeric: 4 / 3, css: '4 / 3' },
  { value: '8/3', label: '8:3 (Banner)', numeric: 8 / 3, css: '8 / 3' },
  { value: '1/1', label: '1:1 (Square)', numeric: 1, css: '1 / 1' },
  { value: '3/4', label: '3:4 (Portrait)', numeric: 3 / 4, css: '3 / 4' },
  { value: '9/16', label: '9:16 (Vertical)', numeric: 9 / 16, css: '9 / 16' },
];

export const IMAGE_POSITION_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'center center', label: 'Center' },
  { value: 'center top', label: 'Top Center' },
  { value: 'center bottom', label: 'Bottom Center' },
  { value: 'left center', label: 'Left Center' },
  { value: 'right center', label: 'Right Center' },
  { value: 'left top', label: 'Top Left' },
  { value: 'right top', label: 'Top Right' },
];

const GRAD_DIR_CSS: Record<string, string> = {
  'to-br': '135deg',
  'to-r': '90deg',
  'to-b': '180deg',
  'to-tr': '45deg',
};

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

export function formatRatioFromDimensions(width: number, height: number): string {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return 'Auto';
  }
  const w = Math.round(width);
  const h = Math.round(height);
  const divisor = gcd(w, h);
  const rw = w / divisor;
  const rh = h / divisor;
  if (rw <= 24 && rh <= 24) return `${rw}:${rh}`;
  const decimal = w / h;
  const presets: Array<[string, number]> = [
    ['16:9', 16 / 9],
    ['16:10', 16 / 10],
    ['3:2', 3 / 2],
    ['4:3', 4 / 3],
    ['8:3', 8 / 3],
    ['1:1', 1],
    ['3:4', 3 / 4],
    ['9:16', 9 / 16],
  ];
  for (const [label, val] of presets) {
    if (Math.abs(decimal - val) < 0.04) return label;
  }
  return `${decimal.toFixed(2)}:1`;
}

export function parseAspectRatioNumeric(ratio?: ShowcaseAspectRatio): number | null {
  if (!ratio || ratio === 'auto') return null;
  const found = ASPECT_RATIO_OPTIONS.find((o) => o.value === ratio);
  return found ? found.numeric : null;
}

export function aspectRatioToCss(ratio?: ShowcaseAspectRatio): string | null {
  if (!ratio || ratio === 'auto') return null;
  const found = ASPECT_RATIO_OPTIONS.find((o) => o.value === ratio);
  return found ? found.css : null;
}

export function computeHeightForAspectRatio(
  widthPx: number,
  ratio: ShowcaseAspectRatio,
  fallbackHeightPx: number
): number {
  const num = parseAspectRatioNumeric(ratio);
  if (!num || !Number.isFinite(widthPx) || widthPx <= 0) {
    return Math.max(80, Math.round(fallbackHeightPx));
  }
  return Math.max(80, Math.round(widthPx / num));
}

export interface RecommendedImageSpec {
  cardWidthPx: number;
  cardHeightPx: number;
  recommendedWidthPx: number;
  recommendedHeightPx: number;
  aspectRatioLabel: string;
  aspectRatioNumeric: number;
  recommendedFormat: string;
  supportedFormatsLabel: string;
  maxUploadSizeMb: number;
  displayMode: ImageFitMode;
}

/**
 * Dynamically calculates recommended upload dimensions (2× retina) from configured card size.
 */
export function calculateRecommendedImageSpec(
  section: ShowcaseSectionConfig,
  card?: ShowcaseCardItem
): RecommendedImageSpec {
  const cardWidthPx = Math.max(
    60,
    Math.round(Number(card?.cardWidthPx || section.cardWidthPx || 400))
  );
  const ratio = card?.aspectRatio || section.aspectRatio || 'auto';
  const rawHeight = Math.max(
    60,
    Math.round(Number(card?.cardHeightPx || section.cardHeightPx || 300))
  );
  const cardHeightPx =
    ratio !== 'auto'
      ? computeHeightForAspectRatio(cardWidthPx, ratio, rawHeight)
      : rawHeight;

  const recommendedWidthPx = cardWidthPx * 2;
  const recommendedHeightPx = cardHeightPx * 2;
  const aspectRatioLabel =
    ratio !== 'auto'
      ? ratio.replace('/', ':')
      : formatRatioFromDimensions(recommendedWidthPx, recommendedHeightPx);
  const aspectRatioNumeric = cardWidthPx / cardHeightPx;
  const formats =
    Array.isArray(section.allowedFormats) && section.allowedFormats.length > 0
      ? section.allowedFormats
      : DEFAULT_ALLOWED_FORMATS;

  return {
    cardWidthPx,
    cardHeightPx,
    recommendedWidthPx,
    recommendedHeightPx,
    aspectRatioLabel,
    aspectRatioNumeric,
    recommendedFormat: 'WebP',
    supportedFormatsLabel: formats.map((f) => f.toUpperCase()).join(', '),
    maxUploadSizeMb: Math.max(1, Math.min(20, Number(section.maxUploadSizeMb || 5))),
    displayMode: card?.imageFit || section.imageFit || 'cover',
  };
}

export type ImageQualityStatus = 'missing' | 'optimal' | 'low_resolution' | 'ratio_mismatch' | 'good';

export interface ImageDimensionComparison {
  status: ImageQualityStatus;
  label: string;
  message: string;
  actualRatioLabel: string;
  widthPercent: number;
  heightPercent: number;
}

export function compareImageToSpec(
  actualWidth: number | undefined,
  actualHeight: number | undefined,
  spec: RecommendedImageSpec
): ImageDimensionComparison {
  if (!actualWidth || !actualHeight || actualWidth <= 0 || actualHeight <= 0) {
    return {
      status: 'missing',
      label: 'No dimensions',
      message: `Recommended ${spec.recommendedWidthPx} × ${spec.recommendedHeightPx} px (${spec.aspectRatioLabel}).`,
      actualRatioLabel: '—',
      widthPercent: 0,
      heightPercent: 0,
    };
  }

  const actualRatio = actualWidth / actualHeight;
  const actualRatioLabel = formatRatioFromDimensions(actualWidth, actualHeight);
  const widthPercent = Math.round((actualWidth / spec.recommendedWidthPx) * 100);
  const heightPercent = Math.round((actualHeight / spec.recommendedHeightPx) * 100);
  const ratioDiff = Math.abs(actualRatio - spec.aspectRatioNumeric) / spec.aspectRatioNumeric;

  if (actualWidth < spec.cardWidthPx || actualHeight < spec.cardHeightPx) {
    return {
      status: 'low_resolution',
      label: 'Low resolution',
      message: `Image (${actualWidth}×${actualHeight}px) is smaller than the rendered card (${spec.cardWidthPx}×${spec.cardHeightPx}px) and may appear blurry. Upload at least ${spec.recommendedWidthPx}×${spec.recommendedHeightPx}px.`,
      actualRatioLabel,
      widthPercent,
      heightPercent,
    };
  }

  if (ratioDiff > 0.22 && spec.displayMode === 'cover') {
    return {
      status: 'ratio_mismatch',
      label: 'Ratio mismatch',
      message: `Image ratio is ${actualRatioLabel}, configured card is ${spec.aspectRatioLabel}. Edges may crop in Cover mode — use Reposition/Crop or switch to Contain/Auto.`,
      actualRatioLabel,
      widthPercent,
      heightPercent,
    };
  }

  if (actualWidth < spec.recommendedWidthPx * 0.85 || actualHeight < spec.recommendedHeightPx * 0.85) {
    return {
      status: 'good',
      label: 'Acceptable (1×)',
      message: `Suitable for standard displays. For sharp 2× retina screens, use ${spec.recommendedWidthPx}×${spec.recommendedHeightPx}px.`,
      actualRatioLabel,
      widthPercent,
      heightPercent,
    };
  }

  return {
    status: 'optimal',
    label: 'Optimal (2×)',
    message: `Matches recommended resolution and aspect ratio cleanly.`,
    actualRatioLabel,
    widthPercent,
    heightPercent,
  };
}

export function formatBytesCompact(bytes?: number): string {
  if (!bytes || !Number.isFinite(bytes) || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function estimateDataUrlBytes(url?: string): number | undefined {
  if (!url || !url.startsWith('data:')) return undefined;
  const commaIdx = url.indexOf(',');
  if (commaIdx === -1) return undefined;
  const meta = url.slice(0, commaIdx);
  const body = url.slice(commaIdx + 1);
  if (meta.includes(';base64')) {
    const padding = body.endsWith('==') ? 2 : body.endsWith('=') ? 1 : 0;
    return Math.max(0, Math.floor((body.length * 3) / 4) - padding);
  }
  return body.length;
}

export function detectFormatFromUrl(url?: string): string {
  if (!url) return '—';
  if (url.startsWith('data:image/')) {
    const m = url.match(/^data:image\/([a-zA-Z0-9+]+);/);
    return m ? m[1].toUpperCase().replace('JPEG', 'JPG') : 'IMG';
  }
  const clean = url.split('?')[0].split('#')[0];
  const ext = clean.split('.').pop()?.toLowerCase();
  if (ext && ['jpg', 'jpeg', 'png', 'webp', 'gif', 'svg', 'avif'].includes(ext)) {
    return ext.toUpperCase();
  }
  return 'IMG';
}

export interface InspectedImageMeta {
  width: number;
  height: number;
  bytes?: number;
  format: string;
  aspectRatioLabel: string;
}

export function validateImageFile(
  file: File,
  maxUploadSizeMb: number,
  allowedFormats: ShowcaseImageFormat[] = DEFAULT_ALLOWED_FORMATS
): string | null {
  const maxBytes = Math.max(1, maxUploadSizeMb) * 1024 * 1024;
  if (file.size > maxBytes) {
    return `File size (${formatBytesCompact(file.size)}) exceeds the ${maxUploadSizeMb} MB limit.`;
  }

  const ext = (file.name.split('.').pop() || '').toLowerCase();
  const mime = (file.type || '').toLowerCase();
  const allowedMimes = new Set<string>();
  allowedFormats.forEach((fmt) => {
    if (fmt === 'jpg' || fmt === 'jpeg') allowedMimes.add('image/jpeg');
    if (fmt === 'png') allowedMimes.add('image/png');
    if (fmt === 'webp') allowedMimes.add('image/webp');
  });

  const mimeOk = mime ? allowedMimes.has(mime) : false;
  const extOk = (allowedFormats as string[]).includes(ext);
  if (!mimeOk && !extOk) {
    return `Unsupported file format. Allowed formats: ${allowedFormats
      .map((f) => f.toUpperCase())
      .join(', ')}.`;
  }
  return null;
}

export function inspectImageFile(file: File): Promise<InspectedImageMeta> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const width = img.naturalWidth || img.width;
      const height = img.naturalHeight || img.height;
      URL.revokeObjectURL(objectUrl);
      const ext = (file.name.split('.').pop() || '').toUpperCase();
      resolve({
        width,
        height,
        bytes: file.size,
        format: ext || (file.type.split('/')[1] || 'IMG').toUpperCase(),
        aspectRatioLabel: formatRatioFromDimensions(width, height),
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not read image dimensions. Ensure the file is not corrupted.'));
    };
    img.src = objectUrl;
  });
}

export function inspectImageUrl(url: string): Promise<InspectedImageMeta | null> {
  const trimmed = (url || '').trim();
  if (!trimmed) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.referrerPolicy = 'no-referrer';
    img.onload = () => {
      const width = img.naturalWidth || img.width;
      const height = img.naturalHeight || img.height;
      resolve({
        width,
        height,
        bytes: estimateDataUrlBytes(trimmed),
        format: detectFormatFromUrl(trimmed),
        aspectRatioLabel: formatRatioFromDimensions(width, height),
      });
    };
    img.onerror = () => resolve(null);
    img.src = trimmed;
  });
}

/**
 * Crops, zooms, repositions, and resizes an image file on canvas without distortion.
 * Preserves aspect ratio strictly inside the target output box.
 */
export async function cropAndResizeImageToFile(
  file: File,
  options: {
    targetWidthPx: number;
    targetHeightPx: number;
    fit: ImageFitMode;
    focalX: number; // 0..100
    focalY: number; // 0..100
    zoom: number; // 1..3
    outputFormat?: 'image/webp' | 'image/jpeg' | 'image/png';
    quality?: number;
  }
): Promise<File> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Unable to load image for cropping.'));
      el.src = objectUrl;
    });

    const natW = img.naturalWidth || img.width;
    const natH = img.naturalHeight || img.height;
    const zoom = Math.min(3, Math.max(1, options.zoom || 1));
    const focalX = Math.min(100, Math.max(0, options.focalX ?? 50)) / 100;
    const focalY = Math.min(100, Math.max(0, options.focalY ?? 50)) / 100;

    let outW = Math.max(64, Math.min(2400, Math.round(options.targetWidthPx)));
    let outH = Math.max(64, Math.min(2400, Math.round(options.targetHeightPx)));

    // Keep natural aspect ratio when fit === 'auto'
    if (options.fit === 'auto') {
      const scale = Math.min(1, outW / natW);
      outW = Math.max(64, Math.round(natW * scale));
      outH = Math.max(64, Math.round(natH * scale));
    }

    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas is not available in this browser.');

    const outputFormat = options.outputFormat || 'image/webp';
    const quality = options.quality ?? 0.88;

    ctx.clearRect(0, 0, outW, outH);

    if (options.fit === 'contain') {
      // Scale to fit completely inside canvas without cropping or distortion
      const scale = Math.min(outW / natW, outH / natH) * zoom;
      const drawW = natW * scale;
      const drawH = natH * scale;
      const dx = (outW - drawW) * focalX;
      const dy = (outH - drawH) * focalY;
      ctx.drawImage(img, dx, dy, drawW, drawH);
    } else if (options.fit === 'auto') {
      ctx.drawImage(img, 0, 0, outW, outH);
    } else {
      // Cover mode: compute exact source rectangle centered on focal point & zoom
      const targetRatio = outW / outH;
      const srcRatio = natW / natH;
      let cropW: number;
      let cropH: number;
      if (srcRatio > targetRatio) {
        cropH = natH / zoom;
        cropW = cropH * targetRatio;
      } else {
        cropW = natW / zoom;
        cropH = cropW / targetRatio;
      }
      cropW = Math.min(natW, cropW);
      cropH = Math.min(natH, cropH);
      const sx = Math.max(0, Math.min(natW - cropW, natW * focalX - cropW / 2));
      const sy = Math.max(0, Math.min(natH - cropH, natH * focalY - cropH / 2));
      ctx.drawImage(img, sx, sy, cropW, cropH, 0, 0, outW, outH);
    }

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => {
          if (b) resolve(b);
          else reject(new Error('Failed to export processed image.'));
        },
        outputFormat,
        quality
      );
    });

    const ext =
      outputFormat === 'image/png' ? 'png' : outputFormat === 'image/jpeg' ? 'jpg' : 'webp';
    const baseName = (file.name || 'showcase').replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_');
    return new File([blob], `${baseName}_${outW}x${outH}.${ext}`, { type: outputFormat });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function isSafeCssColor(color?: string): string | null {
  if (typeof color !== 'string') return null;
  const trimmed = color.trim();
  if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(trimmed)) return trimmed;
  if (/^transparent$/i.test(trimmed)) return 'transparent';
  return null;
}

export function isSafeImageUrl(url?: string): string | null {
  const safe = sanitizeSafeImageSrc(url);
  return safe || null;
}

export function buildDefaultShowcaseSections(
  settings: Omit<WebsiteSettings, 'updatedAt'>
): Record<string, ShowcaseSectionConfig> {
  const heroCard = settings.heroCard || {};
  const heroBg = settings.heroBackground || {};

  const heroCards: ShowcaseCardItem[] = [];
  if (heroCard.imageUrl || heroCard.captionBadge || heroCard.captionTitle) {
    heroCards.push({
      id: 'hero-primary',
      sectionId: 'hero_showcase',
      name: 'Primary Hero Slide',
      enabled: true,
      order: 0,
      imageUrl: heroCard.imageUrl || '',
      imageAlt: heroCard.imageAlt || "Learners studying at Professional's Academy",
      captionBadge: heroCard.captionBadge || '',
      captionTitle: heroCard.captionTitle || '',
      objectPosition: 'center center',
      imageFit: heroCard.imageFit || 'cover',
    });
  }
  (heroCard.slides || []).forEach((s: HeroShowcaseSlide, idx: number) => {
    heroCards.push({
      id: s.id || `hero-slide-${idx + 2}`,
      sectionId: 'hero_showcase',
      name: `Hero Slide ${idx + 2}`,
      enabled: true,
      order: idx + 1,
      imageUrl: s.imageUrl || '',
      imageAlt: s.imageAlt || '',
      captionBadge: s.captionBadge || '',
      captionTitle: s.captionTitle || '',
      objectPosition: 'center center',
      imageFit: heroCard.imageFit || 'cover',
    });
  });

  const baseHeroRatio: ShowcaseAspectRatio =
    (heroCard.aspectRatio as ShowcaseAspectRatio) || '4/3';

  return {
    hero_showcase: {
      id: 'hero_showcase',
      name: 'Homepage Hero Banner',
      description: 'Main hero banner background & right-side showcase card carousel.',
      segmentKey: 'hero',
      enabled: heroCard.enabled !== false,
      responsiveAutoSize: true,
      cardWidthPx: 640,
      cardHeightPx: 480,
      minHeightPx: heroCard.minHeightPx ?? 440,
      maxWidthPx: 1440,
      aspectRatio: baseHeroRatio === 'auto' ? '4/3' : baseHeroRatio,
      paddingX: 24,
      paddingY: 56,
      marginTop: 0,
      marginBottom: 0,
      borderRadiusPx: 16,
      borderWidthPx: 1,
      borderColor: heroCard.borderColor || '#F59E0B',
      borderStyle: 'solid',
      backgroundType: heroBg.imageUrl
        ? 'image'
        : heroBg.backgroundType === 'gradient'
        ? 'gradient'
        : 'solid',
      backgroundColor: heroBg.backgroundColor || '#0B1120',
      gradientFrom: heroBg.gradientFrom || '#0B1120',
      gradientTo: heroBg.gradientTo || '#1E293B',
      gradientDirection: 'to-br',
      backgroundImageUrl: heroBg.imageUrl || '',
      backgroundOpacity: heroBg.imageOpacity ?? 20,
      overlayOpacity: heroBg.overlayOpacity ?? 85,
      imagePosition: 'center center',
      imageFit: heroCard.imageFit || 'cover',
      cardsPerRowDesktop: 1,
      cardsPerRowTablet: 1,
      cardsPerRowMobile: 1,
      gapPx: 24,
      tablet: { paddingY: 44, cardsPerRow: 1 },
      mobile: { paddingY: 36, paddingX: 16, cardsPerRow: 1, minHeightPx: 260 },
      maxUploadSizeMb: 8,
      allowedFormats: [...DEFAULT_ALLOWED_FORMATS],
      cards: heroCards,
    },
    promo_cta: {
      id: 'promo_cta',
      name: 'Promotional CTA Banner',
      description: 'Bottom call-to-action highlighted banner above the footer.',
      segmentKey: 'cta',
      enabled: true,
      responsiveAutoSize: true,
      cardWidthPx: 800,
      cardHeightPx: 300,
      minHeightPx: 280,
      aspectRatio: '8/3',
      paddingX: 24,
      paddingY: 72,
      marginTop: 0,
      marginBottom: 0,
      borderRadiusPx: 0,
      borderWidthPx: 1,
      borderColor: '#1E293B',
      borderStyle: 'solid',
      backgroundType: 'image',
      backgroundColor: '#0B1120',
      gradientFrom: '#0B1120',
      gradientTo: '#1D4ED8',
      gradientDirection: 'to-r',
      backgroundImageUrl: '',
      backgroundOpacity: 20,
      overlayOpacity: 75,
      imagePosition: 'center center',
      imageFit: 'cover',
      cardsPerRowDesktop: 1,
      cardsPerRowTablet: 1,
      cardsPerRowMobile: 1,
      gapPx: 16,
      tablet: { paddingY: 56 },
      mobile: { paddingY: 44, paddingX: 16 },
      maxUploadSizeMb: 8,
      allowedFormats: [...DEFAULT_ALLOWED_FORMATS],
      eyebrowText: '',
      headingText: 'Ready to Start Learning?',
      subtitleText: `Join learners advancing their academic and professional goals with ${settings.siteName}.`,
      ctaText: 'Get Started',
      ctaLink: '/courses',
      cards: [],
    },
    custom_promo: {
      id: 'custom_promo',
      name: 'Highlighted Promotional Section',
      description: 'Optional full-width showcase banner rendered on the homepage when enabled.',
      segmentKey: 'promo',
      enabled: false,
      responsiveAutoSize: true,
      cardWidthPx: 800,
      cardHeightPx: 300,
      minHeightPx: 220,
      aspectRatio: '8/3',
      paddingX: 32,
      paddingY: 48,
      marginTop: 24,
      marginBottom: 24,
      borderRadiusPx: 20,
      borderWidthPx: 1,
      borderColor: '#E2E8F0',
      borderStyle: 'solid',
      backgroundType: 'gradient',
      backgroundColor: '#0B1F3A',
      gradientFrom: '#0B1F3A',
      gradientTo: '#1D4ED8',
      gradientDirection: 'to-r',
      backgroundImageUrl: '',
      backgroundOpacity: 35,
      overlayOpacity: 50,
      imagePosition: 'center center',
      imageFit: 'cover',
      cardsPerRowDesktop: 3,
      cardsPerRowTablet: 2,
      cardsPerRowMobile: 1,
      gapPx: 20,
      tablet: { cardsPerRow: 2, paddingX: 24, paddingY: 36 },
      mobile: { cardsPerRow: 1, paddingX: 16, paddingY: 28 },
      maxUploadSizeMb: 8,
      allowedFormats: [...DEFAULT_ALLOWED_FORMATS],
      eyebrowText: 'Featured Highlight',
      headingText: 'Special Cohort Admissions Open',
      subtitleText: 'Explore curated pathways, mentor sessions, and certification scholarships.',
      ctaText: 'Explore Programs',
      ctaLink: '/courses',
      cards: [],
    },
    courses: {
      id: 'courses',
      name: 'Course Showcase Cards',
      description: 'Controls card image ratio, grid columns, spacing, and fit for Featured Courses.',
      segmentKey: 'courses',
      enabled: true,
      responsiveAutoSize: true,
      cardWidthPx: 380,
      cardHeightPx: 238,
      aspectRatio: '16/10',
      paddingX: 24,
      paddingY: 64,
      marginTop: 0,
      marginBottom: 0,
      borderRadiusPx: 16,
      borderWidthPx: 0,
      borderColor: '#E2E8F0',
      borderStyle: 'none',
      backgroundType: 'none',
      backgroundColor: '#FFFFFF',
      gradientFrom: '#FFFFFF',
      gradientTo: '#F8FAFC',
      gradientDirection: 'to-b',
      backgroundImageUrl: '',
      backgroundOpacity: 100,
      overlayOpacity: 0,
      imagePosition: 'center center',
      imageFit: 'cover',
      cardsPerRowDesktop: 3,
      cardsPerRowTablet: 2,
      cardsPerRowMobile: 1,
      gapPx: 24,
      tablet: { cardsPerRow: 2, gapPx: 20 },
      mobile: { cardsPerRow: 1, gapPx: 16, paddingY: 44 },
      maxUploadSizeMb: 5,
      allowedFormats: [...DEFAULT_ALLOWED_FORMATS],
      cards: [],
    },
    bundles: {
      id: 'bundles',
      name: 'Course Bundle Cards',
      description: 'Controls layout, spacing, and thumbnail sizing for multi-course bundles.',
      segmentKey: 'bundles',
      enabled: true,
      responsiveAutoSize: true,
      cardWidthPx: 380,
      cardHeightPx: 285,
      aspectRatio: '4/3',
      paddingX: 24,
      paddingY: 48,
      marginTop: 0,
      marginBottom: 0,
      borderRadiusPx: 16,
      borderWidthPx: 0,
      borderColor: '#E2E8F0',
      borderStyle: 'none',
      backgroundType: 'none',
      backgroundColor: '#FFFFFF',
      gradientFrom: '#FFFFFF',
      gradientTo: '#F8FAFC',
      gradientDirection: 'to-b',
      backgroundImageUrl: '',
      backgroundOpacity: 100,
      overlayOpacity: 0,
      imagePosition: 'center center',
      imageFit: 'cover',
      cardsPerRowDesktop: 3,
      cardsPerRowTablet: 2,
      cardsPerRowMobile: 1,
      gapPx: 24,
      tablet: { cardsPerRow: 2, gapPx: 20 },
      mobile: { cardsPerRow: 1, gapPx: 16 },
      maxUploadSizeMb: 5,
      allowedFormats: [...DEFAULT_ALLOWED_FORMATS],
      cards: [],
    },
    tutorials: {
      id: 'tutorials',
      name: 'Video Tutorial Showcase',
      description: 'Controls thumbnail ratio, cards per row, and dark showcase background styling.',
      segmentKey: 'tutorials',
      enabled: true,
      responsiveAutoSize: true,
      cardWidthPx: 320,
      cardHeightPx: 180,
      aspectRatio: '16/9',
      paddingX: 24,
      paddingY: 72,
      marginTop: 0,
      marginBottom: 0,
      borderRadiusPx: 16,
      borderWidthPx: 0,
      borderColor: '#1E293B',
      borderStyle: 'none',
      backgroundType: 'solid',
      backgroundColor: '#0B1120',
      gradientFrom: '#0B1120',
      gradientTo: '#1E293B',
      gradientDirection: 'to-br',
      backgroundImageUrl: '',
      backgroundOpacity: 20,
      overlayOpacity: 60,
      imagePosition: 'center center',
      imageFit: 'cover',
      cardsPerRowDesktop: 4,
      cardsPerRowTablet: 2,
      cardsPerRowMobile: 1,
      gapPx: 20,
      tablet: { cardsPerRow: 2, gapPx: 16 },
      mobile: { cardsPerRow: 1, gapPx: 16, paddingY: 48 },
      maxUploadSizeMb: 5,
      allowedFormats: [...DEFAULT_ALLOWED_FORMATS],
      cards: [],
    },
    why_choose: {
      id: 'why_choose',
      name: 'Square Feature Cards',
      description: 'Why Choose Us highlight cards layout, spacing, and visual styling.',
      segmentKey: 'whyChoose',
      enabled: true,
      responsiveAutoSize: true,
      cardWidthPx: 300,
      cardHeightPx: 300,
      aspectRatio: '1/1',
      paddingX: 24,
      paddingY: 64,
      marginTop: 0,
      marginBottom: 0,
      borderRadiusPx: 12,
      borderWidthPx: 0,
      borderColor: '#E2E8F0',
      borderStyle: 'none',
      backgroundType: 'none',
      backgroundColor: '#F8FAFC',
      gradientFrom: '#F8FAFC',
      gradientTo: '#EEF2F6',
      gradientDirection: 'to-b',
      backgroundImageUrl: '',
      backgroundOpacity: 100,
      overlayOpacity: 0,
      imagePosition: 'center center',
      imageFit: 'contain',
      cardsPerRowDesktop: 4,
      cardsPerRowTablet: 2,
      cardsPerRowMobile: 1,
      gapPx: 24,
      tablet: { cardsPerRow: 2, gapPx: 18 },
      mobile: { cardsPerRow: 1, gapPx: 16 },
      maxUploadSizeMb: 4,
      allowedFormats: [...DEFAULT_ALLOWED_FORMATS],
      cards: [],
    },
    partners: {
      id: 'partners',
      name: 'Our Partners Showcase',
      description: 'Partner logo cards section sizing, spacing, and visibility.',
      segmentKey: 'partners',
      enabled: settings.partnersSection?.enabled !== false,
      responsiveAutoSize: true,
      cardWidthPx: 240,
      cardHeightPx: 120,
      aspectRatio: '16/9',
      paddingX: 24,
      paddingY: 32,
      marginTop: 0,
      marginBottom: 48,
      borderRadiusPx: 12,
      borderWidthPx: 0,
      borderColor: '#E2E8F0',
      borderStyle: 'none',
      backgroundType: 'none',
      backgroundColor: '#FFFFFF',
      gradientFrom: '#FFFFFF',
      gradientTo: '#F8FAFC',
      gradientDirection: 'to-r',
      backgroundImageUrl: '',
      backgroundOpacity: 100,
      overlayOpacity: 0,
      imagePosition: 'center center',
      imageFit: 'contain',
      cardsPerRowDesktop: 4,
      cardsPerRowTablet: 3,
      cardsPerRowMobile: 2,
      gapPx: 16,
      maxUploadSizeMb: 4,
      allowedFormats: [...DEFAULT_ALLOWED_FORMATS],
      cards: [],
    },
    testimonials: {
      id: 'testimonials',
      name: 'Testimonial Cards',
      description: 'Learner outcomes cards grid and portrait photo sizing.',
      segmentKey: 'testimonials',
      enabled: true,
      responsiveAutoSize: true,
      cardWidthPx: 250,
      cardHeightPx: 250,
      aspectRatio: '1/1',
      paddingX: 24,
      paddingY: 48,
      marginTop: 0,
      marginBottom: 0,
      borderRadiusPx: 16,
      borderWidthPx: 0,
      borderColor: '#E2E8F0',
      borderStyle: 'none',
      backgroundType: 'none',
      backgroundColor: '#FFFFFF',
      gradientFrom: '#FFFFFF',
      gradientTo: '#F8FAFC',
      gradientDirection: 'to-b',
      backgroundImageUrl: '',
      backgroundOpacity: 100,
      overlayOpacity: 0,
      imagePosition: 'center top',
      imageFit: 'cover',
      cardsPerRowDesktop: 3,
      cardsPerRowTablet: 2,
      cardsPerRowMobile: 1,
      gapPx: 24,
      tablet: { cardsPerRow: 2, gapPx: 18 },
      mobile: { cardsPerRow: 1, gapPx: 16 },
      maxUploadSizeMb: 4,
      allowedFormats: [...DEFAULT_ALLOWED_FORMATS],
      cards: [],
    },
    instructors: {
      id: 'instructors',
      name: 'Instructor Profile Cards',
      description: 'Academic leadership and instructor portraits shown on the About page.',
      segmentKey: 'about',
      enabled: true,
      responsiveAutoSize: true,
      cardWidthPx: 300,
      cardHeightPx: 400,
      aspectRatio: '3/4',
      paddingX: 24,
      paddingY: 40,
      marginTop: 0,
      marginBottom: 0,
      borderRadiusPx: 16,
      borderWidthPx: 0,
      borderColor: '#E2E8F0',
      borderStyle: 'none',
      backgroundType: 'none',
      backgroundColor: '#FFFFFF',
      gradientFrom: '#FFFFFF',
      gradientTo: '#F8FAFC',
      gradientDirection: 'to-b',
      backgroundImageUrl: '',
      backgroundOpacity: 100,
      overlayOpacity: 0,
      imagePosition: 'center top',
      imageFit: 'cover',
      cardsPerRowDesktop: 3,
      cardsPerRowTablet: 2,
      cardsPerRowMobile: 1,
      gapPx: 24,
      tablet: { cardsPerRow: 2 },
      mobile: { cardsPerRow: 1 },
      maxUploadSizeMb: 5,
      allowedFormats: [...DEFAULT_ALLOWED_FORMATS],
      cards: [],
    },
  };
}

export const SHOWCASE_SECTION_ORDER: string[] = [
  'hero_showcase',
  'promo_cta',
  'custom_promo',
  'courses',
  'bundles',
  'tutorials',
  'why_choose',
  'partners',
  'testimonials',
  'instructors',
];

/**
 * Non-destructively merges saved Firestore showcaseConfig with defaults
 * without ever losing existing heroCard, heroBackground, or custom fields.
 */
export function resolveShowcaseConfig(
  settings: Omit<WebsiteSettings, 'updatedAt'>,
  override?: ShowcaseManagerConfig | null
): ShowcaseManagerConfig {
  const defaults = buildDefaultShowcaseSections(settings);
  const saved = override ?? settings.showcaseConfig;
  const mergedSections: Record<string, ShowcaseSectionConfig> = {};

  for (const key of SHOWCASE_SECTION_ORDER) {
    const def = defaults[key];
    const remote = saved?.sections?.[key];
    if (!remote) {
      mergedSections[key] = def;
    } else {
      mergedSections[key] = {
        ...def,
        ...remote,
        allowedFormats:
          Array.isArray(remote.allowedFormats) && remote.allowedFormats.length > 0
            ? remote.allowedFormats
            : def.allowedFormats,
        cards: Array.isArray(remote.cards)
          ? [...remote.cards].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
          : def.cards,
        tablet: { ...(def.tablet || {}), ...(remote.tablet || {}) },
        mobile: { ...(def.mobile || {}), ...(remote.mobile || {}) },
        desktop: { ...(def.desktop || {}), ...(remote.desktop || {}) },
      };
    }
  }

  // Preserve any extra custom sections saved in Firestore
  if (saved?.sections) {
    for (const [key, val] of Object.entries(saved.sections)) {
      if (!mergedSections[key] && val) {
        mergedSections[key] = val;
      }
    }
  }

  return {
    sections: mergedSections,
    draftSections: saved?.draftSections,
    lastPublishedAt: saved?.lastPublishedAt,
    lastDraftAt: saved?.lastDraftAt,
  };
}

/**
 * Derives updated heroCard & heroBackground patches when publishing hero_showcase
 * so HeroShowcaseCarousel & Homepage CMS remain completely synchronized.
 */
export function syncHeroFieldsFromShowcase(
  heroSection: ShowcaseSectionConfig,
  existingHeroCard?: HeroShowcaseCardConfig,
  existingHeroBg?: HeroBackgroundConfig
): { heroCard: HeroShowcaseCardConfig; heroBackground: HeroBackgroundConfig } {
  const enabledCards = [...(heroSection.cards || [])]
    .filter((c) => c.enabled !== false && (c.imageUrl || c.captionBadge || c.captionTitle))
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  const firstCard = enabledCards[0];
  const restSlides: HeroShowcaseSlide[] = enabledCards.slice(1).map((c, idx) => ({
    id: c.id || `slide-${idx + 2}`,
    imageUrl: c.imageUrl || '',
    imageAlt: c.imageAlt || c.name || '',
    captionBadge: c.captionBadge || '',
    captionTitle: c.captionTitle || '',
  }));

  const allowedHeroRatios = new Set(['auto', '4/3', '3/2', '16/10', '16/9', '1/1']);
  const mappedRatio = allowedHeroRatios.has(heroSection.aspectRatio)
    ? (heroSection.aspectRatio as HeroShowcaseCardConfig['aspectRatio'])
    : existingHeroCard?.aspectRatio || '4/3';

  const heroCard: HeroShowcaseCardConfig = {
    ...(existingHeroCard || {}),
    enabled: heroSection.enabled,
    aspectRatio: mappedRatio,
    minHeightPx: heroSection.minHeightPx ?? existingHeroCard?.minHeightPx ?? 440,
    imageFit: heroSection.imageFit || existingHeroCard?.imageFit || 'cover',
    borderColor: heroSection.borderColor || existingHeroCard?.borderColor || '#F59E0B',
    imageUrl: firstCard ? firstCard.imageUrl : existingHeroCard?.imageUrl || '',
    imageAlt: firstCard ? firstCard.imageAlt || firstCard.name : existingHeroCard?.imageAlt || '',
    captionBadge: firstCard ? firstCard.captionBadge || '' : existingHeroCard?.captionBadge || '',
    captionTitle: firstCard ? firstCard.captionTitle || '' : existingHeroCard?.captionTitle || '',
    slides: enabledCards.length > 0 ? restSlides : existingHeroCard?.slides || [],
  };

  const heroBackground: HeroBackgroundConfig = {
    ...(existingHeroBg || {}),
    backgroundType:
      heroSection.backgroundType === 'gradient'
        ? 'gradient'
        : heroSection.backgroundType === 'solid'
        ? 'solid'
        : existingHeroBg?.backgroundType || 'solid',
    backgroundColor: heroSection.backgroundColor || existingHeroBg?.backgroundColor || '#0B1120',
    gradientFrom: heroSection.gradientFrom || existingHeroBg?.gradientFrom || '#0B1120',
    gradientTo: heroSection.gradientTo || existingHeroBg?.gradientTo || '#1E293B',
    imageUrl:
      heroSection.backgroundType === 'image'
        ? heroSection.backgroundImageUrl || ''
        : existingHeroBg?.imageUrl || '',
    imageOpacity: heroSection.backgroundOpacity ?? existingHeroBg?.imageOpacity ?? 20,
    overlayOpacity: heroSection.overlayOpacity ?? existingHeroBg?.overlayOpacity ?? 85,
  };

  return { heroCard, heroBackground };
}

function clampNum(val: number | undefined, min: number, max: number): number | null {
  if (typeof val !== 'number' || !Number.isFinite(val)) return null;
  return Math.min(max, Math.max(min, Math.round(val)));
}

/**
 * Generates sanitized, overflow-safe responsive CSS targeting [data-design-section="<key>"]
 * and showcase cards/grids across desktop, tablet (<=1024px), and mobile (<=640px).
 */
export function buildShowcaseCss(showcase?: ShowcaseManagerConfig | null): string {
  if (!showcase || !showcase.sections) return '';
  const chunks: string[] = [];

  for (const section of Object.values(showcase.sections)) {
    const safeSegmentKey = sanitizeCssSegmentKey(section?.segmentKey);
    if (!section || !safeSegmentKey) continue;
    const sel = `[data-design-section="${safeSegmentKey}"]`;

    // Visibility control
    if (section.enabled === false) {
      // For hero_showcase we hide only the showcase card (handled by HomePage), not the whole hero text!
      if (section.id !== 'hero_showcase') {
        chunks.push(`${sel} { display: none !important; }`);
        continue;
      }
    }

    const baseRules: string[] = ['overflow-x: clip;'];
    const padX = clampNum(section.paddingX, 0, 160);
    const padY = clampNum(section.paddingY, 0, 200);
    const marT = clampNum(section.marginTop, 0, 160);
    const marB = clampNum(section.marginBottom, 0, 160);
    const minH = clampNum(section.minHeightPx, 0, 1200);
    const maxH = clampNum(section.maxHeightPx, 0, 1600);
    const maxW = clampNum(section.maxWidthPx, 240, 2400);
    const radius = clampNum(section.borderRadiusPx, 0, 64);
    const borderW = clampNum(section.borderWidthPx, 0, 12);
    const borderColor = isSafeCssColor(section.borderColor);
    const borderStyle = sanitizeCssBorderStyle(section.borderStyle);

    if (section.id !== 'hero_showcase' && section.id !== 'partners') {
      if (padY !== null && padY > 0) {
        baseRules.push(`padding-top: ${padY}px !important; padding-bottom: ${padY}px !important;`);
      }
      if (marT !== null && marT > 0) baseRules.push(`margin-top: ${marT}px !important;`);
      if (marB !== null && marB > 0) baseRules.push(`margin-bottom: ${marB}px !important;`);
      if (minH !== null && minH > 0) baseRules.push(`min-height: ${minH}px;`);
      if (maxH !== null && maxH > 0) baseRules.push(`max-height: ${maxH}px;`);
      if (!section.responsiveAutoSize && maxW !== null) {
        baseRules.push(`max-width: min(100%, ${maxW}px); margin-left: auto; margin-right: auto;`);
      }
      if (radius !== null && radius > 0 && section.id !== 'promo_cta') {
        baseRules.push(`border-radius: ${radius}px;`);
      }
      if (borderStyle && borderStyle !== 'none' && borderW !== null && borderW > 0 && borderColor) {
        baseRules.push(`border: ${borderW}px ${borderStyle} ${borderColor};`);
      }
      if (section.backgroundType === 'solid') {
        const bg = isSafeCssColor(section.backgroundColor);
        if (bg) baseRules.push(`background: ${bg} !important; background-color: ${bg} !important;`);
      } else if (section.backgroundType === 'gradient') {
        const from = isSafeCssColor(section.gradientFrom);
        const to = isSafeCssColor(section.gradientTo);
        const deg = GRAD_DIR_CSS[section.gradientDirection || 'to-br'] || '135deg';
        if (from && to) {
          baseRules.push(`background: linear-gradient(${deg}, ${from} 0%, ${to} 100%) !important;`);
        }
      }
    }

    if (baseRules.length > 0) {
      chunks.push(`${sel} { ${baseRules.join(' ')} }`);
    }

    // Dynamic grid layout & card image fit variables
    const ratioCss = aspectRatioToCss(section.aspectRatio);
    const fit = section.imageFit === 'contain' || section.imageFit === 'auto' ? section.imageFit : 'cover';
    const pos = IMAGE_POSITION_OPTIONS.some((o) => o.value === section.imagePosition)
      ? section.imagePosition
      : 'center center';
    const gap = clampNum(section.gapPx, 0, 80) ?? 24;
    const colsD = clampNum(section.cardsPerRowDesktop, 1, 6) ?? 3;
    const colsT = clampNum(section.tablet?.cardsPerRow ?? section.cardsPerRowTablet, 1, 4) ?? 2;
    const colsM = clampNum(section.mobile?.cardsPerRow ?? section.cardsPerRowMobile, 1, 2) ?? 1;

    if (['courses', 'bundles', 'tutorials', 'why_choose', 'testimonials'].includes(section.id)) {
      chunks.push(
        `${sel} [data-showcase-grid="${section.id}"] { grid-template-columns: repeat(${colsD}, minmax(0, 1fr)) !important; gap: ${gap}px !important; }`
      );
      if (ratioCss) {
        chunks.push(
          `${sel} [data-showcase-media="${section.id}"] { aspect-ratio: ${ratioCss} !important; }`
        );
      }
      if (fit === 'auto') {
        chunks.push(
          `${sel} [data-showcase-media="${section.id}"] { aspect-ratio: auto !important; }`,
          `${sel} [data-showcase-media="${section.id}"] img { object-fit: contain !important; height: auto !important; max-width: 100%; position: relative !important; }`
        );
      } else {
        chunks.push(
          `${sel} [data-showcase-media="${section.id}"] img { object-fit: ${fit} !important; object-position: ${pos} !important; }`
        );
      }
      if (radius !== null) {
        chunks.push(
          `${sel} [data-showcase-card="${section.id}"] { border-radius: ${radius}px !important; }`
        );
      }

      // Tablet responsive overrides
      const tGap = clampNum(section.tablet?.gapPx, 0, 64) ?? gap;
      const tPadY = clampNum(section.tablet?.paddingY, 0, 140);
      chunks.push(`@media (max-width: 1024px) {
        ${sel} [data-showcase-grid="${section.id}"] { grid-template-columns: repeat(${colsT}, minmax(0, 1fr)) !important; gap: ${tGap}px !important; }
        ${tPadY !== null && tPadY > 0 ? `${sel} { padding-top: ${tPadY}px !important; padding-bottom: ${tPadY}px !important; }` : ''}
      }`);

      // Mobile responsive overrides
      const mGap = clampNum(section.mobile?.gapPx, 0, 48) ?? Math.min(gap, 16);
      const mPadY = clampNum(section.mobile?.paddingY, 0, 120);
      const mPadX = clampNum(section.mobile?.paddingX, 0, 48);
      chunks.push(`@media (max-width: 640px) {
        ${sel} [data-showcase-grid="${section.id}"] { grid-template-columns: repeat(${colsM}, minmax(0, 1fr)) !important; gap: ${mGap}px !important; }
        ${mPadY !== null && mPadY > 0 ? `${sel} { padding-top: ${mPadY}px !important; padding-bottom: ${mPadY}px !important; }` : ''}
        ${mPadX !== null && mPadX > 0 ? `${sel} { padding-left: ${mPadX}px !important; padding-right: ${mPadX}px !important; }` : ''}
      }`);
    } else if (section.id === 'promo_cta' || section.id === 'custom_promo') {
      const tPadY = clampNum(section.tablet?.paddingY, 0, 140);
      const mPadY = clampNum(section.mobile?.paddingY, 0, 120);
      const mPadX = clampNum(section.mobile?.paddingX, 0, 48);
      if (tPadY !== null && tPadY > 0) {
        chunks.push(
          `@media (max-width: 1024px) { ${sel} { padding-top: ${tPadY}px !important; padding-bottom: ${tPadY}px !important; } }`
        );
      }
      if ((mPadY !== null && mPadY > 0) || (mPadX !== null && mPadX > 0)) {
        chunks.push(
          `@media (max-width: 640px) { ${sel} { ${
            mPadY !== null && mPadY > 0 ? `padding-top: ${mPadY}px !important; padding-bottom: ${mPadY}px !important;` : ''
          } ${
            mPadX !== null && mPadX > 0 ? `padding-left: ${mPadX}px !important; padding-right: ${mPadX}px !important;` : ''
          } } }`
        );
      }
      if (padX !== null && padX > 0 && section.id === 'custom_promo') {
        chunks.push(`${sel} { padding-left: ${padX}px !important; padding-right: ${padX}px !important; }`);
      }
    }
  }

  return sanitizeSafeStyleText(chunks.join('\n'));
}
