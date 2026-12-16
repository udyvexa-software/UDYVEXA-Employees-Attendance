import React, { useState, useEffect, useRef } from "react";
import { X, Send, MessageSquare, Loader2, Lock } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import axios from "../../../axiosConfig";

const formatDate = (date) => {
  if (!date) return "";
  return new Date(date).toLocaleString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    month: "short",
    day: "numeric",
  });
};

const priorityColors = {
  High: "bg-red-100 text-red-800 border border-red-200",
  Medium: "bg-yellow-100 text-yellow-800 border border-yellow-200",
  Low: "bg-green-100 text-green-800 border border-green-200",
};

const statusColors = {
  Pending: "bg-yellow-100 text-yellow-800 border border-yellow-200",
  "In Progress": "bg-blue-100 text-blue-800 border border-blue-200",
  Completed: "bg-green-100 text-green-800 border border-green-200",
};

const TaskDetailsModal = ({ isOpen, onClose, task, admin, onTaskUpdated }) => {
  const [newMessage, setNewMessage] = useState("");
  const [internalTask, setInternalTask] = useState(task);
  const [isSending, setIsSending] = useState(false);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    setInternalTask(task);
    const taskId = task?._id || task?.id;
    if (taskId && (!task.title || !task.requests)) {
      axios
        .get("/tasks")
        .then((res) => {
          const list = Array.isArray(res.data) ? res.data : (res.data?.data || []);
          const found = list.find((t) => String(t._id || t.id) === String(taskId));
          if (found) setInternalTask(found);
        })
        .catch(() => {});
    }
  }, [task]);

  // Polling every 3 seconds for real-time messages when modal is open
  useEffect(() => {
    if (!isOpen || !internalTask?._id) return;

    const interval = setInterval(async () => {
      try {
        const res = await axios.get("/tasks");
        const tasksList = Array.isArray(res.data) ? res.data : (res.data?.data || []);
        const updated = tasksList.find((t) => String(t._id) === String(internalTask._id));
        if (updated && updated.requests?.length !== internalTask.requests?.length) {
          setInternalTask(updated);
          if (onTaskUpdated) onTaskUpdated(updated);
        }
      } catch (err) {
        console.error("Polling error in task details chat:", err);
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [isOpen, internalTask?._id, internalTask?.requests?.length, onTaskUpdated]);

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
        } catch (err) {
          console.error("Fallback mark-read failed:", err);
        }
      }
      window.dispatchEvent(
        new CustomEvent("taskRequestsRead", { detail: { taskId: internalTask._id } })
      );
    };

    markTaskNotificationsRead();
  }, [isOpen, internalTask?._id, internalTask?.requests?.length]);

  if (!isOpen || !internalTask) return null;

  const assignedToId = internalTask.assignedTo?._id || internalTask.assignedTo;
  const assignedById = internalTask.assignedBy?._id || internalTask.assignedBy;
  const currentUserId = admin?._id || admin?.id;

  const canAccessDiscussion = Boolean(
    admin?.role === "Supreme" ||
    (assignedToId && currentUserId && String(assignedToId) === String(currentUserId)) ||
    (assignedById && currentUserId && String(assignedById) === String(currentUserId))
  );

  const handleSendMessage = async (e) => {
    if (e) e.preventDefault();
    if (!newMessage.trim() || isSending || !canAccessDiscussion) return;

    const messageToSend = newMessage.trim();
    setNewMessage(""); // Optimistic input clearing!

    setIsSending(true);

    try {
      const res = await axios.post(`/tasks/${internalTask._id}/requests`, {
        message: messageToSend,
      });
      setInternalTask(res.data);
      if (onTaskUpdated) onTaskUpdated(res.data);
      scrollToBottom();
      setTimeout(() => inputRef.current?.focus(), 50);
    } catch (err) {
      console.error("Failed to send message", err);
      setNewMessage(messageToSend); // Restore if error
    } finally {
      setIsSending(false);
    }
  };

  const sortedRequests = Array.isArray(internalTask.requests)
    ? [...internalTask.requests].sort(
        (a, b) => new Date(a.createdAt) - new Date(b.createdAt)
      )
    : [];

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-xs flex justify-center items-center z-50 p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl flex flex-col h-[90vh] overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* HEADER */}
          <header className="flex justify-between items-center px-6 py-4 border-b bg-slate-50 shrink-0">
            <div>
              <h2 className="text-lg font-bold text-slate-800">Task Details</h2>
              <p className="text-xs text-slate-500">Overview and status</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-full hover:bg-slate-200 text-slate-500 transition cursor-pointer"
            >
              <X size={20} />
            </button>
          </header>

          {/* MAIN CONTENT BODY */}
          <main className="p-6 space-y-5 overflow-y-auto flex-grow">
            {/* Task Meta Information */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/80 space-y-3">
              <div>
                <h3 className="font-bold text-base text-slate-800 break-words">{internalTask.title}</h3>
                <p className="text-sm text-slate-600 mt-1.5 leading-relaxed whitespace-pre-wrap break-words">
                  {internalTask.description || "No description provided."}
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs pt-2 border-t border-slate-200/60">
                <div>
                  <p className="text-slate-500 font-medium">Assigned To</p>
                  <p className="font-semibold text-slate-700 mt-0.5">{internalTask.assignedTo?.name || "N/A"}</p>
                </div>
                <div>
                  <p className="text-slate-500 font-medium">Assigned By</p>
                  <p className="font-semibold text-slate-700 mt-0.5">{internalTask.assignedBy?.name || "N/A"}</p>
                </div>
                <div>
                  <p className="text-slate-500 font-medium">Due Date</p>
                  <p className="font-semibold text-slate-700 mt-0.5">
                    {internalTask.dueDate ? new Date(internalTask.dueDate).toLocaleDateString("en-CA") : "N/A"}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500 font-medium">Status</p>
                  <span className={`inline-block mt-0.5 px-2.5 py-0.5 text-[11px] font-semibold rounded-full ${statusColors[internalTask.status] || "bg-slate-100"}`}>
                    {internalTask.status}
                  </span>
                </div>
                <div>
                  <p className="text-slate-500 font-medium">Priority</p>
                  <span className={`inline-block mt-0.5 px-2.5 py-0.5 text-[11px] font-semibold rounded-full ${priorityColors[internalTask.priority] || "bg-slate-100"}`}>
                    {internalTask.priority}
                  </span>
                </div>
              </div>
            </div>

            {/* TASK COMMUNICATION CHAT - AUTHORIZED ACCESS ONLY */}
            {canAccessDiscussion ? (
              <div className="space-y-2">
                <h3 className="font-bold text-sm text-slate-700 flex items-center gap-2">
                  <MessageSquare size={16} className="text-indigo-600" /> Task Communication
                </h3>

                <div className="bg-slate-100/70 p-4 rounded-2xl border border-slate-200 min-h-[220px] max-h-[350px] overflow-y-auto space-y-3">
                  {sortedRequests.length > 0 ? (
                    sortedRequests.map((req, index) => {
                      const reqUserId = req.requestedBy?._id || req.requestedBy;
                      const isMe = Boolean(
                        reqUserId && currentUserId && String(reqUserId) === String(currentUserId)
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
                            {!isMe && (
                              <span className="text-xs font-bold text-indigo-600 mb-1">
                                {req.requestedBy?.name || "User"}
                              </span>
                            )}

                            <p className="text-sm leading-relaxed break-words font-normal">
                              {req.message}
                            </p>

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
                    <p className="text-center text-slate-400 py-10 text-xs font-medium">
                      No messages yet. Send a message below to start discussion.
                    </p>
                  )}
                  <div ref={messagesEndRef} />
                </div>
              </div>
            ) : (
              <div className="p-6 bg-slate-50 border border-slate-200 rounded-xl text-center text-slate-500">
                <Lock size={20} className="mx-auto mb-2 opacity-40 text-slate-600" />
                <p className="text-sm font-semibold text-slate-700">Discussion Private</p>
                <p className="text-xs mt-0.5">Communication log is restricted to assigned team members.</p>
              </div>
            )}
          </main>

          {/* FOOTER - ONLY RENDER FOR AUTHORIZED USERS */}
          {canAccessDiscussion && (
            <footer className="p-4 border-t bg-white shrink-0">
              <form onSubmit={handleSendMessage} className="flex gap-2">
                <input
                  ref={inputRef}
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSendMessage(e);
                    }
                  }}
                  placeholder="Type a message..."
                  className="flex-1 px-4 py-2.5 border rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-indigo-200 focus:border-indigo-500 outline-none text-sm transition"
                  disabled={isSending}
                />
                <button
                  type="submit"
                  disabled={!newMessage.trim() || isSending}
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
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default TaskDetailsModal;
