import type { UploadedPhoto } from "@/types/greeting";

export const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

export const MAX_PHOTO_BYTES = 15 * 1024 * 1024; // 15 MB
export const MAX_PHOTOS = 4;
const MAX_DIMENSION = 1200;

export interface ProcessedPhotoResult {
  photo?: UploadedPhoto;
  error?: string;
}

/**
 * Validates, decodes, and downscales large photographs locally in the browser
 * to prevent excessive memory usage. Never uploads files to any server.
 */
export async function processLocalPhoto(file: File): Promise<ProcessedPhotoResult> {
  if (!ALLOWED_IMAGE_TYPES.has(file.type.toLowerCase())) {
    return {
      error: `"${file.name}" is not a supported format. Please use JPG, PNG, or WebP.`,
    };
  }

  if (file.size > MAX_PHOTO_BYTES) {
    return {
      error: `"${file.name}" exceeds the 15 MB limit.`,
    };
  }

  let bitmap: ImageBitmap | null = null;
  try {
    bitmap = await createImageBitmap(file);
    const { width, height } = bitmap;

    const longest = Math.max(width, height);
    const scale = longest > MAX_DIMENSION ? MAX_DIMENSION / longest : 1;
    const targetW = Math.max(1, Math.round(width * scale));
    const targetH = Math.max(1, Math.round(height * scale));

    // Only re-encode if resizing is needed; otherwise reuse original file blob
    if (scale < 1) {
      const canvas = document.createElement("canvas");
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        return { error: `Could not process "${file.name}".` };
      }
      ctx.drawImage(bitmap, 0, 0, targetW, targetH);

      const resizedBlob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/webp", 0.88)
      );
      if (!resizedBlob) {
        return { error: `Could not resize "${file.name}".` };
      }

      return {
        photo: {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          name: file.name,
          url: URL.createObjectURL(resizedBlob),
          width: targetW,
          height: targetH,
        },
      };
    }

    return {
      photo: {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        name: file.name,
        url: URL.createObjectURL(file),
        width: targetW,
        height: targetH,
      },
    };
  } catch {
    return {
      error: `Could not read "${file.name}". Please choose a valid image file.`,
    };
  } finally {
    bitmap?.close();
  }
}
