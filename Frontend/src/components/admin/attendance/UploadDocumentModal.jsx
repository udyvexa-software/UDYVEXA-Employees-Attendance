import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Upload, FileText, AlertCircle } from "lucide-react";
import axios from "../../../axiosConfig";
import { useToast } from "./Toast";

const UploadDocumentModal = ({
  isOpen,
  onClose,
  leaveId,
  onDocumentUploaded,
}) => {
  const { pushToast } = useToast();
  const [selectedFile, setSelectedFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    setErrorMsg("");
    if (file) {
      const allowedMimeTypes = [
        "application/pdf",
        "image/jpeg",
        "image/png",
        "image/webp",
      ];
      const isAllowed =
        allowedMimeTypes.includes(file.type) ||
        /\.(pdf|jpg|jpeg|png|webp)$/i.test(file.name);

      if (!isAllowed) {
        setErrorMsg("Please upload a PDF, JPEG, PNG, or WebP document.");
        pushToast({
          title: "Invalid File Type",
          message: "Only PDF, JPEG, PNG, and WebP files are allowed.",
          intent: "error",
        });
        setSelectedFile(null);
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        // 5MB limit
        setErrorMsg("File is too large. Maximum size allowed is 5MB.");
        pushToast({
          title: "File Too Large",
          message: "Please upload a file smaller than 5MB.",
          intent: "error",
        });
        setSelectedFile(null);
        return;
      }
      setSelectedFile(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      pushToast({
        title: "No File Selected",
        message: "Please select a document to upload.",
        intent: "error",
      });
      return;
    }

    setLoading(true);
    setErrorMsg("");
    try {
      const formData = new FormData();
      formData.append("document", selectedFile);

      await axios.put(`/leaves/document/${leaveId}`, formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      pushToast({
        title: "Document Uploaded",
        message: "Your document has been securely uploaded to Cloudinary.",
        intent: "success",
      });
      if (onDocumentUploaded) onDocumentUploaded();
      window.dispatchEvent(new CustomEvent("leaveStatusUpdated"));
      onClose();
      setSelectedFile(null);
    } catch (error) {
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        "Failed to upload document.";
      setErrorMsg(errorMessage);
      pushToast({
        title: "Upload Failed",
        message: errorMessage,
        intent: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCloseModal = () => {
    if (loading) return;
    setSelectedFile(null);
    setErrorMsg("");
    onClose();
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/60 backdrop-blur-xs flex justify-center items-center p-4 z-50"
          onClick={handleCloseModal}
        >
          <motion.div
            initial={{ y: -30, opacity: 0, scale: 0.96 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: -30, opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 relative border border-slate-100"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={handleCloseModal}
              disabled={loading}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 transition disabled:opacity-50"
            >
              <X size={20} />
            </button>

            <h2 className="text-xl font-bold text-slate-800 mb-1 text-center">
              Upload Leave Document
            </h2>
            <p className="text-xs text-slate-500 mb-5 text-center">
              Upload supporting proof (medical certificate, letter, or slip).
            </p>

            {errorMsg && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-600 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="file-upload"
                  className="block text-xs font-semibold text-slate-700 mb-2"
                >
                  Select Document (PDF, JPEG, PNG, WebP — Max 5MB)
                </label>
                <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-slate-200 border-dashed rounded-xl hover:border-indigo-400 transition-colors bg-slate-50/50">
                  <div className="space-y-2 text-center">
                    {selectedFile ? (
                      <div className="flex flex-col items-center justify-center text-emerald-600">
                        <FileText size={32} className="mb-1" />
                        <span className="text-sm font-semibold truncate max-w-[260px]">
                          {selectedFile.name}
                        </span>
                        <span className="text-xs text-slate-400">
                          {(selectedFile.size / 1024).toFixed(1)} KB
                        </span>
                      </div>
                    ) : (
                      <Upload size={36} className="mx-auto text-slate-400" />
                    )}
                    <div className="flex text-xs text-slate-600 justify-center">
                      <label
                        htmlFor="file-upload"
                        className="relative cursor-pointer bg-white px-3 py-1 rounded-lg border border-slate-200 font-semibold text-indigo-600 hover:text-indigo-700 hover:border-indigo-300 focus-within:outline-hidden transition shadow-2xs"
                      >
                        <span>{selectedFile ? "Choose different file" : "Browse files"}</span>
                        <input
                          id="file-upload"
                          name="file-upload"
                          type="file"
                          className="sr-only"
                          onChange={handleFileChange}
                          accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
                        />
                      </label>
                    </div>
                    <p className="text-[11px] text-slate-400">
                      PDF, JPEG, PNG, or WebP up to 5MB
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  disabled={loading}
                  className="w-1/2 py-2.5 px-4 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-sm font-semibold transition disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="w-1/2 bg-indigo-600 text-white py-2.5 px-4 rounded-xl hover:bg-indigo-700 text-sm font-semibold transition shadow-xs disabled:opacity-50 flex items-center justify-center gap-2"
                  disabled={loading || !selectedFile}
                >
                  {loading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Uploading...</span>
                    </>
                  ) : (
                    "Upload Document"
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default UploadDocumentModal;
