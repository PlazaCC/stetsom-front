/**
 * CMS constants - mirrors backend configuration
 * Backend: stetsom-api/src/lib/upload-validator.ts
 */

export const CMS_UPLOAD_MAX_SIZES = {
  IMAGE: 10 * 1024 * 1024,
  VIDEO: 200 * 1024 * 1024,
  PDF: 50 * 1024 * 1024,
  MODEL3D: 100 * 1024 * 1024,
  IMAGE_PACK: 200 * 1024 * 1024,
  OTHER: 25 * 1024 * 1024,
} as const;

export const CMS_ALLOWED_MIME_TYPES = {
  IMAGE: [
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif",
    "image/svg+xml",
  ],
  VIDEO: ["video/mp4", "video/webm"],
  PDF: ["application/pdf"],
  MODEL3D: ["model/gltf-binary", "model/gltf+json"],
  IMAGE_PACK: ["application/zip", "application/x-zip-compressed"],
  OTHER: [
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "text/plain",
    "text/csv",
  ],
} as const;

export const CMS_IMAGE_ACCEPT = CMS_ALLOWED_MIME_TYPES.IMAGE.join(",");

export const CMS_PAGINATION = {
  DEFAULT_PAGE_SIZE: 20,
  MAX_LIMIT: 200,
} as const;

export const CMS_UI = {
  MAX_HIGHLIGHTS: 3,
} as const;
