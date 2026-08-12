import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Upload, FileText } from "lucide-react";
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

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.type !== "application/pdf") {
        pushToast({
          title: "Invalid File Type",
          message: "Please upload a PDF file.",
          intent: "error",
        });
        setSelectedFile(null);
        return;
      }
      if (file.size > 2 * 1024 * 1024) {
        // 2MB limit
        pushToast({
          title: "File Too Large",
          message: "Please upload a PDF file smaller than 2MB.",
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
        message: "Please select a PDF document to upload.",
        intent: "error",
      });
      return;
    }

    setLoading(true);
    try {
      // Simulate file upload by creating a dummy URL for now
      // In a real application, you would send FormData to a backend
      // that handles actual file storage (e.g., AWS S3, local filesystem)
      // and returns the URL of the stored file.
      const dummyDocumentUrl = `https://example.com/documents/${leaveId}-${selectedFile.name}`;

      await axios.put(`/leaves/document/${leaveId}`, {
        documentUrl: dummyDocumentUrl,
      });

      pushToast({
        title: "Document Uploaded",
        message:
          "Your document has been successfully linked to the leave request.",
        intent: "success",
      });
      onDocumentUploaded(); // Callback to refresh leave history
      onClose();
      setSelectedFile(null);
    } catch (error) {
      const errorMessage =
        error.response?.data?.message || "Failed to upload document.";
      pushToast({
        title: "Error",
        message: errorMessage,
        intent: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center p-4 z-50"
          onClick={onClose}
        >
          <motion.div
            initial={{ y: -50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -50, opacity: 0 }}
            className="bg-white rounded-lg shadow-xl w-full max-w-md p-6 relative"
            onClick={(e) => e.stopPropagation()} // Prevent closing when clicking inside
          >
            <button
              onClick={() => {
                setSelectedFile(null);
                onClose();
              }}
              className="absolute top-3 right-3 text-gray-400 hover:text-gray-600"
            >
              <X size={20} />
            </button>
            <h2 className="text-2xl font-bold text-gray-800 mb-6 text-center">
              Upload Leave Document
            </h2>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="documentUpload"
                  className="block text-sm font-medium text-gray-700 mb-2"
                >
                  Select PDF Document (Max 2MB)
                </label>
                <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-md">
                  <div className="space-y-1 text-center">
                    {selectedFile ?
                      <div className="flex items-center justify-center text-green-600">
                        <FileText size={24} className="mr-2" />
                        <span>{selectedFile.name}</span>
                      </div>
                    : <Upload size={48} className="mx-auto text-gray-400" />}
                    <div className="flex text-sm text-gray-600">
                      <label
                        htmlFor="file-upload"
                        className="relative cursor-pointer bg-white rounded-md font-medium text-indigo-600 hover:text-indigo-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-indigo-500"
                      >
                        <span>Upload a file</span>
                        <input
                          id="file-upload"
                          name="file-upload"
                          type="file"
                          className="sr-only"
                          onChange={handleFileChange}
                          accept="application/pdf"
                        />
                      </label>
                      <p className="pl-1">or drag and drop</p>
                    </div>
                    <p className="text-xs text-gray-500">PDF up to 2MB</p>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                className="w-full bg-indigo-600 text-white py-2 px-4 rounded-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50"
                disabled={loading || !selectedFile}
              >
                {loading ? "Uploading..." : "Upload Document"}
              </button>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default UploadDocumentModal;
