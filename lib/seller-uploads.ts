"use client";

import { ApiError, apiRequest } from "@/lib/dashboard-api";

/**
 * Seller asset uploads (pixelmart-server /api/v1/seller/uploads).
 *
 *   1. POST /seller/uploads/presign  { purpose, fileName, mimeType, sizeBytes }  (JSON)
 *        → { uploadUrl, method, headers, storageKey[, publicUrl] }
 *   2. PUT the raw file to `uploadUrl` with exactly the returned headers
 *      (direct to the bucket — no credentials ever reach the browser; the URL is
 *      short-lived and pre-signed by the backend).
 *   3. POST /seller/uploads/confirm  { storageKey }  (JSON)
 *        → { fileName, storageKey, sizeBytes, mimeType[, url] }
 *
 * Digital files are attached to products as `files[]`; thumbnails and preview
 * images are attached by their confirmed public `url`.
 *
 * When the backend has no bucket configured (local development) presign answers
 * 503; digital files then fall back to the backend's dedicated multipart upload
 * endpoint (POST /seller/uploads), which is the documented local-dev path.
 */

export type UploadPurpose = "file" | "thumbnail" | "preview";

export interface UploadedAsset {
  fileName: string;
  storageKey: string;
  sizeBytes: number;
  mimeType: string;
}

export interface UploadedImage extends UploadedAsset {
  url: string;
}

interface PresignResponse {
  storageKey: string;
  uploadUrl: string;
  method?: string;
  headers?: Record<string, string>;
  publicUrl?: string;
}

interface ConfirmResponse extends Partial<UploadedAsset> {
  url?: string;
}

/* ------------------------------------------------- client-side policy */
/* Mirrors pixelmart-server services/filePolicy.js (defaults). The backend
   re-validates everything; these checks only give fast, friendly feedback. */

export const ASSET_EXTENSIONS = [
  "zip", "rar", "7z", "tar", "gz", "tgz",
  "fig", "sketch", "xd", "psd", "ai", "eps", "afdesign",
  "svg", "png", "jpg", "jpeg", "webp", "gif",
  "pdf",
  "ttf", "otf", "woff", "woff2",
  "blend", "fbx", "obj", "glb", "gltf", "stl", "c4d", "usdz",
  "mp3", "wav", "mp4", "mov",
  "json", "lottie",
] as const;

export const IMAGE_EXTENSIONS = ["png", "jpg", "jpeg", "webp", "avif", "gif"] as const;

const IMAGE_MIME: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  avif: "image/avif",
  gif: "image/gif",
};

/** Backend defaults: STORAGE_MAX_UPLOAD_MB=200, STORAGE_MAX_IMAGE_MB=10. */
export const MAX_ASSET_BYTES = 200 * 1024 * 1024;
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
export const MAX_PRODUCT_FILES = 20;
export const MAX_PREVIEW_IMAGES = 12;

export function fileExtension(name: string): string {
  const dot = name.lastIndexOf(".");
  return dot > 0 ? name.slice(dot + 1).toLowerCase() : "";
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  return `${(bytes / 1024 ** i).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

/** Returns an error message, or null when the file passes the client-side policy. */
export function validateUploadFile(file: File, purpose: UploadPurpose): string | null {
  const ext = fileExtension(file.name);
  if (file.size <= 0) return `"${file.name}" is empty.`;
  if (purpose === "file") {
    if (!(ASSET_EXTENSIONS as readonly string[]).includes(ext)) {
      return `"${file.name}": .${ext || "unknown"} files are not allowed for downloads.`;
    }
    if (file.size > MAX_ASSET_BYTES) {
      return `"${file.name}" exceeds the ${formatBytes(MAX_ASSET_BYTES)} upload limit.`;
    }
    return null;
  }
  if (!(IMAGE_EXTENSIONS as readonly string[]).includes(ext)) {
    return `"${file.name}": images must be ${IMAGE_EXTENSIONS.map((e) => `.${e}`).join(", ")}.`;
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return `"${file.name}" exceeds the ${formatBytes(MAX_IMAGE_BYTES)} image limit.`;
  }
  return null;
}

function declaredMimeType(file: File, purpose: UploadPurpose): string {
  if (purpose !== "file") return file.type || IMAGE_MIME[fileExtension(file.name)] || "application/octet-stream";
  return file.type || "application/octet-stream";
}

/* ------------------------------------------------------- transport */

type ProgressFn = (percent: number) => void;

function xhrSend(
  method: string,
  url: string,
  body: Blob | FormData,
  { headers = {}, withCredentials = false, onProgress }: {
    headers?: Record<string, string>;
    withCredentials?: boolean;
    onProgress?: ProgressFn;
  }
): Promise<{ status: number; responseText: string }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, url);
    xhr.withCredentials = withCredentials;
    for (const [key, value] of Object.entries(headers)) xhr.setRequestHeader(key, value);
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress?.(Math.round((event.loaded / event.total) * 100));
    };
    xhr.onload = () => resolve({ status: xhr.status, responseText: xhr.responseText });
    xhr.onerror = () =>
      reject(
        new ApiError(
          "Upload to storage failed. Check your connection (or the storage bucket's CORS settings) and try again.",
          0
        )
      );
    xhr.onabort = () => reject(new ApiError("Upload was cancelled.", 0));
    xhr.send(body);
  });
}

async function multipartFallback(file: File, onProgress?: ProgressFn): Promise<UploadedAsset> {
  const form = new FormData();
  form.append("files", file);
  const { status, responseText } = await xhrSend("POST", "/api/v1/seller/uploads", form, {
    withCredentials: true,
    onProgress,
  });
  let json: { success?: boolean; message?: string; data?: { files?: UploadedAsset[] } } | null = null;
  try {
    json = JSON.parse(responseText);
  } catch {
    json = null;
  }
  const uploaded = json?.data?.files?.[0];
  if (status < 200 || status >= 300 || !uploaded?.storageKey) {
    throw new ApiError(json?.message || `File upload failed (${status}).`, status);
  }
  return uploaded;
}

/**
 * Uploads one file and returns its confirmed storage metadata.
 * `onProgress` reports 0–100 for the byte transfer.
 */
export async function uploadSellerFile(
  file: File,
  purpose: "file",
  onProgress?: ProgressFn
): Promise<UploadedAsset>;
export async function uploadSellerFile(
  file: File,
  purpose: "thumbnail" | "preview",
  onProgress?: ProgressFn
): Promise<UploadedImage>;
export async function uploadSellerFile(
  file: File,
  purpose: UploadPurpose,
  onProgress?: ProgressFn
): Promise<UploadedAsset | UploadedImage> {
  const policyError = validateUploadFile(file, purpose);
  if (policyError) throw new ApiError(policyError, 400);

  const mimeType = declaredMimeType(file, purpose);

  // 1. Presign (JSON)
  let presign: PresignResponse;
  try {
    const res = await apiRequest<PresignResponse>("/seller/uploads/presign", {
      method: "POST",
      body: JSON.stringify({ purpose, fileName: file.name, mimeType, sizeBytes: file.size }),
    });
    presign = res.data;
  } catch (err) {
    if (err instanceof ApiError && err.status === 503) {
      if (purpose === "file") return multipartFallback(file, onProgress);
      throw new ApiError(
        "Image storage is not configured on the server. Paste an https image URL instead.",
        503
      );
    }
    throw err;
  }
  if (!presign?.uploadUrl || !presign.storageKey) {
    throw new ApiError("The server did not return an upload URL.", 502);
  }

  // 2. PUT directly to the bucket with the signed headers
  const put = await xhrSend(presign.method || "PUT", presign.uploadUrl, file, {
    headers: presign.headers ?? { "Content-Type": mimeType },
    onProgress,
  });
  if (put.status < 200 || put.status >= 300) {
    throw new ApiError(`Storage rejected the upload (${put.status}). Please try again.`, put.status);
  }
  onProgress?.(100);

  // 3. Confirm (JSON) — the backend verifies size/type of the stored object
  const confirmed = (
    await apiRequest<ConfirmResponse>("/seller/uploads/confirm", {
      method: "POST",
      body: JSON.stringify({ storageKey: presign.storageKey }),
    })
  ).data;

  const asset: UploadedAsset = {
    fileName: confirmed.fileName || file.name,
    storageKey: confirmed.storageKey || presign.storageKey,
    sizeBytes: Number(confirmed.sizeBytes ?? file.size),
    mimeType: confirmed.mimeType || mimeType,
  };

  if (purpose === "file") return asset;

  const url = confirmed.url || presign.publicUrl;
  if (!url) {
    throw new ApiError(
      "This server does not support product image uploads yet. Paste an https image URL instead.",
      501
    );
  }
  return { ...asset, url };
}
