/**
 * Upload rules shared by the upload route (server) and the uploader (client).
 * Plain module: no server-only imports.
 *
 * SVG is deliberately not accepted: it can carry script, and uploads are
 * served from a public URL.
 */
export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"] as const;
export const DOCUMENT_TYPES = ["application/pdf"] as const;
export const UPLOAD_TYPES: readonly string[] = [...IMAGE_TYPES, ...DOCUMENT_TYPES];

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

export const isImageType = (type: string) => (IMAGE_TYPES as readonly string[]).includes(type);

/** Vercel Blob public URLs: https://<store>.public.blob.vercel-storage.com/<path> */
export const BLOB_HOST_SUFFIX = ".public.blob.vercel-storage.com";

export function isBlobUrl(url: string): boolean {
  try {
    const { protocol, hostname } = new URL(url);
    return protocol === "https:" && hostname.endsWith(BLOB_HOST_SUFFIX);
  } catch {
    return false;
  }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
