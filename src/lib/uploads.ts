/** Sends a file straight to storage with a signed link from the API. */
export function uploadFile(
  url: string,
  file: Blob,
  label: string,
  onProgress?: (loaded: number, total: number) => void,
) {
  return new Promise<void>((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open('PUT', url);
    request.setRequestHeader('Content-Type', file.type || 'application/octet-stream');
    request.upload.addEventListener('progress', (event) => {
      onProgress?.(event.loaded, event.lengthComputable ? event.total : file.size);
    });
    request.addEventListener('load', () => {
      if (request.status >= 200 && request.status < 300) resolve();
      else reject(new Error(`${label} upload failed (${request.status}).`));
    });
    request.addEventListener('error', () => {
      reject(new Error(
        `${label} could not be uploaded. Check your connection and try again. If it keeps failing, the storage bucket must allow uploads from this site.`,
      ));
    });
    request.addEventListener('abort', () => reject(new Error(`${label} upload was interrupted.`)));
    request.send(file);
  });
}

/** Shrinks a picture before upload, so pages that show it load quickly. Returns a JPEG. */
export async function shrinkImage(file: File, maxWidth: number, maxHeight: number): Promise<File> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error(`${file.name} could not be read. Use a JPG, PNG or WebP image.`);
  }
  const scale = Math.min(1, maxWidth / bitmap.width, maxHeight / bitmap.height);
  if (scale === 1 && file.type === 'image/jpeg' && file.size < 400_000) {
    bitmap.close();
    return file;
  }
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#0a0a0a';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.imageSmoothingQuality = 'high';
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', 0.86));
  if (!blob) throw new Error(`${file.name} could not be prepared for upload.`);
  return new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' });
}

export const fileSize = (bytes: number) =>
  bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
