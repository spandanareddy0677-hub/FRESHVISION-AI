const ACCEPTED_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png']);
const ACCEPTED_EXT = /\.(jpe?g|png)$/i;
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

export interface PreparedImage {
  dataUrl: string;
  fileName: string;
  width: number;
  height: number;
  mimeType: 'image/jpeg' | 'image/png';
}

export function validateImageFile(file: File): string | null {
  const validType = ACCEPTED_TYPES.has(file.type.toLowerCase());
  const validExt = ACCEPTED_EXT.test(file.name);
  if (!validType && !validExt) {
    return 'Unsupported format. Please upload a JPG, JPEG, or PNG image.';
  }
  if (file.size === 0) {
    return 'The selected file is empty.';
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return 'File is larger than 10 MB. Please choose a smaller image.';
  }
  return null;
}

export function compressDataUrl(
  rawDataUrl: string,
  fileName: string,
  maxDimension = 1024,
  quality = 0.86
): Promise<PreparedImage> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const natW = img.naturalWidth;
      const natH = img.naturalHeight;
      if (!natW || !natH) {
        reject(new Error('Image dimensions could not be read.'));
        return;
      }
      const scale = Math.min(1, maxDimension / Math.max(natW, natH));
      const w = Math.max(1, Math.round(natW * scale));
      const h = Math.max(1, Math.round(natH * scale));

      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Could not initialize image processor.'));
        return;
      }

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);

      const isPng = fileName.toLowerCase().endsWith('.png') && w * h < 700_000;
      const mimeType: 'image/jpeg' | 'image/png' = isPng
        ? 'image/png'
        : 'image/jpeg';
      const dataUrl = isPng
        ? canvas.toDataURL('image/png')
        : canvas.toDataURL('image/jpeg', quality);

      resolve({ dataUrl, fileName, width: w, height: h, mimeType });
    };
    img.onerror = () =>
      reject(
        new Error(
          'Unable to decode image file. It may be corrupted or unsupported.'
        )
      );
    img.src = rawDataUrl;
  });
}

export async function prepareUploadedFile(file: File): Promise<PreparedImage> {
  const error = validateImageFile(file);
  if (error) {
    throw new Error(error);
  }
  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Failed to read the image file.'));
    reader.readAsDataURL(file);
  });
  return compressDataUrl(rawDataUrl, file.name);
}
