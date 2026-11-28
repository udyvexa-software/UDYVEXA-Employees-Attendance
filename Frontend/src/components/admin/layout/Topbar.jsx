import React, { useState, useEffect, useRef } from "react";
import {
  Menu,
  Edit,
  LogOut,
  ChevronDown,
  RefreshCw,
  Bell,
  CheckCheck,
} from "lucide-react";
import Logo from "../../../assets/udyvexa-logo.png";
import axiosConfig from "../../../axiosConfig";
import { supabase } from "../../../supabaseClient";

function capitalizeFirstLetter(string) {
  if (!string) return "";
  return string.charAt(0).toUpperCase() + string.slice(1);
}

function timeAgo(dateString) {
  if (!dateString) return "";
  const date = new Date(dateString);
  const now = new Date();
  const seconds = Math.floor((now - date) / 1000);

  if (seconds < 60) return "Just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export default function Topbar({
  admin,
  adminName,
  profilePictureUrl,
  activeTab,
  toggleSidebar,
  onLogout,
  onChangeTab,
  onRefresh,
  role,
  setSelectedTask,
}) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [notificationDropdownOpen, setNotificationDropdownOpen] = useState(false);
  const [allNotifications, setAllNotifications] = useState([]);
  const [taskCounts, setTaskCounts] = useState({
    pendingCount: 0,
    inProgressCount: 0,
  });

  const dropdownRef = useRef(null);
  const profileDropdownRef = useRef(null);

  // Real-time listener for notification updates
  useEffect(() => {
    const userId = admin?._id || admin?.id;
    if (!userId) return;

    const userChannelName = `user-realtime:${String(userId).trim()}`;
    const userChannel = supabase.channel(`topbar-${userChannelName}`, {
      config: { broadcast: { self: true } },
    });

    userChannel
      .on("broadcast", { event: "TASK_EVENT" }, () => {
        console.log("[TOPBAR REALTIME] Received TASK_EVENT, refreshing notifications...");
        fetchAllNotifications();
      })
      .on("broadcast", { event: "NOTIFICATION_EVENT" }, () => {
        console.log("[TOPBAR REALTIME] Received NOTIFICATION_EVENT, refreshing notifications...");
        fetchAllNotifications();
      })
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "notifications",
          filter: `recipient_id=eq.${String(userId).trim()}`,
        },
        () => {
          console.log("[TOPBAR REALTIME] Received postgres_changes on notifications, refreshing...");
          fetchAllNotifications();
        }
      )
      .subscribe();

    let supremeChannel = null;
    if (role === "Supreme") {
      supremeChannel = supabase.channel("topbar-tasks-section-supreme", {
        config: { broadcast: { self: true } },
      });
      supremeChannel
        .on("broadcast", { event: "TASK_EVENT" }, () => {
          console.log("[TOPBAR REALTIME] Received Supreme TASK_EVENT, refreshing notifications...");
          fetchAllNotifications();
        })
        .subscribe();
    }

    return () => {
      supabase.removeChannel(userChannel);
      if (supremeChannel) {
        supabase.removeChannel(supremeChannel);
      }
    };
  }, [admin, role]);

  const fetchAllNotifications = async () => {
    try {
      const promises = [axiosConfig.get("/notifications?all=true")];

      if (role === "Supreme") {
        promises.push(axiosConfig.get("/tasks/supreme-notifications"));
      } else {
        promises.push(axiosConfig.get("/tasks"));
        promises.push(axiosConfig.get("/tasks/normal-notifications"));
      }

      const results = await Promise.allSettled(promises);
      const combinedNotifications = [];

      // Process /notifications
      if (results[0]?.status === "fulfilled") {
        const list = Array.isArray(results[0].value.data) ? results[0].value.data : [];
        combinedNotifications.push(
          ...list.map((n) => ({
            id: n._id,
            title: n.title,
            message: n.message,
            type: n.type || "general",
            targetTab: n.targetTab || "attendance",
            targetId: n.targetId,
            isRead: n.isRead ?? n.read ?? false,
            createdAt: n.createdAt,
            avatar: n.sender?.profilePicture || null,
            senderName: n.sender?.name || null,
          }))
        );
      }

      const currentUserIdStr = String(admin?._id || admin?.id || "").trim();
      const currentAdminName = adminName ? String(adminName).trim().toLowerCase() : "";

      const isOwnMessage = (req) => {
        const reqSenderId = String(req.requestedBy?._id || req.requestedBy || "").trim();
        if (currentUserIdStr && reqSenderId) {
          return reqSenderId === currentUserIdStr;
        }
        const reqSenderName = req.requestedBy?.name ? String(req.requestedBy.name).trim().toLowerCase() : "";
        return Boolean(reqSenderName && currentAdminName && reqSenderName === currentAdminName);
      };

      if (role === "Supreme") {
        if (results[1]?.status === "fulfilled") {
          const supremeTasks = Array.isArray(results[1].value.data) ? results[1].value.data : [];
          combinedNotifications.push(
            ...supremeTasks.flatMap((task) =>
              Array.isArray(task.requests)
                ? task.requests
                    .filter((req) => !req.readBySupreme && !isOwnMessage(req))
                    .map((req) => ({
                      id: req._id,
                      type: "supreme_task",
                      title: req.requestedBy?.name || "Task Request",
                      message: req.message,
                      targetTab: "tasks",
                      task: task,
                      isRead: false,
                      createdAt: req.createdAt,
                      senderName: req.requestedBy?.name,
                    }))
                : []
            )
          );
        }
      } else {
        if (results[1]?.status === "fulfilled") {
          const tasksData = Array.isArray(results[1].value.data) ? results[1].value.data : [];
          combinedNotifications.push(
            ...tasksData
              .filter((task) => task.isNew)
              .map((task) => ({
                id: task._id,
                type: "new_task",
                title: task.title,
                message: "New task assigned to you",
                targetTab: "tasks",
                task: task,
                isRead: false,
                createdAt: task.createdAt,
              }))
          );
        }

        if (results[2]?.status === "fulfilled") {
          const normalData = Array.isArray(results[2].value.data) ? results[2].value.data : [];
          combinedNotifications.push(
            ...normalData.flatMap((task) =>
              Array.isArray(task.requests)
                ? task.requests
                    .filter((req) => !req.readByNormal && !isOwnMessage(req))
                    .map((req) => ({
                      id: req._id,
                      type: "normal_task",
                      title: task.title,
                      message: `New message from ${req.requestedBy?.name || "Admin"}`,
                      targetTab: "tasks",
                      task: task,
                      isRead: false,
                      createdAt: req.createdAt,
                      senderName: req.requestedBy?.name,
                    }))
                : []
            )
          );
        }
      }

      // Sort: Unread first, then by creation date descending
      combinedNotifications.sort((a, b) => {
        if (a.isRead === b.isRead) {
          return new Date(b.createdAt) - new Date(a.createdAt);
        }
        return a.isRead ? 1 : -1;
      });

      setAllNotifications(combinedNotifications);
    } catch (error) {
      console.error("Error fetching notifications:", error);
    }
  };

  const fetchTaskCounts = async () => {
    try {
      const countsRes = await axiosConfig.get("/tasks/counts");
      setTaskCounts(countsRes.data);
    } catch (error) {
      console.error("Error fetching task counts:", error);
    }
  };

  useEffect(() => {
    fetchAllNotifications();
    if (role !== "Supreme") {
      fetchTaskCounts();
    }

    // Real-time notification polling interval (every 5 seconds)
    const intervalId = setInterval(() => {
      fetchAllNotifications();
      if (role !== "Supreme") {
        fetchTaskCounts();
      }
    }, 5000);

    return () => clearInterval(intervalId);
  }, [role]);

  useEffect(() => {
    const handleTaskRequestsRead = (e) => {
      const readTaskId = e.detail?.taskId;
      if (readTaskId) {
        setAllNotifications((prevNotifs) =>
          prevNotifs.filter(
            (n) =>
              n.task?._id !== readTaskId &&
              n.targetId !== readTaskId &&
              n.id !== readTaskId
          )
        );
      }
      fetchAllNotifications();
    };

    window.addEventListener("taskRequestsRead", handleTaskRequestsRead);
    return () => {
      window.removeEventListener("taskRequestsRead", handleTaskRequestsRead);
    };
  }, []);

  useEffect(() => {
    if (notificationDropdownOpen) {
      fetchAllNotifications();
    }
  }, [notificationDropdownOpen]);

  // Click outside and escape key listener to close dropdowns safely
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setNotificationDropdownOpen(false);
      }
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setDropdownOpen(false);
        setNotificationDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const unreadNotifications = allNotifications.filter((n) => !n.isRead && !n.read);
  const unreadCount = unreadNotifications.length;

  const handleNotificationClick = (notification) => {
    setNotificationDropdownOpen(false);

    // Extract task ID and task object regardless of notification origin
    const target = notification.targetTab || "tasks";
    const taskId =
      notification.task?._id ||
      notification.targetId ||
      (target === "tasks" ? notification.id : null);
    const taskObj = notification.task || (taskId ? { _id: taskId } : null);

    // 1. Immediately trigger navigation and select task so chat modal opens INSTANTLY
    if (taskObj && target === "tasks" && setSelectedTask) {
      setSelectedTask({ ...taskObj });
    }
    onChangeTab(target);

    // 2. Mark notification as read in MongoDB asynchronously in background
    (async () => {
      try {
        if (notification.type === "supreme_task" || notification.type === "normal_task") {
          if (notification.task?._id) {
            await axiosConfig.put(`/tasks/${notification.task._id}/requests/mark-read`);
          } else {
            await axiosConfig.post(`/tasks/requests/${notification.id}/read`);
          }
        } else if (notification.type === "new_task") {
          await axiosConfig.post("/tasks/mark-seen");
        } else {
          try {
            await axiosConfig.patch(`/notifications/${notification.id}/read`);
          } catch {
            await axiosConfig.put(`/notifications/${notification.id}/read`);
          }
        }

        // Remove all notifications associated with this task/notification from state
        setAllNotifications((prevNotifs) =>
          prevNotifs.filter(
            (n) =>
              n.id !== notification.id &&
              (notification.task?._id ? n.task?._id !== notification.task._id : true)
          )
        );
      } catch (error) {
        console.error("Error marking notification as read:", error);
      }
    })();
  };

  const handleMarkAllRead = async (e) => {
    e.stopPropagation();
    try {
      await Promise.all([
        axiosConfig.patch("/notifications/read-all").catch(() => {}),
        axiosConfig.post("/tasks/mark-supreme-requests-read").catch(() => {}),
        axiosConfig.post("/tasks/mark-normal-requests-read").catch(() => {}),
      ]);
      setAllNotifications([]);
    } catch (err) {
      console.error("Error marking all notifications as read:", err);
    }
  };

  return (
    <header className="h-20 flex items-center justify-between px-3 md:px-6 bg-white/80 backdrop-blur-md border-b border-slate-200 shadow-sm z-30 relative w-full max-w-full">
      {/* Left Section */}
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          className="md:hidden p-2 rounded-md text-slate-600 hover:bg-slate-100 shrink-0 transition cursor-pointer"
          onClick={toggleSidebar}
          title="Toggle Sidebar"
        >
          <Menu className="w-6 h-6" />
        </button>

        <div className="hidden md:flex items-center gap-3">
          <h1 className="text-xl font-bold text-slate-800 tracking-tight">
            {capitalizeFirstLetter(activeTab)}
          </h1>
        </div>

        {/* Mobile logo & Title */}
        <div className="md:hidden flex items-center gap-2 min-w-0">
          <img src={Logo} className="w-7 h-7 object-contain shrink-0" alt="UDYVEXA Logo" />
          <h1 className="text-sm font-bold text-slate-800 truncate">{capitalizeFirstLetter(activeTab)}</h1>
        </div>
      </div>

      {/* Right Section */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <button
          type="button"
          onClick={onRefresh}
          className="p-2 rounded-md text-slate-600 hover:bg-slate-100 cursor-pointer transition"
          title="Refresh"
        >
          <RefreshCw className="w-5 h-5" />
        </button>

        {/* Notification Bell Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setNotificationDropdownOpen((prev) => !prev)}
            className="p-2 rounded-full text-slate-600 hover:bg-slate-100 relative cursor-pointer transition"
            title="Notifications"
          >
            <Bell className="w-6 h-6" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 bg-red-500 text-white text-[10px] font-bold rounded-full h-5 min-w-[20px] px-1 flex items-center justify-center border-2 border-white shadow-sm">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </button>

          {/* Dropdown Menu */}
          {notificationDropdownOpen && (
            <div className="absolute right-0 top-full mt-2 w-[calc(100vw-2rem)] max-w-xs sm:max-w-sm sm:w-96 bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden z-50">
              {/* Header */}
              <div className="p-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-slate-800 text-sm">Notifications</h3>
                  {unreadCount > 0 && (
                    <span className="bg-indigo-100 text-indigo-700 text-xs font-semibold px-2 py-0.5 rounded-full">
                      {unreadCount} new
                    </span>
                  )}
                </div>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold flex items-center gap-1 transition cursor-pointer"
                  >
                    <CheckCheck size={14} /> Mark all read
                  </button>
                )}
              </div>

              {/* Notification List */}
              <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                {unreadNotifications.length > 0 ? (
                  unreadNotifications.map((n) => (
                    <div
                      key={n.id}
                      onClick={() => handleNotificationClick(n)}
                      className="p-3.5 bg-indigo-50/70 border-l-4 border-indigo-600 hover:bg-indigo-100/60 cursor-pointer transition flex items-start gap-3"
                    >
                      <div className="w-8 h-8 rounded-full bg-indigo-200 text-indigo-700 font-bold flex items-center justify-center text-xs shrink-0 mt-0.5">
                        {n.senderName ? n.senderName.charAt(0).toUpperCase() : "N"}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1 mb-0.5">
                          <p className="text-xs font-bold text-slate-800 truncate">{n.title}</p>
                          <span className="text-[10px] text-slate-400 font-medium shrink-0">
                            {timeAgo(n.createdAt)}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">{n.message}</p>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="p-8 text-center text-slate-400">
                    <Bell className="w-8 h-8 mx-auto mb-2 opacity-30" />
                    <p className="text-sm font-semibold text-slate-600">No new notifications</p>
                  </div>
                )}
              </div>

              {/* Task Counters Footer (if non-Supreme) */}
              {role !== "Supreme" && (
                <div className="border-t border-slate-100 bg-slate-50/50 p-3 flex justify-around">
                  <div className="text-center">
                    <p className="font-bold text-amber-600 text-base">{taskCounts.pendingCount}</p>
                    <p className="text-[11px] text-slate-500 font-medium">Pending Tasks</p>
                  </div>
                  <div className="h-8 w-px bg-slate-200"></div>
                  <div className="text-center">
                    <p className="font-bold text-blue-600 text-base">{taskCounts.inProgressCount}</p>
                    <p className="text-[11px] text-slate-500 font-medium">In Progress</p>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* User Profile Dropdown */}
        <div
          ref={profileDropdownRef}
          className="relative shrink-0"
          onMouseEnter={() => setDropdownOpen(true)}
          onMouseLeave={() => setDropdownOpen(false)}
        >
          <button
            type="button"
            onClick={() => setDropdownOpen((prev) => !prev)}
            aria-expanded={dropdownOpen}
            aria-haspopup="true"
            className="flex items-center gap-2 px-3 py-2 rounded-lg transition hover:bg-slate-100 cursor-pointer focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          >
            <div className="w-9 h-9 rounded-full overflow-hidden border border-slate-200 shadow-xs shrink-0 flex items-center justify-center bg-slate-100">
              <img
                src={
                  profilePictureUrl
                    ? profilePictureUrl
                    : `https://ui-avatars.com/api/?name=${encodeURIComponent(
                        adminName || "Admin"
                      )}&background=random`
                }
                alt="Profile"
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.currentTarget.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(
                    adminName || "Admin"
                  )}&background=random`;
                }}
              />
            </div>
            <div className="hidden md:flex flex-col items-start">
              <span className="text-sm font-semibold text-slate-700 max-w-[130px] truncate" title={adminName}>
                {adminName}
              </span>
              <span className="text-xs text-slate-500">{role}</span>
            </div>
            <ChevronDown
              className={`w-4 h-4 text-slate-600 transition-transform duration-200 ${
                dropdownOpen ? "rotate-180 text-indigo-600" : ""
              }`}
            />
          </button>

          <div
            className={`
              absolute right-0 top-full w-56 pt-2 transition-all duration-200 z-50
              ${
                dropdownOpen
                  ? "opacity-100 translate-y-0"
                  : "opacity-0 -translate-y-2 pointer-events-none"
              }
            `}
          >
            <div className="bg-white rounded-xl shadow-xl border border-slate-200/80 overflow-hidden divide-y divide-slate-100 max-h-[80vh] overflow-y-auto">
              <div className="px-4 py-3 bg-slate-50/80 md:hidden">
                <p className="text-xs font-semibold text-slate-800 truncate">{adminName}</p>
                <p className="text-[11px] text-slate-500">{role}</p>
              </div>
              <div className="py-1">
                <button
                  type="button"
                  onClick={() => {
                    onChangeTab("edit-profile");
                    setDropdownOpen(false);
                  }}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 hover:bg-indigo-50 hover:text-indigo-600 transition cursor-pointer font-medium"
                >
                  <Edit className="w-4 h-4 text-slate-400 group-hover:text-indigo-500" />
                  Edit Profile
                </button>
              </div>

              <div className="py-1">
                <button
                  type="button"
                  onClick={() => {
                    onLogout();
                    setDropdownOpen(false);
                  }}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 hover:text-red-700 transition cursor-pointer font-medium"
                >
                  <LogOut className="w-4 h-4 text-red-500" />
                  Logout
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
