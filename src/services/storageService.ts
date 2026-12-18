import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { storage } from './firebase';

const MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB
const MAX_CMS_IMAGE_RAW_BYTES = 20 * 1024 * 1024; // 20 MB before client optimization
const MAX_INLINE_DOC_RAW_BYTES = 280 * 1024; // ~375 KB base64 data URL (safe for Firestore)
const STORAGE_UPLOAD_TIMEOUT_MS = 8000;

export function normalizeStorageFolder(folderPath: string): string {
  const clean = (folderPath || '').replace(/^\/+|\/+$/g, '');
  if (!clean) return 'public/uploads';
  if (
    clean.startsWith('public/') ||
    clean === 'public' ||
    clean.startsWith('users/') ||
    clean.startsWith('courses/')
  ) {
    return clean;
  }
  if (clean.startsWith('submissions/')) {
    const uid = clean.slice('submissions/'.length).split('/')[0];
    if (uid) return `users/${uid}/submissions`;
  }
  return `public/${clean}`;
}

function formatStorageError(error: unknown): Error {
  const code = (error as { code?: string })?.code || '';
  const message = error instanceof Error ? error.message : String(error);
  if (code === 'storage/unauthorized' || code === 'storage/unauthenticated') {
    return new Error(
      'Upload permission denied by Firebase Storage rules. Ensure you are signed in and Storage rules allow this folder.'
    );
  }
  if (code === 'storage/bucket-not-found' || code === 'storage/project-not-found') {
    return new Error('Firebase Storage bucket is not configured for this project.');
  }
  if (code === 'storage/unknown') {
    return new Error(
      'Firebase Storage bucket returned an unexpected error (storage/unknown). Please use a smaller file for automatic inline fallback or paste a direct HTTPS URL.'
    );
  }
  if (code === 'storage/retry-limit-exceeded' || message.includes('timed out')) {
    return new Error(
      'Firebase Storage upload timed out. Please check your network or Firebase Storage bucket configuration.'
    );
  }
  if (code === 'storage/canceled') {
    return new Error('Upload was canceled.');
  }
  return new Error(message || 'File upload failed.');
}

export async function uploadFileToStorage(
  folderPath: string,
  file: File,
  onProgress?: (percent: number) => void,
  timeoutMs: number = STORAGE_UPLOAD_TIMEOUT_MS
): Promise<string> {
  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error('File exceeds the 50 MB upload limit.');
  }

  const normalizedFolder = normalizeStorageFolder(folderPath);
  const safeName = (file?.name || 'upload').replace(/[^a-zA-Z0-9._-]/g, '_');
  const storageRef = ref(storage, `${normalizedFolder}/${Date.now()}_${safeName}`);
  const metadata = file.type ? { contentType: file.type } : undefined;

  return new Promise((resolve, reject) => {
    let settled = false;
    const task = uploadBytesResumable(storageRef, file, metadata);

    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      try {
        task.cancel();
      } catch {
        // Ignore cancel errors
      }
      reject(new Error('Firebase Storage upload timed out.'));
    }, timeoutMs);

    const finishReject = (err: unknown) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      reject(formatStorageError(err));
    };

    const finishResolve = (url: string) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(url);
    };

    task.on(
      'state_changed',
      (snapshot) => {
        if (onProgress && snapshot.totalBytes > 0) {
          onProgress(Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100));
        }
      },
      (error) => finishReject(error),
      async () => {
        try {
          const url = await getDownloadURL(task.snapshot.ref);
          finishResolve(url);
        } catch (err) {
          finishReject(err);
        }
      }
    );
  });
}

function isImageFile(file: File): boolean {
  if (file.type && file.type.startsWith('image/')) return true;
  return /\.(png|jpe?g|webp|gif|svg|avif|bmp)$/i.test(file.name || '');
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Unable to read file.'));
      }
    };
    reader.onerror = () => reject(new Error('Unable to read file.'));
    reader.readAsDataURL(file);
  });
}

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Unsupported or corrupted image file.'));
    img.src = src;
  });
}

export async function compressImageToDataUrl(
  file: File,
  options: { maxWidth?: number; maxHeight?: number; maxChars?: number } = {}
): Promise<string> {
  if (!isImageFile(file)) {
    throw new Error('Please choose a valid image file (PNG, JPG, WEBP, or SVG).');
  }

  const maxChars = options.maxChars ?? 220_000;
  const maxWidth = options.maxWidth ?? 1200;
  const maxHeight = options.maxHeight ?? 1200;

  if (file.type === 'image/svg+xml' || /\.svg$/i.test(file.name || '')) {
    const svgUrl = await readFileAsDataUrl(file);
    if (svgUrl.length <= maxChars) return svgUrl;
    throw new Error('SVG file is too large to embed cleanly. Please use a smaller SVG or PNG/WEBP.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadHtmlImage(objectUrl);
    const naturalW = img.naturalWidth || img.width || 800;
    const naturalH = img.naturalHeight || img.height || 450;

    let scale = Math.min(1, maxWidth / naturalW, maxHeight / naturalH);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Browser canvas is unavailable for image processing.');
    }

    const attempts = [1, 0.8, 0.6, 0.45];
    const qualities = [0.85, 0.72, 0.58];
    const preserveTransparency = file.type === 'image/png' || file.type === 'image/webp';

    for (const scaleFactor of attempts) {
      const targetW = Math.max(1, Math.round(naturalW * scale * scaleFactor));
      const targetH = Math.max(1, Math.round(naturalH * scale * scaleFactor));
      canvas.width = targetW;
      canvas.height = targetH;
      ctx.clearRect(0, 0, targetW, targetH);
      ctx.drawImage(img, 0, 0, targetW, targetH);

      for (const quality of qualities) {
        const webpData = canvas.toDataURL('image/webp', quality);
        if (webpData.startsWith('data:image/webp') && webpData.length <= maxChars) {
          return webpData;
        }
        if (!preserveTransparency) {
          const jpegData = canvas.toDataURL('image/jpeg', quality);
          if (jpegData.length <= maxChars) {
            return jpegData;
          }
        }
      }

      const fallbackJpeg = canvas.toDataURL('image/jpeg', 0.55);
      if (fallbackJpeg.length <= maxChars) {
        return fallbackJpeg;
      }
    }

    throw new Error('Image is too large after optimization. Please select a smaller image.');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function uploadCmsImageWithFallback(
  folderPath: string,
  file: File,
  onProgress?: (percent: number) => void,
  compressOptions: { maxWidth?: number; maxHeight?: number; maxChars?: number } = {
    maxWidth: 1080,
    maxHeight: 1080,
    maxChars: 180_000,
  }
): Promise<{ url: string; storageMode: 'storage' | 'inline' }> {
  if (!isImageFile(file)) {
    throw new Error('Please select an image file (PNG, JPG, WEBP, GIF, or SVG).');
  }
  if (file.size > MAX_CMS_IMAGE_RAW_BYTES) {
    throw new Error('Image exceeds the 20 MB limit.');
  }

  try {
    const url = await uploadFileToStorage(folderPath, file, onProgress, 6000);
    return { url, storageMode: 'storage' };
  } catch (storageErr) {
    console.warn('Firebase Storage upload unavailable; optimizing image inline:', storageErr);
    const dataUrl = await compressImageToDataUrl(file, compressOptions);
    return { url: dataUrl, storageMode: 'inline' };
  }
}

export async function uploadDocumentOrMediaWithFallback(
  folderPath: string,
  file: File,
  onProgress?: (percent: number) => void
): Promise<{ url: string; storageMode: 'storage' | 'inline' }> {
  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error('File exceeds the 50 MB upload limit.');
  }

  try {
    const url = await uploadFileToStorage(folderPath, file, onProgress, 6000);
    return { url, storageMode: 'storage' };
  } catch (storageErr) {
    if (isImageFile(file)) {
      console.warn('Firebase Storage unavailable; optimizing image inline:', storageErr);
      const dataUrl = await compressImageToDataUrl(file, {
        maxWidth: 1080,
        maxHeight: 1080,
        maxChars: 180_000,
      });
      return { url: dataUrl, storageMode: 'inline' };
    }

    if (file.size <= MAX_INLINE_DOC_RAW_BYTES) {
      console.warn('Firebase Storage unavailable; storing small document inline:', storageErr);
      const dataUrl = await readFileAsDataUrl(file);
      return { url: dataUrl, storageMode: 'inline' };
    }

    throw new Error(
      'Firebase Storage bucket is unavailable for large files over 280 KB. Please host this file externally (Google Drive / cloud storage) and paste its direct HTTPS URL.'
    );
  }
}
