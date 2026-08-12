import React, { useState, useEffect, useRef } from "react";
import axios from "../../../axiosConfig";
import { X, Send, MessageSquare, Loader2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const formatDate = (date) => {
  if (!date) return "";
  return new Date(date).toLocaleString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    month: "short",
    day: "numeric",
  });
};

const RequestModal = ({ isOpen, onClose, task, admin, onTaskUpdated }) => {
  const [message, setMessage] = useState("");
  const [internalTask, setInternalTask] = useState(task);
  const [isSending, setIsSending] = useState(false);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    setInternalTask(task);
    if (task?._id && (!task.title || !task.requests)) {
      axios
        .get("/tasks/assigned")
        .then((res) => {
          const list = Array.isArray(res.data) ? res.data : [];
          const found = list.find((t) => String(t._id) === String(task._id));
          if (found) setInternalTask(found);
        })
        .catch(() => {
          axios.get("/tasks").then((res) => {
            const list = Array.isArray(res.data) ? res.data : [];
            const found = list.find((t) => String(t._id) === String(task._id));
            if (found) setInternalTask(found);
          }).catch(() => {});
        });
    }
  }, [task]);

  // Auto-scroll to bottom
  const scrollToBottom = () => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 100);
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
      setTimeout(() => inputRef.current?.focus(), 150);
    }
  }, [isOpen, internalTask?.requests?.length]);

  useEffect(() => {
    if (!isOpen || !internalTask?._id) return;

    const markTaskNotificationsRead = async () => {
      try {
        await axios.post(`/tasks/${internalTask._id}/notifications/read`);
      } catch {
        try {
          await axios.put(`/tasks/${internalTask._id}/requests/mark-read`);
        } catch {}
      }
      window.dispatchEvent(
        new CustomEvent("taskRequestsRead", { detail: { taskId: internalTask._id } })
      );
    };

    markTaskNotificationsRead();
  }, [isOpen, internalTask?._id, internalTask?.requests?.length]);

  // Polling every 3 seconds for real-time messages when modal is open
  useEffect(() => {
    if (!isOpen || !internalTask?._id) return;

    const interval = setInterval(async () => {
      try {
        const res = await axios.get("/tasks");
        const tasksList = Array.isArray(res.data) ? res.data : [];
        const updated = tasksList.find((t) => String(t._id) === String(internalTask._id));
        if (updated && updated.requests?.length !== internalTask.requests?.length) {
          setInternalTask(updated);
          if (onTaskUpdated) onTaskUpdated(updated);
        }
      } catch (err) {
        console.error("Polling error in task chat:", err);
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [isOpen, internalTask?._id, internalTask?.requests?.length, onTaskUpdated]);

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!message.trim() || isSending) return;

    const messageToSend = message.trim();
    setMessage(""); // Optimistic input clearing!

    setIsSending(true);

    try {
      const res = await axios.post(`/tasks/${internalTask._id}/requests`, {
        message: messageToSend,
      });
      setInternalTask(res.data);
      if (onTaskUpdated) onTaskUpdated(res.data);
      window.dispatchEvent(
        new CustomEvent("taskRequestsRead", { detail: { taskId: internalTask._id } })
      );
      scrollToBottom();
      setTimeout(() => inputRef.current?.focus(), 50);
    } catch (err) {
      console.error("Failed to send task message:", err);
      setMessage(messageToSend); // Restore if error
    } finally {
      setIsSending(false);
    }
  };

  if (!isOpen || !internalTask) return null;

  // Ensure requests are sorted chronologically (oldest at top -> newest at bottom)
  const sortedRequests = Array.isArray(internalTask.requests)
    ? [...internalTask.requests].sort(
        (a, b) => new Date(a.createdAt) - new Date(b.createdAt)
      )
    : [];

  return (
    <AnimatePresence>
      <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex justify-center items-center z-50 p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="bg-white rounded-2xl shadow-2xl w-full max-w-xl flex flex-col h-[80vh] overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* STICKY HEADER */}
          <div className="flex justify-between items-center px-6 py-4 border-b bg-slate-50 shrink-0">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-indigo-100 text-indigo-600 rounded-xl">
                <MessageSquare size={20} />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-800 line-clamp-1">
                  {internalTask.title}
                </h2>
                <p className="text-xs text-slate-500">Task Communication</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-full hover:bg-slate-200 text-slate-500 transition cursor-pointer"
            >
              <X size={20} />
            </button>
          </div>

          {/* CHAT MESSAGES BODY */}
          <div className="p-4 md:p-6 space-y-3 overflow-y-auto flex-grow bg-slate-100/70">
            {sortedRequests.length > 0 ? (
              sortedRequests.map((req, index) => {
                const reqUserId = req.requestedBy?._id || req.requestedBy;
                const currentAdminId = admin?._id || admin?.id;
                const isMe = Boolean(
                  reqUserId && currentAdminId && String(reqUserId) === String(currentAdminId)
                );

                return (
                  <div
                    key={req._id || req.id || index}
                    className={`flex ${isMe ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`flex flex-col max-w-[75%] px-4 py-2.5 shadow-sm transition-all ${
                        isMe
                          ? "bg-indigo-600 text-white rounded-2xl rounded-tr-xs"
                          : "bg-white text-slate-800 rounded-2xl rounded-tl-xs border border-slate-200"
                      }`}
                    >
                      {/* Sender Name for Received Messages ONLY */}
                      {!isMe && (
                        <span className="text-xs font-bold text-indigo-600 mb-1">
                          {req.requestedBy?.name || "User"}
                        </span>
                      )}

                      {/* Message Text */}
                      <p className="text-sm leading-relaxed break-words font-normal">
                        {req.message}
                      </p>

                      {/* Timestamp */}
                      <span
                        className={`text-[10px] mt-1 text-right font-medium ${
                          isMe ? "text-indigo-200" : "text-slate-400"
                        }`}
                      >
                        {formatDate(req.createdAt)}
                      </span>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="text-center py-12 text-slate-400">
                <MessageSquare className="w-10 h-10 mx-auto mb-2 opacity-30" />
                <p className="text-sm font-semibold">No messages yet.</p>
                <p className="text-xs">Send a message to start the conversation.</p>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* STICKY FOOTER / MESSAGE INPUT */}
          <footer className="p-4 border-t bg-white shrink-0">
            <form onSubmit={handleSubmit} className="flex items-center gap-2">
              <input
                id="task-chat-message-input"
                name="taskMessage"
                ref={inputRef}
                type="text"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSubmit(e);
                  }
                }}
                className="flex-1 px-4 py-2.5 border rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-indigo-200 focus:border-indigo-500 outline-none text-sm transition"
                placeholder="Type a message..."
                disabled={isSending}
              />
              <button
                type="submit"
                disabled={!message.trim() || isSending}
                className="px-4 py-2.5 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition shadow-md cursor-pointer shrink-0 font-medium text-xs flex items-center gap-2"
              >
                {isSending ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>Sending...</span>
                  </>
                ) : (
                  <>
                    <Send size={16} />
                    <span>Send</span>
                  </>
                )}
              </button>
            </form>
          </footer>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default RequestModal;
