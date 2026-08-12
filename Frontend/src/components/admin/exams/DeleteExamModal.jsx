import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";

const DeleteExamModal = ({ deleteModal, setDeleteModal, doDeleteExam }) => {
  return (
    <AnimatePresence>
      {deleteModal.open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
        >
          <motion.div
            initial={{ scale: 0.98 }}
            animate={{ scale: 1 }}
            exit={{ scale: 0.98 }}
            className="bg-white rounded-2xl p-6 shadow-xl max-w-lg w-full"
          >
            <div className="flex items-start justify-between mb-3">
              <div>
                <h4 className="text-lg font-semibold">Delete exam</h4>
                <div className="text-sm text-slate-500 mt-1">
                  This will delete the exam entry. Questions & results may
                  remain depending on your backend. This action cannot be
                  undone.
                </div>
              </div>
              <button
                onClick={() => setDeleteModal({ open: false, test: null })}
                className="p-2 rounded hover:bg-slate-100"
              >
                <X />
              </button>
            </div>

            <div className="mt-3">
              <div className="text-sm text-slate-700">
                Are you sure you want to delete{" "}
                <span className="font-medium">
                  {deleteModal.test?.title || deleteModal.test?.testId}
                </span>
                ?
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setDeleteModal({ open: false, test: null })}
                className="px-3 py-2 bg-white border rounded"
              >
                Cancel
              </button>
              <button
                onClick={doDeleteExam}
                className="px-3 py-2 bg-red-600 text-white rounded"
              >
                Delete
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default DeleteExamModal;
