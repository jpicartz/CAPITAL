/*
  Phone photos are 3-12 MB, well past Vercel's ~4.5 MB request limit and far
  more pixels than Claude needs to read a product. Shrink before upload, and
  keep an even smaller copy for the app's own screens (localStorage holds
  about 5 MB in total).
*/

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read that photo"));
    };
    img.src = url;
  });
}

function toJpeg(img: HTMLImageElement, maxSide: number, quality: number): string {
  const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.naturalWidth * scale);
  canvas.height = Math.round(img.naturalHeight * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", quality);
}

export interface PreparedPhoto {
  /** ~1280px, sent to the AI. */
  upload: string;
  /** ~640px, stored with the listing. */
  thumb: string;
}

export async function preparePhoto(file: File): Promise<PreparedPhoto> {
  const img = await loadImage(file);
  return {
    upload: toJpeg(img, 1280, 0.82),
    thumb: toJpeg(img, 640, 0.72),
  };
}

/** Strip the data-URL prefix, leaving the base64 payload. */
export function base64Of(dataUrl: string): string {
  return dataUrl.slice(dataUrl.indexOf(",") + 1);
}
