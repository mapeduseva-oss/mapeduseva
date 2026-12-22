import { deleteObject, getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import { auth, storage } from './firebase';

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
    throw new Error('SVG files are not permitted for security reasons. Please upload a PNG, JPG, or WEBP image.');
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

export async function deleteFileFromStorageByPath(storagePath?: string | null): Promise<void> {
  if (!storagePath || !storagePath.trim()) return;
  try {
    const fileRef = ref(storage, storagePath.trim());
    await deleteObject(fileRef);
  } catch (err) {
    console.warn('Non-fatal Storage cleanup error:', err);
  }
}

export interface PdfUploadResult {
  url: string;
  storageMode: 'server' | 'storage' | 'inline';
  storagePath?: string;
  fileName: string;
  fileSizeBytes: number;
  uploadedAt: string;
  accessMode: 'view_only' | 'view_download';
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export function extractServerPdfId(url?: string | null): string | null {
  if (!url) return null;
  const match = /\/api\/pdfs\/(pdf_[a-z0-9]{8,32})(?:\?|$|#)/i.exec(url.trim());
  return match ? match[1] : null;
}

export async function uploadPdfWithAccessControl(
  folderPath: string,
  file: File,
  accessMode: 'view_only' | 'view_download',
  onProgress?: (percent: number) => void
): Promise<PdfUploadResult> {
  const isPdf =
    file.type === 'application/pdf' || /\.pdf$/i.test(file.name || '');
  const nowIso = new Date().toISOString();

  if (isPdf && file.size <= 25 * 1024 * 1024) {
    try {
      const user = auth.currentUser;
      if (user) {
        const idToken = await user.getIdToken();
        if (onProgress) onProgress(15);
        const buf = await file.arrayBuffer();
        const base64Data = arrayBufferToBase64(buf);
        if (onProgress) onProgress(45);
        const res = await fetch('/api/pdfs/upload', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({
            fileName: file.name,
            mimeType: 'application/pdf',
            base64Data,
            accessMode,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            url: string;
            fileName: string;
            fileSizeBytes: number;
            uploadedAt: string;
            accessMode: 'view_only' | 'view_download';
          };
          if (onProgress) onProgress(100);
          return {
            url: data.url,
            storageMode: 'server',
            fileName: data.fileName || file.name,
            fileSizeBytes: data.fileSizeBytes || file.size,
            uploadedAt: data.uploadedAt || nowIso,
            accessMode: data.accessMode || accessMode,
          };
        }
        const errBody = await res.json().catch(() => ({}));
        if (res.status === 400 || res.status === 401 || res.status === 403) {
          throw new Error(
            (errBody as { error?: string }).error || 'PDF upload rejected by server security checks.'
          );
        }
      }
    } catch (serverErr) {
      if (
        serverErr instanceof Error &&
        (serverErr.message.includes('signature') ||
          serverErr.message.includes('Administrator') ||
          serverErr.message.includes('Only PDF') ||
          serverErr.message.includes('between 8 bytes'))
      ) {
        throw serverErr;
      }
      console.warn('Backend PDF upload unavailable; falling back to Storage/inline:', serverErr);
    }
  }

  // Fallback for non-PDF documents or static environments without backend
  const fallback = await uploadDocumentOrMediaWithFallback(folderPath, file, onProgress);
  return {
    url: fallback.url,
    storageMode: fallback.storageMode,
    fileName: file.name,
    fileSizeBytes: file.size,
    uploadedAt: nowIso,
    accessMode,
  };
}

export async function updateServerPdfAccessMode(
  url: string,
  accessMode: 'view_only' | 'view_download'
): Promise<boolean> {
  const id = extractServerPdfId(url);
  if (!id) return false;
  const user = auth.currentUser;
  if (!user) return false;
  try {
    const idToken = await user.getIdToken();
    const res = await fetch(`/api/pdfs/${encodeURIComponent(id)}/access`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({ accessMode }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function deleteServerPdfByUrl(url?: string | null): Promise<void> {
  const id = extractServerPdfId(url);
  if (!id) return;
  const user = auth.currentUser;
  if (!user) return;
  try {
    const idToken = await user.getIdToken();
    await fetch(`/api/pdfs/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${idToken}` },
    });
  } catch {
    // Non-fatal cleanup
  }
}
