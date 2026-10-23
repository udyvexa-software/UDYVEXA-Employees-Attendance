// Backend/middleware/leaveUploadMiddleware.js
import multer from "multer";
import { MAX_FILE_SIZE_BYTES } from "../services/cloudinaryService.js";

// Memory storage keeps file buffers purely in RAM for direct cloud streaming
// NO files are written to the local disk or temporary filesystem folders.
const memoryStorage = multer.memoryStorage();

const allowedMimeTypes = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
];

const fileFilter = (req, file, cb) => {
  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(
      new Error(
        "Invalid file type. Only PDF, JPEG, PNG, and WebP files are allowed."
      ),
      false
    );
  }
};

const upload = multer({
  storage: memoryStorage,
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
  },
  fileFilter,
});

/**
 * Middleware wrapper to handle single file upload with clean error responses.
 */
export const uploadLeaveDocMiddleware = (req, res, next) => {
  upload.single("document")(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({
          message: "File exceeds maximum size limit of 5 MB.",
        });
      }
      return res.status(400).json({
        message: `Upload error: ${err.message}`,
      });
    } else if (err) {
      return res.status(400).json({
        message: err.message || "Failed to process uploaded file.",
      });
    }
    next();
  });
};
