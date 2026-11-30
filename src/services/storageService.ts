import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { storage } from './firebase';

const MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB

export async function uploadFileToStorage(
  folderPath: string,
  file: File,
  onProgress?: (percent: number) => void
): Promise<string> {
  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error('File exceeds the 50 MB upload limit.');
  }

  const safeName = (file?.name || 'upload').replace(/[^a-zA-Z0-9._-]/g, '_');
  const storageRef = ref(storage, `${folderPath}/${Date.now()}_${safeName}`);

  return new Promise((resolve, reject) => {
    const task = uploadBytesResumable(storageRef, file);
    task.on(
      'state_changed',
      (snapshot) => {
        if (onProgress && snapshot.totalBytes > 0) {
          onProgress(Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100));
        }
      },
      (error) => reject(error),
      async () => {
        try {
          const url = await getDownloadURL(task.snapshot.ref);
          resolve(url);
        } catch (err) {
          reject(err);
        }
      }
    );
  });
}
