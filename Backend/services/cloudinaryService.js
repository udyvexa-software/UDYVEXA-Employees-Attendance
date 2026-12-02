// Backend/services/cloudinaryService.js
import { v2 as cloudinary } from "cloudinary";
import { Readable } from "stream";
import dotenv from "dotenv";

dotenv.config();

export const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const CLOUDINARY_LEAVE_FOLDER =
  process.env.CLOUDINARY_FOLDER || "aspire-next/leave-documents";

export const ALLOWED_MIME_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
];

/**
 * Configure Cloudinary SDK with environment variables.
 */
const configureCloudinary = () => {
  if (process.env.CLOUDINARY_URL) {
    cloudinary.config();
  } else {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
      secure: true,
    });
  }
};

configureCloudinary();

/**
 * Checks whether Cloudinary credentials are fully configured.
 */
export const isCloudinaryConfigured = () => {
  const config = cloudinary.config();
  return Boolean(
    (config.cloud_name && config.api_key && config.api_secret) ||
      process.env.CLOUDINARY_URL
  );
};

/**
 * Asserts that Cloudinary credentials are fully configured.
 * Throws a descriptive configuration error if missing.
 */
export const assertCloudinaryConfigured = () => {
  if (!isCloudinaryConfigured()) {
    throw new Error(
      "Cloudinary configuration missing. Please ensure CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET (or CLOUDINARY_URL) are set in the backend environment."
    );
  }
};

/**
 * Checks if a URL/reference is a placeholder/mock URL (e.g. example.com).
 */
export const isPlaceholderUrl = (url) => {
  if (!url || typeof url !== "string") return false;
  const lower = url.toLowerCase().trim();
  return (
    lower.includes("example.com") ||
    lower.includes("placeholder") ||
    lower.startsWith("blob:") ||
    lower === "#"
  );
};

/**
 * Checks if a document reference points to Cloudinary.
 */
export const isCloudinaryReference = (ref) => {
  if (!ref || typeof ref !== "string") return false;
  const lower = ref.toLowerCase().trim();
  return (
    lower.startsWith("cloudinary://") ||
    lower.includes("res.cloudinary.com") ||
    lower.includes("cloudinary.com")
  );
};

/**
 * Extracts the Cloudinary public_id from a reference or URL.
 */
export const extractCloudinaryPublicId = (ref) => {
  if (!ref || typeof ref !== "string") return null;
  if (isPlaceholderUrl(ref)) return null;

  // Format 1: cloudinary://<public_id>?name=... or cloudinary://<public_id>
  if (ref.startsWith("cloudinary://")) {
    const afterPrefix = ref.replace("cloudinary://", "");
    return afterPrefix.split("?")[0].trim();
  }

  // Format 2: https://res.cloudinary.com/<cloud>/raw/upload/v<version>/<public_id>
  // or https://res.cloudinary.com/<cloud>/image/upload/v<version>/<public_id>
  if (ref.includes("/raw/upload/")) {
    const rawMatch = ref.match(/\/raw\/upload\/(?:v\d+\/)?(.+?)(?:\?.*)?$/);
    if (rawMatch && rawMatch[1]) {
      return rawMatch[1];
    }
  }
  const match = ref.match(/\/upload\/(?:v\d+\/)?(.+?)(?:\.[a-zA-Z0-9]+)?(?:\?.*)?$/);
  if (match && match[1]) {
    return match[1];
  }

  // Format 3: Raw public_id that includes folder
  if (ref.includes("leave-documents/")) {
    return ref.split("?")[0].trim();
  }

  return null;
};

/**
 * Maps MIME type to typical file extension.
 */
export const getExtensionForMimeType = (mimeType) => {
  switch (mimeType) {
    case "application/pdf":
      return ".pdf";
    case "image/jpeg":
      return ".jpg";
    case "image/png":
      return ".png";
    case "image/webp":
      return ".webp";
    default:
      return ".pdf";
  }
};

/**
 * Infers MIME type from a file name or extension.
 */
export const getMimeTypeFromFileName = (fileName) => {
  if (!fileName || typeof fileName !== "string") return "application/pdf";
  const lower = fileName.toLowerCase().split("?")[0];
  if (lower.endsWith(".pdf")) return "application/pdf";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".webp")) return "image/webp";
  return "application/octet-stream";
};

/**
 * Sanitizes a filename for Cloudinary, ensuring a valid extension.
 */
export const sanitizeFileName = (originalName, mimeType = "application/pdf") => {
  if (!originalName || typeof originalName !== "string") {
    return `leave_document${getExtensionForMimeType(mimeType)}`;
  }

  let clean = originalName
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/_+/g, "_")
    .toLowerCase();

  const hasAllowedExt = /\.(pdf|jpg|jpeg|png|webp)$/i.test(clean);
  if (!hasAllowedExt) {
    clean = `${clean}${getExtensionForMimeType(mimeType)}`;
  }

  return clean;
};

/**
 * Validates that the uploaded file buffer is a valid PDF or Image document (JPEG, PNG, WebP).
 * Inspects both MIME types and binary magic bytes to prevent spoofing.
 */
export const validateDocumentBuffer = (buffer, mimeType, originalName = "") => {
  if (!buffer || !Buffer.isBuffer(buffer)) {
    throw new Error("No file content received.");
  }

  if (buffer.length === 0) {
    throw new Error("Uploaded file is empty.");
  }

  if (buffer.length > MAX_FILE_SIZE_BYTES) {
    throw new Error("File exceeds maximum allowed size of 5 MB.");
  }

  const effectiveMime =
    mimeType || getMimeTypeFromFileName(originalName) || "application/octet-stream";

  if (!ALLOWED_MIME_TYPES.includes(effectiveMime)) {
    throw new Error(
      "Invalid file type. Only PDF, JPEG, PNG, and WebP files are allowed."
    );
  }

  // Binary magic bytes validation
  if (effectiveMime === "application/pdf") {
    const header = buffer.subarray(0, 5).toString("utf-8");
    if (!header.startsWith("%PDF")) {
      throw new Error("Invalid PDF file. The file header does not match PDF format.");
    }
  } else if (effectiveMime === "image/jpeg") {
    // JPEG starts with 0xFF, 0xD8, 0xFF
    if (buffer.length < 3 || buffer[0] !== 0xff || buffer[1] !== 0xd8 || buffer[2] !== 0xff) {
      throw new Error("Invalid JPEG image. The file header does not match JPEG format.");
    }
  } else if (effectiveMime === "image/png") {
    // PNG starts with 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A
    if (
      buffer.length < 8 ||
      buffer[0] !== 0x89 ||
      buffer[1] !== 0x50 ||
      buffer[2] !== 0x4e ||
      buffer[3] !== 0x47
    ) {
      throw new Error("Invalid PNG image. The file header does not match PNG format.");
    }
  } else if (effectiveMime === "image/webp") {
    // WebP: RIFF at bytes 0-3, WEBP at bytes 8-11
    if (
      buffer.length < 12 ||
      buffer.subarray(0, 4).toString("utf-8") !== "RIFF" ||
      buffer.subarray(8, 12).toString("utf-8") !== "WEBP"
    ) {
      throw new Error("Invalid WebP image. The file header does not match WebP format.");
    }
  }

  return true;
};

// Backward-compatible alias for existing code
export const validatePdfBuffer = (buffer, mimeType) =>
  validateDocumentBuffer(buffer, mimeType);

/**
 * Uploads a leave document directly to Cloudinary using in-memory streaming.
 * Accepts PDF, JPEG, PNG, and WebP files. Zero local filesystem storage.
 *
 * @param {Object} params
 * @param {Buffer} params.buffer - In-memory file buffer
 * @param {string} params.originalName - Name of the file
 * @param {string} params.mimeType - MIME type of the file
 * @param {string} [params.leaveId] - Associated leave record ID
 * @param {string} [params.userId] - Associated user ID
 * @returns {Promise<{ publicId: string, secureUrl: string, storageRef: string, fileName: string, bytes: number, mimeType: string, resourceType: string, format: string }>}
 */
export const uploadLeaveDocumentToCloudinary = async ({
  buffer,
  originalName = "document.pdf",
  mimeType = "application/pdf",
  leaveId = "",
  userId = "",
}) => {
  // 1. Validate file format, magic bytes, and size
  validateDocumentBuffer(buffer, mimeType, originalName);

  // 2. Validate Cloudinary configuration (throws clear error if missing)
  assertCloudinaryConfigured();

  const cleanName = sanitizeFileName(originalName, mimeType);
  const stableId = leaveId || Date.now().toString(36);
  const ext = cleanName.split(".").pop() || (mimeType === "application/pdf" ? "pdf" : "jpg");
  const baseNameWithoutExt = cleanName.replace(/\.[a-zA-Z0-9]+$/i, "");

  const isPdf = mimeType === "application/pdf";
  const resourceType = isPdf ? "raw" : "image";
  const fileFormat = isPdf ? "pdf" : ext === "jpeg" ? "jpg" : ext;

  // 3. Live Cloudinary upload using stream directly
  return new Promise((resolve, reject) => {
    const uploadOptions = {
      folder: CLOUDINARY_LEAVE_FOLDER,
      public_id: `leave_${stableId}_${baseNameWithoutExt}`,
      resource_type: resourceType,
      format: fileFormat,
      tags: [
        "leave-document",
        leaveId ? `leave-${leaveId}` : "leave-general",
        userId ? `user-${userId}` : "user-unknown",
      ],
      overwrite: true,
    };

    const uploadStream = cloudinary.uploader.upload_stream(
      uploadOptions,
      (error, result) => {
        if (error) {
          console.error("Cloudinary upload_stream error:", error);
          return reject(
            new Error(`Cloudinary upload failed: ${error.message || "Unknown error"}`)
          );
        }

        const returnedPublicId = result.public_id;
        const storageRef = `cloudinary://${returnedPublicId}?format=${fileFormat}&resource_type=${resourceType}&mime=${encodeURIComponent(
          mimeType
        )}&name=${encodeURIComponent(cleanName)}`;

        resolve({
          publicId: returnedPublicId,
          secureUrl: result.secure_url,
          storageRef,
          fileName: cleanName,
          bytes: result.bytes,
          mimeType,
          resourceType: result.resource_type,
          format: result.format || fileFormat,
        });
      }
    );

    const readable = new Readable();
    readable.push(buffer);
    readable.push(null);
    readable.pipe(uploadStream);
  });
};

/**
 * Generates an authenticated / signed view URL for a Cloudinary document (PDF or Image).
 *
 * @param {string} documentRef - The database reference (e.g. cloudinary://...) or public_id
 * @returns {Promise<{ viewUrl: string, downloadUrl: string, publicId: string, fileName: string, mimeType: string }>}
 */
export const getCloudinaryDocumentView = async (documentRef) => {
  const publicId = extractCloudinaryPublicId(documentRef);
  if (!publicId) {
    throw new Error("Invalid Cloudinary document reference.");
  }

  assertCloudinaryConfigured();

  let fileName = "leave_document.pdf";
  let resourceType = "raw";
  let mimeType = "application/pdf";

  if (typeof documentRef === "string") {
    try {
      const parsedUrl = new URL(documentRef.replace("cloudinary://", "http://placeholder/"));
      const nameParam = parsedUrl.searchParams.get("name");
      const resParam = parsedUrl.searchParams.get("resource_type");
      const mimeParam = parsedUrl.searchParams.get("mime");

      if (nameParam) fileName = decodeURIComponent(nameParam);
      if (resParam) resourceType = resParam;
      if (mimeParam) mimeType = decodeURIComponent(mimeParam);
    } catch (_) {}
  }

  // If resourceType wasn't explicitly extracted, infer from fileName
  if (resourceType === "raw" && !fileName.toLowerCase().endsWith(".pdf")) {
    resourceType = "image";
    mimeType = getMimeTypeFromFileName(fileName);
  }

  // Generate signed delivery URL with expiration (1 hour)
  const expiresAt = Math.floor(Date.now() / 1000) + 3600;

  const signedUrl = cloudinary.utils.url(publicId, {
    resource_type: resourceType,
    type: "upload",
    sign_url: true,
    expires_at: expiresAt,
    secure: true,
  });

  const downloadOptions = {
    resource_type: resourceType,
    type: "upload",
    sign_url: true,
    expires_at: expiresAt,
    secure: true,
  };
  if (resourceType !== "raw") {
    downloadOptions.flags = `attachment:${fileName.replace(/\.[a-zA-Z0-9]+$/i, "")}`;
  }
  const downloadUrl = cloudinary.utils.url(publicId, downloadOptions);

  return {
    publicId,
    viewUrl: signedUrl,
    downloadUrl: downloadUrl || signedUrl,
    fileName,
    mimeType,
  };
};

/**
 * Fetches and streams a Cloudinary leave document for direct in-browser viewing / downloading.
 * Supports PDFs and images.
 *
 * @param {string} documentRef - Document reference or public_id
 * @returns {Promise<{ stream: NodeJS.ReadableStream, mimeType: string, fileName: string, contentLength?: number }>}
 */
export const streamCloudinaryDocument = async (documentRef) => {
  const publicId = extractCloudinaryPublicId(documentRef);
  if (!publicId) {
    throw new Error("Invalid Cloudinary document reference.");
  }

  assertCloudinaryConfigured();

  let fileName = "leave_document.pdf";
  let mimeType = "application/pdf";

  if (typeof documentRef === "string" && documentRef.includes("name=")) {
    try {
      const parsedUrl = new URL(documentRef.replace("cloudinary://", "http://placeholder/"));
      const nameParam = parsedUrl.searchParams.get("name");
      const mimeParam = parsedUrl.searchParams.get("mime");
      if (nameParam) fileName = decodeURIComponent(nameParam);
      if (mimeParam) mimeType = decodeURIComponent(mimeParam);
    } catch (_) {}
  }

  if (mimeType === "application/pdf" && !fileName.toLowerCase().endsWith(".pdf")) {
    mimeType = getMimeTypeFromFileName(fileName);
  }

  // Live Cloudinary stream
  const { viewUrl } = await getCloudinaryDocumentView(documentRef);

  const response = await fetch(viewUrl);
  if (!response.ok) {
    throw new Error(`Failed to fetch file from Cloudinary (HTTP ${response.status})`);
  }

  const arrayBuffer = await response.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const readable = new Readable();
  readable.push(buffer);
  readable.push(null);

  const returnedMime = response.headers.get("content-type") || mimeType;

  return {
    stream: readable,
    mimeType: returnedMime,
    fileName,
    contentLength: buffer.length,
  };
};

/**
 * Deletes a leave document from Cloudinary.
 *
 * @param {string} documentRef - Cloudinary reference or public_id
 * @returns {Promise<{ success: boolean, result?: any }>}
 */
export const deleteCloudinaryDocument = async (documentRef) => {
  const publicId = extractCloudinaryPublicId(documentRef);
  if (!publicId) {
    return { success: false, message: "No valid Cloudinary public_id found." };
  }

  assertCloudinaryConfigured();

  try {
    let result = await cloudinary.uploader.destroy(publicId, {
      resource_type: "raw",
      invalidate: true,
    });
    // If not found in raw, attempt destroying as image
    if (result && result.result === "not found") {
      result = await cloudinary.uploader.destroy(publicId, {
        resource_type: "image",
        invalidate: true,
      });
    }
    return { success: true, result };
  } catch (err) {
    console.error(`Failed to delete Cloudinary file ${publicId}:`, err);
    return { success: false, error: err.message };
  }
};
