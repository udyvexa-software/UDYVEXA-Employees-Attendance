import React, { useState, useEffect, useMemo, useRef } from "react";
import axios from "../../../axiosConfig";
import { motion } from "framer-motion";
import {
  Plus,
  Search,
  Trash2,
  Eye,
  User,
  Calendar,
  Pencil,
  FileDown,
  Filter,
  MessageSquare,
  Clock,
  Send,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import CreateTaskModal from "../tasks/CreateTaskModal";
import RequestModal from "../tasks/RequestModal";
import TaskDetailsModal from "../tasks/TaskDetailsModal";
import DeleteTaskModal from "../modals/DeleteTaskModal";
import SearchableDropdown from "../attendance/SearchableDropdown";
import { DotLottieReact } from "@lottiefiles/dotlottie-react";
import boo from "../../../assets/lottiefiles/empty_ghost.lottie";
import CreateDailyUpdateModal from "../tasks/CreateDailyUpdateModal";
import { utils, writeFile } from "xlsx";

import { getCache, setCache } from "../../../utils/apiCache";
import SkeletonLoader, { TableSkeleton } from "../layout/SkeletonLoader";
import RefreshingIndicator from "../layout/RefreshingIndicator";
import { supabase } from "../../../supabaseClient";

// Helper for date formatting
const formatDate = (date) => new Date(date).toLocaleDateString("en-CA");

// Helper to update or insert tasks into state without duplicate keys
const upsertTask = (prevTasks, incomingTask) => {
  if (!incomingTask || (!incomingTask._id && !incomingTask.id)) return prevTasks;
  const targetId = String(incomingTask._id || incomingTask.id);
  const exists = prevTasks.some((t) => String(t._id || t.id) === targetId);
  if (exists) {
    return prevTasks.map((t) => (String(t._id || t.id) === targetId ? { ...t, ...incomingTask } : t));
  }
  return [incomingTask, ...prevTasks];
};

// Color coding for priority
const priorityColors = {
  High: "bg-red-100 text-red-800",
  Medium: "bg-yellow-100 text-yellow-800",
  Low: "bg-green-100 text-green-800",
};

const statusColors = {
  SCHEDULED: "bg-purple-100 text-purple-800 border border-purple-200",
  Pending: "bg-yellow-100 text-yellow-800",
  "In Progress": "bg-blue-100 text-blue-800",
  Completed: "bg-green-100 text-green-800",
};

const ensureArray = (val) => {
  if (!val) return [];
  if (Array.isArray(val)) return val;
  if (Array.isArray(val.data)) return val.data;
  if (Array.isArray(val.tasks)) return val.tasks;
  return [];
};

const DAILY_UPDATES_PAGE_SIZE = 10;

function getPaginationRange(currentPage, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const leftSiblingIndex = Math.max(currentPage - 1, 1);
  const rightSiblingIndex = Math.min(currentPage + 1, totalPages);

  const shouldShowLeftDots = leftSiblingIndex > 2;
  const shouldShowRightDots = rightSiblingIndex < totalPages - 1;

  if (!shouldShowLeftDots && shouldShowRightDots) {
    const leftItemCount = 3 + 2;
    const leftRange = Array.from({ length: leftItemCount }, (_, i) => i + 1);
    return [...leftRange, "...", totalPages];
  }

  if (shouldShowLeftDots && !shouldShowRightDots) {
    const rightItemCount = 3 + 2;
    const rightRange = Array.from(
      { length: rightItemCount },
      (_, i) => totalPages - rightItemCount + i + 1
    );
    return [1, "...", ...rightRange];
  }

  if (shouldShowLeftDots && shouldShowRightDots) {
    const middleRange = [leftSiblingIndex, currentPage, rightSiblingIndex];
    return [1, "...", ...middleRange, "...", totalPages];
  }

  return Array.from({ length: totalPages }, (_, i) => i + 1);
}

const TasksSection = ({
  role,
  admin,
  onTasksSeen,
  selectedTask,
  setSelectedTask,
}) => {
  const isSupremeAdmin = role === "Supreme" || admin?.role === "Supreme";
  const userKey = admin?._id || admin?.email || "global";
  const cacheKey = `tasks:${role}:${userKey}`;
  const initialCache = getCache(cacheKey, userKey);
  const hasCache = !!initialCache;

  const [tasks, setTasks] = useState(() => ensureArray(initialCache?.tasks));
  const [createdTasks, setCreatedTasks] = useState(() => ensureArray(initialCache?.createdTasks));
  const [dailyUpdates, setDailyUpdates] = useState(() => ensureArray(initialCache?.dailyUpdates));
  const [loading, setLoading] = useState(!hasCache);
  const [refreshing, setRefreshing] = useState(hasCache);
  const [subordinates, setSubordinates] = useState(() => ensureArray(initialCache?.subordinates));
  const [isManager, setIsManager] = useState(() => initialCache?.isManager || false);
  const [admins, setAdmins] = useState(() => ensureArray(initialCache?.admins));
  const [userIdToNameMap, setUserIdToNameMap] = useState(() => initialCache?.userIdToNameMap || {});

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isRequestModalOpen, setIsRequestModalOpen] = useState(false);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [taskToDelete, setTaskToDelete] = useState(null);
  const [currentRequestTask, setCurrentRequestTask] = useState(null);
  const [isCreateUpdateModalOpen, setIsCreateUpdateModalOpen] = useState(false);
  const [editingUpdate, setEditingUpdate] = useState(null);
  const [dailyUpdatesPage, setDailyUpdatesPage] = useState(1);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedAdmin, setSelectedAdmin] = useState(null);
  const [allDailyUpdates, setAllDailyUpdates] = useState([]);
  const [isDailyUpdatesLoading, setIsDailyUpdatesLoading] = useState(false);
  const [dailyUpdatesError, setDailyUpdatesError] = useState(null);
  const dailyUpdatesFetchIdRef = useRef(0);
  const [
    selectedAdminForDailyUpdates,
    setSelectedAdminForDailyUpdates,
  ] = useState({ value: "all", label: "All Staff" });
  const [dateRange, setDateRange] = useState({
    startDate: new Date(new Date().setDate(1)).toISOString().split("T")[0],
    endDate: new Date().toISOString().split("T")[0],
  });

  const [activeTab, setActiveTab] = useState(() =>
    role === "Supreme" ? "assignTasks" : "assignedTasks"
  );
  const [assignedStatusFilter, setAssignedStatusFilter] = useState("Pending");

  const displayAssignedTasks = useMemo(() => {
    const taskList = ensureArray(tasks);
    return taskList.filter((task) => {
      if (assignedStatusFilter === "All") return true;
      return task?.status === assignedStatusFilter;
    });
  }, [tasks, assignedStatusFilter]);

  const activeModalTaskRef = useRef(null);

  useEffect(() => {
    if (selectedTask) {
      if (role === "Supreme") {
        openDetailsModal(selectedTask);
      } else {
        openRequestModal(selectedTask);
      }
    }
  }, [selectedTask, role]);

  useEffect(() => {
    let isMounted = true;

    const fetchInitialData = async () => {
      const cached = getCache(cacheKey, userKey);
      if (!cached) setLoading(true);
      else setRefreshing(true);

      if (role === "Supreme") {
        try {
          const [adminsRes, supremeAdminsRes, tasksRes] = await Promise.all([
            axios.get("/admin/all"),
            axios.get("/admin/supreme"),
            axios.get("/tasks"),
          ]);

          if (!isMounted) return;

          const combinedAdmins = [
            ...ensureArray(adminsRes.data),
            ...ensureArray(supremeAdminsRes.data),
          ];

          // Deduplicate admins by stable unique ID (_id or id)
          const seenAdminIds = new Set();
          const uniqueAdmins = [];
          combinedAdmins.forEach((a) => {
            const adminId = String(a._id || a.id || "").trim();
            if (adminId && !seenAdminIds.has(adminId)) {
              seenAdminIds.add(adminId);
              uniqueAdmins.push(a);
            }
          });

          // Sort alphabetically by name
          uniqueAdmins.sort((a, b) => (a.name || "").localeCompare(b.name || ""));

          const userMap = uniqueAdmins.reduce((acc, u) => {
            acc[u._id || u.id] = u.name;
            return acc;
          }, {});
          setUserIdToNameMap(userMap);

          const adminOptions = uniqueAdmins.map((a) => ({
            value: a._id || a.id,
            label: a.name,
            email: a.email,
            role: a.role,
          }));
          const adminList = [{ value: "all", label: "All Staff" }, ...adminOptions];
          setAdmins(adminList);
          const tasksData = ensureArray(tasksRes.data);
          setTasks(tasksData);

          setCache(
            cacheKey,
            {
              tasks: tasksData,
              createdTasks: [],
              dailyUpdates: [],
              subordinates: [],
              isManager: false,
              admins: adminList,
              userIdToNameMap: userMap,
            },
            userKey
          );
        } catch (err) {
          console.error("Failed to fetch supreme tasks data", err);
        } finally {
          if (isMounted) {
            setLoading(false);
            setRefreshing(false);
          }
        }
      } else {
        // Normal Admin (Manager or Employee)
        try {
          // Fetch ALL endpoints in a SINGLE parallel batch to eliminate waterfall latency!
          const [subordinatesRes, rolesRes, tasksRes, updatesRes, createdTasksRes] =
            await Promise.all([
              axios.get("/admin/subordinates").catch(() => ({ data: { data: [] } })),
              axios.get("/roles").catch(() => ({ data: { data: [] } })),
              axios.get("/tasks").catch(() => ({ data: [] })),
              axios.get("/daily-updates").catch(() => ({ data: [] })),
              axios.get("/tasks?type=assigned_by").catch(() => ({ data: [] })),
            ]);

          if (!isMounted) return;

          const subs = ensureArray(subordinatesRes.data);
          setSubordinates(subs);

          const allRoles = ensureArray(rolesRes.data);
          const myRole = allRoles.find((r) => r.name === admin?.role);
          const isManagerRole =
            myRole?.type === "Manager" ||
            admin?.role === "Manager" ||
            role === "Manager" ||
            role === "Supreme";
          setIsManager(isManagerRole);

          const tasksData = ensureArray(tasksRes.data);
          const updatesData = ensureArray(updatesRes.data);
          const createdData = ensureArray(createdTasksRes.data);

          setTasks(tasksData);
          setDailyUpdates(updatesData);
          setCreatedTasks(createdData);

          setCache(
            cacheKey,
            {
              tasks: tasksData,
              createdTasks: createdData,
              dailyUpdates: updatesData,
              subordinates: subs,
              isManager: isManagerRole,
              admins: [],
              userIdToNameMap: {},
            },
            userKey
          );

          axios.post("/tasks/mark-seen").catch(() => {});
          if (onTasksSeen) onTasksSeen();
        } catch (err) {
          console.error("Failed to fetch tasks data", err);
        } finally {
          if (isMounted) {
            setLoading(false);
            setRefreshing(false);
          }
        }
      }
    };

    fetchInitialData();

    return () => {
      isMounted = false;
    };
  }, [role, admin, cacheKey, userKey]);

  // --- REAL-TIME SUPABASE SUBSCRIPTION FOR TASKS ---
  useEffect(() => {
    const userId = admin?._id || admin?.id;
    if (!userId) return;

    const userChannelName = `user-realtime:${String(userId).trim()}`;
    console.log("[REALTIME] Subscribing to task channel:", userChannelName);

    const userChannel = supabase.channel(`tasks-section-${userChannelName}`, {
      config: { broadcast: { self: true } },
    });

    userChannel
      .on("broadcast", { event: "TASK_EVENT" }, (payload) => {
        const data = payload.payload || payload || {};
        const { type, task } = data;
        if (!task) return;

        console.log(`[REALTIME] Received task event '${type}' for task ID: ${task._id || task.id}`);

        if (type === "TASK_DELETED") {
          const deletedId = String(task._id || task.id);
          setTasks((prev) => prev.filter((t) => String(t._id || t.id) !== deletedId));
          setCreatedTasks((prev) => prev.filter((t) => String(t._id || t.id) !== deletedId));
        } else {
          // TASK_CREATED, TASK_UPDATED, TASK_DELIVERED
          setTasks((prev) => upsertTask(prev, task));
          setCreatedTasks((prev) => upsertTask(prev, task));
        }
      })
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          console.log("[REALTIME] Connected to realtime task channel");
        }
      });

    // Also subscribe to supreme_admins channel if role is Supreme
    let supremeChannel = null;
    if (role === "Supreme") {
      supremeChannel = supabase.channel("tasks-section-supreme", {
        config: { broadcast: { self: true } },
      });
      supremeChannel
        .on("broadcast", { event: "TASK_EVENT" }, (payload) => {
          const data = payload.payload || payload || {};
          const { type, task } = data;
          if (!task) return;
          if (type === "TASK_DELETED") {
            const deletedId = String(task._id || task.id);
            setTasks((prev) => prev.filter((t) => String(t._id || t.id) !== deletedId));
          } else {
            setTasks((prev) => upsertTask(prev, task));
          }
        })
        .subscribe();
    }

    // Window focus / tab visibility reconciliation handler
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        console.log("[REALTIME] Tab became active, reconciling task state...");
        axios.get("/tasks").then((res) => {
          const fetched = ensureArray(res.data);
          setTasks((prev) => {
            let updated = [...prev];
            fetched.forEach((t) => {
              updated = upsertTask(updated, t);
            });
            return updated;
          });
        }).catch(() => {});
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      supabase.removeChannel(userChannel);
      if (supremeChannel) supabase.removeChannel(supremeChannel);
    };
  }, [admin, role]);

  // Separate effect for Supreme Daily Updates filtering
  useEffect(() => {
    if (role === "Supreme") {
      const fetchId = ++dailyUpdatesFetchIdRef.current;
      setIsDailyUpdatesLoading(true);
      setDailyUpdatesError(null);

      const adminVal =
        typeof selectedAdminForDailyUpdates === "object"
          ? selectedAdminForDailyUpdates?.value
          : selectedAdminForDailyUpdates;
      const filterAdminId = !adminVal || adminVal === "all" ? "" : adminVal;

      console.log("[DailyUpdates Diagnostic] Requesting updates:", {
        filterAdminId,
        selectedOption: selectedAdminForDailyUpdates,
        startDate: dateRange.startDate,
        endDate: dateRange.endDate,
      });

      axios
        .get("/daily-updates/all", {
          params: {
            adminId: filterAdminId,
            startDate: dateRange.startDate,
            endDate: dateRange.endDate,
          },
        })
        .then((res) => {
          if (fetchId !== dailyUpdatesFetchIdRef.current) return;
          const records = ensureArray(res.data);
          console.log("[DailyUpdates Diagnostic] Received records:", {
            count: records.length,
            records: records.map((r) => ({
              id: r._id || r.id,
              author: r.adminId?.name || r.createdBy,
              assignedBy: r.assignedBy,
              date: r.date,
            })),
          });
          setAllDailyUpdates(records);
        })
        .catch((err) => {
          if (fetchId !== dailyUpdatesFetchIdRef.current) return;
          console.error("[DailyUpdates Diagnostic] Failed to fetch daily updates", err);
          setDailyUpdatesError(
            err.response?.data?.message || "Failed to load daily updates. Please try again."
          );
        })
        .finally(() => {
          if (fetchId === dailyUpdatesFetchIdRef.current) {
            setIsDailyUpdatesLoading(false);
          }
        });
    }
  }, [role, selectedAdminForDailyUpdates, dateRange]);

  const handleTaskCreated = (newTask) => {
    if (role === "Supreme") {
      setTasks((prevTasks) => [newTask, ...prevTasks]);
    } else {
      setCreatedTasks((prevTasks) => [newTask, ...prevTasks]);
    }
  };

  const handleTaskUpdated = (updatedTask) => {
    setTasks((prevTasks) =>
      prevTasks.map((task) =>
        task._id === updatedTask._id ? updatedTask : task
      )
    );
    setCreatedTasks((prevTasks) =>
      prevTasks.map((task) =>
        task._id === updatedTask._id ? updatedTask : task
      )
    );
    if (isDetailsModalOpen) {
      setSelectedTask(updatedTask);
    }
  };

  const handleUpdateCreated = (newUpdate) => {
    setDailyUpdates((prevUpdates) => [newUpdate, ...prevUpdates]);
    setAllDailyUpdates((prevUpdates) => [newUpdate, ...prevUpdates]);
    setDailyUpdatesPage(1);
  };

  const handleUpdateEdited = (editedUpdate) => {
    if (!editedUpdate) return;
    const targetId = String(editedUpdate._id || editedUpdate.id);

    setDailyUpdates((prevUpdates) =>
      prevUpdates.map((update) =>
        String(update._id || update.id) === targetId ? { ...update, ...editedUpdate } : update
      )
    );

    setAllDailyUpdates((prevUpdates) =>
      prevUpdates.map((update) =>
        String(update._id || update.id) === targetId ? { ...update, ...editedUpdate } : update
      )
    );
  };

  const openEditUpdateModal = (update) => {
    setEditingUpdate(update);
    setIsCreateUpdateModalOpen(true);
  };

  const handleStatusChange = async (taskId, newStatus) => {
    try {
      setTasks(
        tasks.map((task) =>
          task._id === taskId ? { ...task, status: newStatus } : task
        )
      );
      await axios.put(`/tasks/${taskId}/status`, { status: newStatus });
    } catch (err) {
      console.error("Failed to update task status", err);
    }
  };

  const handleDeleteTask = (task) => {
    setTaskToDelete(task);
    setIsDeleteModalOpen(true);
  };

  const confirmDeleteTask = async () => {
    if (taskToDelete) {
      try {
        await axios.delete(`/tasks/${taskToDelete._id || taskToDelete.id}`);
        setTasks(tasks.filter((task) => task._id !== taskToDelete._id && task.id !== taskToDelete._id));
        setCreatedTasks(createdTasks.filter((task) => task._id !== taskToDelete._id && task.id !== taskToDelete._id));
        setIsDeleteModalOpen(false);
        setTaskToDelete(null);
      } catch (err) {
        console.error("Failed to delete task", err);
        alert("Could not delete task.");
      }
    }
  };

  const handleDeleteDailyUpdate = async (updateId) => {
    if (window.confirm("Are you sure you want to delete this daily update record?")) {
      try {
        await axios.delete(`/daily-updates/${updateId}`);
        setDailyUpdates((prev) => {
          const nextUpdates = prev.filter((u) => u._id !== updateId && u.id !== updateId);
          const nextTotalPages = Math.max(1, Math.ceil(nextUpdates.length / DAILY_UPDATES_PAGE_SIZE));
          setDailyUpdatesPage((curr) => Math.min(curr, nextTotalPages));
          return nextUpdates;
        });
        setAllDailyUpdates((prev) => prev.filter((u) => u._id !== updateId && u.id !== updateId));
      } catch (err) {
        console.error("Failed to delete daily update", err);
        alert("Could not delete daily update.");
      }
    }
  };

  // --- MY TASKS DAILY UPDATES PAGINATION & SORTING ---
  const sortedDailyUpdates = useMemo(() => {
    const list = ensureArray(dailyUpdates);
    return [...list].sort((a, b) => {
      const timeA = a?.date ? new Date(a.date).getTime() : 0;
      const timeB = b?.date ? new Date(b.date).getTime() : 0;
      const validA = !isNaN(timeA) ? timeA : 0;
      const validB = !isNaN(timeB) ? timeB : 0;
      if (validB !== validA) return validB - validA;
      const createdA = a?.createdAt ? new Date(a.createdAt).getTime() : 0;
      const createdB = b?.createdAt ? new Date(b.createdAt).getTime() : 0;
      const validCreatedA = !isNaN(createdA) ? createdA : 0;
      const validCreatedB = !isNaN(createdB) ? createdB : 0;
      return validCreatedB - validCreatedA;
    });
  }, [dailyUpdates]);

  const totalDailyUpdateRecords = sortedDailyUpdates.length;
  const totalDailyUpdatePages = Math.max(
    1,
    Math.ceil(totalDailyUpdateRecords / DAILY_UPDATES_PAGE_SIZE)
  );

  useEffect(() => {
    if (dailyUpdatesPage > totalDailyUpdatePages) {
      setDailyUpdatesPage(totalDailyUpdatePages);
    }
  }, [dailyUpdatesPage, totalDailyUpdatePages]);

  const safeDailyUpdatesPage = Math.min(
    Math.max(1, dailyUpdatesPage),
    totalDailyUpdatePages
  );
  const startDailyUpdatesIndex = (safeDailyUpdatesPage - 1) * DAILY_UPDATES_PAGE_SIZE;
  const paginatedDailyUpdates = sortedDailyUpdates.slice(
    startDailyUpdatesIndex,
    startDailyUpdatesIndex + DAILY_UPDATES_PAGE_SIZE
  );
  const startRecordDailyUpdates = totalDailyUpdateRecords === 0 ? 0 : startDailyUpdatesIndex + 1;
  const endRecordDailyUpdates = Math.min(
    startDailyUpdatesIndex + DAILY_UPDATES_PAGE_SIZE,
    totalDailyUpdateRecords
  );

  const dailyUpdatesPaginationRange = useMemo(() => {
    return getPaginationRange(safeDailyUpdatesPage, totalDailyUpdatePages);
  }, [safeDailyUpdatesPage, totalDailyUpdatePages]);

  const handleDailyUpdatesPageChange = (newPage) => {
    if (newPage < 1 || newPage > totalDailyUpdatePages || newPage === safeDailyUpdatesPage) return;
    setDailyUpdatesPage(newPage);
  };

  const filteredTasks = useMemo(() => {
    // For Supreme: tasks is all tasks assigned by them.
    // For Manager Assign Tab: createdTasks.
    const sourceTasks = role === "Supreme" ? tasks : createdTasks;

    return sourceTasks.filter((task) => {
      const searchMatch =
        task.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        task.description.toLowerCase().includes(searchQuery.toLowerCase());

      const adminMatch =
        !selectedAdmin ||
        selectedAdmin.value === "all" ||
        String(task.assignedTo?._id) === String(selectedAdmin.value);

      return searchMatch && adminMatch;
    });
  }, [tasks, createdTasks, searchQuery, selectedAdmin, role]);

  const openRequestModal = async (task) => {
    if (!task) return;
    activeModalTaskRef.current = task._id;
    setIsDetailsModalOpen(false);
    setCurrentRequestTask(task);
    if (setSelectedTask) setSelectedTask(task);
    setIsRequestModalOpen(true);
    window.dispatchEvent(
      new CustomEvent("taskRequestsRead", { detail: { taskId: task._id } })
    );
    try {
      let res;
      try {
        res = await axios.post(`/tasks/${task._id}/notifications/read`);
      } catch {
        res = await axios.put(`/tasks/${task._id}/requests/mark-read`);
      }
      if (activeModalTaskRef.current !== task._id) return;
      const updatedTask = res.data?.task || res.data;
      if (updatedTask?._id) {
        setTasks((prevTasks) =>
          prevTasks.map((t) => (t._id === updatedTask._id ? updatedTask : t))
        );
        setCreatedTasks((prevTasks) =>
          prevTasks.map((t) => (t._id === updatedTask._id ? updatedTask : t))
        );
        setCurrentRequestTask(updatedTask);
        if (setSelectedTask) setSelectedTask(updatedTask);
      }
    } catch (err) {
      console.error("Failed to mark requests as read", err);
    }
  };

  const openDetailsModal = async (task) => {
    if (!task) return;
    activeModalTaskRef.current = task._id;
    setIsRequestModalOpen(false);
    if (setSelectedTask) setSelectedTask(task);
    setIsDetailsModalOpen(true);
    window.dispatchEvent(
      new CustomEvent("taskRequestsRead", { detail: { taskId: task._id } })
    );
    try {
      let res;
      try {
        res = await axios.post(`/tasks/${task._id}/notifications/read`);
      } catch {
        res = await axios.put(`/tasks/${task._id}/requests/mark-read`);
      }
      if (activeModalTaskRef.current !== task._id) return;
      const updatedTask = res.data?.task || res.data;
      if (updatedTask?._id) {
        setTasks((prevTasks) =>
          prevTasks.map((t) => (t._id === updatedTask._id ? updatedTask : t))
        );
        setCreatedTasks((prevTasks) =>
          prevTasks.map((t) => (t._id === updatedTask._id ? updatedTask : t))
        );
        if (setSelectedTask) setSelectedTask(updatedTask);
      }
    } catch (err) {
      console.error("Failed to mark requests as read", err);
    }
  };

  const handleExport = () => {
    const dataToExport = allDailyUpdates.map((update) => ({
      Date: formatDate(update.date),
      Name: update.adminId?.name || "Staff Member",
      "Assigned By": update.assignedBy || "",
      "Task Details": update.taskDetails || "",
      Comments: update.comments || "",
    }));

    const ws = utils.json_to_sheet(dataToExport);
    const wb = utils.book_new();
    utils.book_append_sheet(wb, ws, "Daily Task Updates");
    writeFile(wb, "daily_task_updates.xlsx");
  };



  // --- SUPREME OR MANAGER "ASSIGN TASK" VIEW ---
  // Reusable component for the Assign Task table
  const AssignTaskView = () => (
    <div>
      <button
        onClick={() => setIsCreateModalOpen(true)}
        className="w-full md:w-auto flex items-center justify-center gap-2 bg-indigo-600 text-white px-5 py-2.5 rounded-lg shadow-md hover:bg-indigo-700 transition mb-6"
      >
        <Plus size={20} />
        <span>Create New Task</span>
      </button>
      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6 p-4 bg-slate-50 rounded-lg border">
        <div className="relative">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            size={20}
          />
          <input
            id="task-search-input"
            name="searchQuery"
            type="text"
            placeholder="Search by title or description..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-300"
          />
        </div>
        <div>
          <SearchableDropdown
            options={role === "Supreme" ? admins : subordinates.map(s => ({ value: s._id, label: s.name }))}
            value={selectedAdmin}
            onChange={setSelectedAdmin}
            placeholder="Filter by staff member..."
          />
        </div>
      </div>

      {/* Task Table */}
      <div className="overflow-x-auto rounded-lg border border-slate-200">
        <table className="w-full text-sm">
          <thead className="bg-slate-100 text-slate-600">
            <tr>
              <th className="p-3 text-left font-semibold">Task Title</th>
              <th className="p-3 text-left font-semibold">Assigned To</th>
              <th className="p-3 text-left font-semibold">Assigned By</th>
              <th className="p-3 text-left font-semibold">Delivery</th>
              <th className="p-3 text-left font-semibold">Comments</th>
              <th className="p-3 text-left font-semibold">Created At</th>
              <th className="p-3 text-left font-semibold">Due Date</th>
              <th className="p-3 text-center font-semibold">Priority</th>
              <th className="p-3 text-center font-semibold">Status</th>
              <th className="p-3 text-center font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <tr key={i} className="border-t border-slate-100 animate-pulse">
                  <td className="p-3"><div className="h-4 bg-slate-200 rounded w-32"></div></td>
                  <td className="p-3"><div className="h-4 bg-slate-200 rounded w-24"></div></td>
                  <td className="p-3"><div className="h-4 bg-slate-200 rounded w-24"></div></td>
                  <td className="p-3"><div className="h-4 bg-slate-200 rounded w-24"></div></td>
                  <td className="p-3"><div className="h-4 bg-slate-200 rounded w-28"></div></td>
                  <td className="p-3"><div className="h-4 bg-slate-200 rounded w-20"></div></td>
                  <td className="p-3"><div className="h-4 bg-slate-200 rounded w-20"></div></td>
                  <td className="p-3 text-center"><div className="h-5 bg-slate-200 rounded w-16 mx-auto"></div></td>
                  <td className="p-3 text-center"><div className="h-5 bg-slate-200 rounded w-16 mx-auto"></div></td>
                  <td className="p-3 text-center"><div className="h-6 bg-slate-200 rounded w-16 mx-auto"></div></td>
                </tr>
              ))
            ) : (
              filteredTasks.map((task) => {
              const unreadRequests = (task.requests || []).filter(
                (req) => !req.read
              ).length;

              const assignerName = typeof task.assignedBy === "object" ? task.assignedBy.name : (task.assignedBy || "Supreme Admin");
              const commentText = task.latestComment || (task.requests && task.requests.length > 0 ? task.requests[task.requests.length - 1]?.message : "No comments");

              const canDelete =
                role === "Supreme" ||
                role === "Manager" ||
                String(task.assignedBy?._id || task.assignedBy?.id) === String(admin?._id || admin?.id);

              const isScheduled = task.deliveryType === "scheduled" || task.status === "SCHEDULED";

              return (
                <tr
                  key={task._id || task.id}
                  className="border-t border-slate-100 hover:bg-slate-50"
                >
                  <td className="p-3 font-medium text-slate-800">
                    {task.title}
                  </td>
                  <td className="p-3 text-slate-600 font-medium">
                    {task.assignedTo?.name || "N/A"}
                  </td>
                  <td className="p-3 text-slate-600 font-medium">
                    {assignerName}
                  </td>
                  <td className="p-3 text-slate-600">
                    {isScheduled ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-purple-100 text-purple-800 border border-purple-200/80" title={task.scheduledAt ? `Scheduled for ${new Date(task.scheduledAt).toLocaleString()}` : "Scheduled Task"}>
                        <Clock size={12} />
                        {task.scheduledAt ? new Date(task.scheduledAt).toLocaleDateString("en-CA") + " " + new Date(task.scheduledAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "Scheduled"}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200/80">
                        <Send size={12} />
                        Immediate
                      </span>
                    )}
                  </td>
                  <td className="p-3 text-slate-600 max-w-[200px] truncate" title={commentText}>
                    {commentText}
                  </td>
                  <td className="p-3 text-slate-600">
                    {formatDate(task.createdAt)}
                  </td>
                  <td className="p-3 text-slate-600">
                    {formatDate(task.dueDate)}
                  </td>
                  <td className="p-3 text-center">
                    <span
                      className={`px-3 py-1 text-xs font-semibold rounded-full ${
                        priorityColors[task.priority] || "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {task.priority}
                    </span>
                  </td>
                  <td className="p-3 text-center">
                    <span
                      className={`px-3 py-1 text-xs font-semibold rounded-full ${
                        statusColors[task.status] || "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {task.status}
                    </span>
                  </td>
                  <td className="p-3 text-center">
                    <div className="flex justify-center items-center gap-2">
                      <button
                        onClick={() => openDetailsModal(task)}
                        className="relative text-blue-500 hover:text-blue-700 p-1"
                        title="View Details & Comments"
                      >
                        <Eye size={18} />
                        {unreadRequests > 0 && (
                          <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-xs text-white">
                            {unreadRequests}
                          </span>
                        )}
                      </button>
                      {canDelete && (
                        <button
                          onClick={() => handleDeleteTask(task)}
                          className="text-red-500 hover:text-red-700 p-1 transition-colors"
                          title="Delete Task"
                        >
                          <Trash2 size={18} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            }))}
          </tbody>
        </table>
      </div>
    </div>
  );

  // --- RENDER LOGIC ---
  if (role === "Supreme") {
    // SUPREME ADMIN VIEW
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <CreateTaskModal
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          onTaskCreated={handleTaskCreated}
          loggedInAdminName={admin.name}
          admin={admin}
        />
        <TaskDetailsModal
          isOpen={isDetailsModalOpen}
          onClose={() => {
            activeModalTaskRef.current = null;
            setIsDetailsModalOpen(false);
            if (setSelectedTask) setSelectedTask(null);
          }}
          task={selectedTask}
          admin={admin}
          onTaskUpdated={handleTaskUpdated}
        />
        <DeleteTaskModal
          isOpen={isDeleteModalOpen}
          onClose={() => setIsDeleteModalOpen(false)}
          onConfirm={confirmDeleteTask}
          taskTitle={taskToDelete?.title}
        />
        <CreateDailyUpdateModal
          isOpen={isCreateUpdateModalOpen}
          onClose={() => {
            setIsCreateUpdateModalOpen(false);
            setEditingUpdate(null);
          }}
          onUpdateCreated={handleUpdateCreated}
          onUpdateEdited={handleUpdateEdited}
          admin={admin}
          existingUpdate={editingUpdate}
        />

        <header className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
          <h1 className="text-3xl font-bold text-slate-800">Task Management</h1>
          <div className="flex gap-2">
            <button
              onClick={() => setActiveTab("assignTasks")}
              className={`px-4 py-2 rounded-lg ${
                activeTab === "assignTasks"
                  ? "bg-indigo-600 text-white"
                  : "bg-slate-200 text-slate-800"
              }`}
            >
              Assign Tasks
            </button>
            <button
              onClick={() => setActiveTab("dailyUpdates")}
              className={`px-4 py-2 rounded-lg ${
                activeTab === "dailyUpdates"
                  ? "bg-indigo-600 text-white"
                  : "bg-slate-200 text-slate-800"
              }`}
            >
              Daily Updates
            </button>
          </div>
        </header>
        {activeTab === "assignTasks" && <AssignTaskView />}
        {activeTab === "dailyUpdates" && (
          <div>
            <div className="bg-white rounded-2xl p-5 shadow-sm border mb-6 relative z-20 overflow-visible">
              <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div>
                  <h3 className="text-xl font-bold text-slate-800">
                    Daily Updates Report
                  </h3>
                  <p className="text-sm text-slate-500 mt-1">
                    Review daily updates from staff members.
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto ml-auto">
                  <div className="w-full sm:w-64 relative z-30">
                    <SearchableDropdown
                      value={selectedAdminForDailyUpdates}
                      onChange={(opt) =>
                        setSelectedAdminForDailyUpdates(
                          opt || { value: "all", label: "All Staff" }
                        )
                      }
                      options={admins}
                      placeholder="All Staff"
                    />
                  </div>
                  <div className="flex items-center bg-white px-3 py-2 rounded-lg border w-full sm:w-auto">
                    <Calendar className="w-4 h-4 text-slate-400" />
                    <input
                      type="date"
                      value={dateRange.startDate}
                      onChange={(e) =>
                        setDateRange({ ...dateRange, startDate: e.target.value })
                      }
                      className="bg-transparent outline-none ml-2 text-sm w-full"
                    />
                  </div>
                  <div className="flex items-center bg-white px-3 py-2 rounded-lg border w-full sm:w-auto">
                    <Calendar className="w-4 h-4 text-slate-400" />
                    <input
                      type="date"
                      value={dateRange.endDate}
                      onChange={(e) =>
                        setDateRange({ ...dateRange, endDate: e.target.value })
                      }
                      className="bg-transparent outline-none ml-2 text-sm w-full"
                    />
                  </div>
                  <button
                    onClick={handleExport}
                    className="px-4 py-3 bg-indigo-600 text-white rounded-lg flex items-center gap-2 hover:bg-indigo-700 transition-all cursor-pointer shrink-0"
                  >
                    <FileDown className="w-4 h-4" />
                    <span>Export</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full text-sm">
                <thead className="bg-slate-100 text-slate-600">
                  <tr>
                    <th className="p-3 text-left font-semibold">Date</th>
                    <th className="p-3 text-left font-semibold">Name</th>
                    <th className="p-3 text-left font-semibold">
                      Assigned By
                    </th>
                    <th className="p-3 text-left font-semibold">
                      Task Details
                    </th>
                    <th className="p-3 text-left font-semibold">Comments</th>
                    {!isSupremeAdmin && (
                      <th className="p-3 text-center font-semibold">Actions</th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {isDailyUpdatesLoading ? (
                    <tr>
                      <td colSpan={isSupremeAdmin ? 5 : 6} className="p-8 text-center text-slate-500">
                        <div className="flex items-center justify-center gap-2">
                          <div className="w-5 h-5 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                          <span>Loading daily updates...</span>
                        </div>
                      </td>
                    </tr>
                  ) : dailyUpdatesError ? (
                    <tr>
                      <td colSpan={isSupremeAdmin ? 5 : 6} className="p-8 text-center text-red-500">
                        <p className="font-medium">{dailyUpdatesError}</p>
                        <button
                          onClick={() => {
                            setSelectedAdminForDailyUpdates((prev) => ({ ...prev }));
                          }}
                          className="mt-2 inline-flex items-center text-xs font-semibold text-indigo-600 hover:text-indigo-800 underline cursor-pointer"
                        >
                          Retry
                        </button>
                      </td>
                    </tr>
                  ) : (
                    <>
                      {allDailyUpdates.map((update) => (
                        <tr
                          key={update._id || update.id}
                          className="border-t border-slate-100 hover:bg-slate-50"
                        >
                          <td className="p-3 text-slate-600 whitespace-nowrap">
                            {formatDate(update.date)}
                          </td>
                          <td className="p-3 font-medium text-slate-800">
                            {update.adminId?.name || "Staff Member"}
                          </td>
                          <td className="p-3 text-slate-600">
                            {update.assignedBy || "Admin"}
                          </td>
                          <td className="p-3 text-slate-600">
                            {update.taskDetails}
                          </td>
                          <td className="p-3 text-slate-600">{update.comments || "No comments"}</td>
                          {!isSupremeAdmin && (
                            <td className="p-3 text-center">
                              <div className="flex items-center justify-center gap-2">
                                <button
                                  onClick={() => openEditUpdateModal(update)}
                                  className="text-slate-500 hover:text-indigo-600 p-1 cursor-pointer transition-colors"
                                  title="Edit Update"
                                >
                                  <Pencil size={18} />
                                </button>
                                <button
                                  onClick={() => handleDeleteDailyUpdate(update._id || update.id)}
                                  className="text-red-500 hover:text-red-700 p-1 cursor-pointer transition-colors"
                                  title="Delete Record"
                                >
                                  <Trash2 size={18} />
                                </button>
                              </div>
                            </td>
                          )}
                        </tr>
                      ))}
                      {allDailyUpdates.length === 0 && (
                        <tr>
                          <td
                            colSpan={isSupremeAdmin ? 5 : 6}
                            className="p-8 text-center text-slate-500"
                          >
                            No records for this selection.
                          </td>
                        </tr>
                      )}
                    </>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </motion.div>
    );
  } else {
    // NORMAL ADMIN VIEW (Manager or Employee)
    const pendingTasks = tasks.filter(
      (task) => task.status === "Pending"
    ).length;
    const inProgressTasks = tasks.filter(
      (task) => task.status === "In Progress"
    ).length;
    const completedTasks = tasks.filter(
      (task) => task.status === "Completed"
    ).length;

    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <CreateDailyUpdateModal
          isOpen={isCreateUpdateModalOpen}
          onClose={() => {
            setIsCreateUpdateModalOpen(false);
            setEditingUpdate(null);
          }}
          onUpdateCreated={handleUpdateCreated}
          onUpdateEdited={handleUpdateEdited}
          admin={admin}
          existingUpdate={editingUpdate}
        />
        {/* Modals for Manager Actions */}
        <CreateTaskModal
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          onTaskCreated={handleTaskCreated}
          loggedInAdminName={admin.name}
          admin={admin}
        />
        <TaskDetailsModal
          isOpen={isDetailsModalOpen}
          onClose={() => {
            setIsDetailsModalOpen(false);
            setSelectedTask(null);
          }}
          task={selectedTask}
          admin={admin}
          onTaskUpdated={handleTaskUpdated}
        />
        
        <header className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
          <h1 className="text-3xl font-bold text-slate-800">My Tasks</h1>
          <div className="flex gap-2">
            <button
              onClick={() => setActiveTab("assignedTasks")}
              className={`px-4 py-2 rounded-lg ${
                activeTab === "assignedTasks"
                  ? "bg-indigo-600 text-white"
                  : "bg-slate-200 text-slate-800"
              }`}
            >
              Assigned Tasks
            </button>
            {isManager && (
              <button
                onClick={() => setActiveTab("assignTasks")}
                className={`px-4 py-2 rounded-lg ${
                  activeTab === "assignTasks"
                    ? "bg-indigo-600 text-white"
                    : "bg-slate-200 text-slate-800"
                }`}
              >
                Assign Tasks
              </button>
            )}
            <button
              onClick={() => setActiveTab("dailyUpdates")}
              className={`px-4 py-2 rounded-lg ${
                activeTab === "dailyUpdates"
                  ? "bg-indigo-600 text-white"
                  : "bg-slate-200 text-slate-800"
              }`}
            >
              Daily Updates
            </button>
          </div>
        </header>

        {activeTab === "assignTasks" && isManager && <AssignTaskView />}

        {activeTab === "assignedTasks" && (
          <div>
            {/* Progress Section */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <div
                onClick={() =>
                  setAssignedStatusFilter(
                    assignedStatusFilter === "Pending" ? "All" : "Pending"
                  )
                }
                className={`bg-yellow-100 border-l-4 border-yellow-500 text-yellow-700 p-4 rounded-lg shadow cursor-pointer transition-all hover:scale-[1.01] ${
                  assignedStatusFilter === "Pending" ? "ring-2 ring-yellow-500 shadow-md" : ""
                }`}
              >
                <div className="flex items-center">
                  <div className="p-2 bg-yellow-500 rounded-full text-white mr-4">
                    <svg
                      className="w-6 h-6"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                      ></path>
                    </svg>
                  </div>
                  <div>
                    <div className="text-sm font-medium text-yellow-600">
                      Pending
                    </div>
                    <div className="text-lg font-semibold">{pendingTasks}</div>
                  </div>
                </div>
              </div>
              <div
                onClick={() =>
                  setAssignedStatusFilter(
                    assignedStatusFilter === "In Progress" ? "All" : "In Progress"
                  )
                }
                className={`bg-blue-100 border-l-4 border-blue-500 text-blue-700 p-4 rounded-lg shadow cursor-pointer transition-all hover:scale-[1.01] ${
                  assignedStatusFilter === "In Progress" ? "ring-2 ring-blue-500 shadow-md" : ""
                }`}
              >
                <div className="flex items-center">
                  <div className="p-2 bg-blue-500 rounded-full text-white mr-4">
                    <svg
                      className="w-6 h-6"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M4 4v5h5"
                      ></path>
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M20 12A8 8 0 0112 20a8 8 0 01-8-8"
                      ></path>
                    </svg>
                  </div>
                  <div>
                    <div className="text-sm font-medium text-blue-600">
                      In Progress
                    </div>
                    <div className="text-lg font-semibold">
                      {inProgressTasks}
                    </div>
                  </div>
                </div>
              </div>
              <div
                onClick={() =>
                  setAssignedStatusFilter(
                    assignedStatusFilter === "Completed" ? "All" : "Completed"
                  )
                }
                className={`bg-green-100 border-l-4 border-green-500 text-green-700 p-4 rounded-lg shadow cursor-pointer transition-all hover:scale-[1.01] ${
                  assignedStatusFilter === "Completed" ? "ring-2 ring-green-500 shadow-md" : ""
                }`}
              >
                <div className="flex items-center">
                  <div className="p-2 bg-green-500 rounded-full text-white mr-4">
                    <svg
                      className="w-6 h-6"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M5 13l4 4L19 7"
                      ></path>
                    </svg>
                  </div>
                  <div>
                    <div className="text-sm font-medium text-green-600">
                      Completed
                    </div>
                    <div className="text-lg font-semibold">
                      {completedTasks}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Status Filter Bar */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6 bg-slate-50 p-4 rounded-xl border border-slate-200/80">
              <div className="flex items-center gap-3 w-full sm:w-auto">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                  <Filter size={14} className="text-indigo-600" /> Filter Status:
                </span>
                <select
                  id="task-status-filter"
                  name="assignedStatusFilter"
                  value={assignedStatusFilter}
                  onChange={(e) => setAssignedStatusFilter(e.target.value)}
                  className="h-10 px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none font-semibold text-slate-700 shadow-xs cursor-pointer"
                >
                  <option value="All">All Statuses ({tasks.length})</option>
                  <option value="Pending">Pending ({pendingTasks})</option>
                  <option value="In Progress">In Progress ({inProgressTasks})</option>
                  <option value="Completed">Completed ({completedTasks})</option>
                </select>
              </div>

              {assignedStatusFilter !== "All" && (
                <button
                  onClick={() => setAssignedStatusFilter("All")}
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded-lg border border-indigo-200/80 transition-colors"
                >
                  Clear Filter (Show All {tasks.length} Tasks)
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {displayAssignedTasks.map((task) => (
                <div
                  key={task._id}
                  className="bg-white rounded-xl shadow-md hover:shadow-lg border border-slate-200/80 flex flex-col justify-between transition-all duration-200"
                >
                  <div className="p-5">
                    <div className="flex justify-between items-start mb-2">
                      <h2 className="font-bold text-lg text-slate-800 pr-4">
                        {task.title}
                      </h2>
                      <span
                        className={`px-3 py-1 text-xs font-semibold rounded-full ${
                          priorityColors[task.priority]
                        }`}
                      >
                        {task.priority}
                      </span>
                    </div>
                    <p className="text-sm text-slate-600 mb-4 line-clamp-3">
                      {task.description}
                    </p>

                    <div className="space-y-2 text-sm text-slate-500">
                      <div className="flex items-center gap-2">
                        <User size={14} />
                        <span>
                          Assigned by:{" "}
                          <span className="font-semibold text-slate-700">
                            {task.assignedBy?.name || "Supreme Admin"}
                          </span>
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <MessageSquare size={14} />
                        <span className="truncate max-w-[200px]" title={task.latestComment || "No comments"}>
                          Comments:{" "}
                          <span className="font-semibold text-slate-700">
                            {task.latestComment || "No comments"}
                          </span>
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Calendar size={14} />
                        <span>
                          Created At:{" "}
                          <span className="font-semibold text-slate-700">
                            {formatDate(task.createdAt)}
                          </span>
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Calendar size={14} />
                        <span>
                          Due Date:{" "}
                          <span className="font-semibold text-slate-700">
                            {formatDate(task.dueDate)}
                          </span>
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-slate-50/70 p-4 border-t border-slate-200 mt-4 flex justify-between items-center">
                    <span
                      className={`px-3 py-1 text-sm font-semibold rounded-full ${
                        statusColors[task.status] || "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {task.status}
                    </span>
                    <div className="flex items-center gap-2">
                      <select
                        value={task.status}
                        onChange={(e) =>
                          handleStatusChange(task._id || task.id, e.target.value)
                        }
                        className="p-1 border-slate-300 rounded-md text-sm focus:ring-2 focus:ring-indigo-300 bg-white"
                      >
                        <option>Pending</option>
                        <option>In Progress</option>
                        <option>Completed</option>
                      </select>
                      <button
                        onClick={() => openRequestModal(task)}
                        className="px-3 py-1.5 bg-white border border-slate-300 text-slate-700 rounded-md text-sm hover:bg-slate-100 transition"
                      >
                        Make Request
                      </button>
                      {(role === "Supreme" || role === "Manager" || String(task.assignedBy?._id || task.assignedBy?.id) === String(admin?._id || admin?.id)) && (
                        <button
                          onClick={() => handleDeleteTask(task)}
                          className="text-red-500 hover:text-red-700 p-1.5 rounded-md hover:bg-red-50 transition"
                          title="Delete Task"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {tasks.length > 0 && displayAssignedTasks.length === 0 && (
              <div className="text-center flex flex-col justify-center items-center py-12 bg-slate-50 rounded-xl border border-slate-200/80">
                <h3 className="text-base font-semibold text-slate-700">
                  No tasks found with status "{assignedStatusFilter}"
                </h3>
                <p className="text-xs text-slate-500 mt-1 mb-3">
                  Try changing your status filter selection.
                </p>
                <button
                  onClick={() => setAssignedStatusFilter("All")}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-xs font-semibold hover:bg-indigo-700 transition"
                >
                  Show All Tasks ({tasks.length})
                </button>
              </div>
            )}

            {tasks.length === 0 && (
              <div className="text-center flex flex-col justify-center items-center py-16 bg-slate-50 rounded-lg">
                <DotLottieReact
                  className="h-100 w-75 md:w-100"
                  src={boo}
                  loop
                  autoplay
                />
                <h3 className="text-lg font-semibold text-slate-700">
                  No tasks assigned!
                </h3>
                <p className="text-slate-500 mt-1">You're all caught up.</p>
              </div>
            )}
          </div>
        )}

        {activeTab === "dailyUpdates" && (
          <div>
            <div className="flex justify-end mb-4">
              <button
                onClick={() => setIsCreateUpdateModalOpen(true)}
                className="flex items-center justify-center gap-2 bg-indigo-600 text-white px-5 py-2.5 rounded-lg shadow-md hover:bg-indigo-700 transition"
              >
                <Plus size={20} />
                <span>Update Sheet</span>
              </button>
            </div>
            <div className="bg-white rounded-lg border border-slate-200 overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-800 text-white">
                    <tr>
                      <th className="p-3 text-left font-semibold">Date</th>
                      <th className="p-3 text-left font-semibold">
                        Assigned By
                      </th>
                      <th className="p-3 text-left font-semibold">
                        Task Details
                      </th>
                      <th className="p-3 text-left font-semibold">Comments</th>
                      <th className="p-3 text-left font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedDailyUpdates.map((update) => (
                      <tr
                        key={update._id || update.id}
                        className="border-t border-slate-100 hover:bg-slate-50 transition-colors"
                      >
                        <td className="p-3 text-slate-600 whitespace-nowrap">
                          {formatDate(update.date)}
                        </td>
                        <td className="p-3 text-slate-600 font-medium whitespace-nowrap">
                          {update.assignedBy || "Admin"}
                        </td>
                        <td className="p-3 font-medium text-slate-800">
                          {update.taskDetails}
                        </td>
                        <td className="p-3 text-slate-600">{update.comments || "No comments"}</td>
                        <td className="p-3 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => openEditUpdateModal(update)}
                              className="text-slate-500 hover:text-indigo-600 p-1 rounded hover:bg-slate-100 transition cursor-pointer"
                              title="Edit Update"
                            >
                              <Pencil size={18} />
                            </button>
                            <button
                              onClick={() => handleDeleteDailyUpdate(update._id || update.id)}
                              className="text-red-500 hover:text-red-700 p-1 rounded hover:bg-red-50 transition cursor-pointer"
                              title="Delete Update"
                            >
                              <Trash2 size={18} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {sortedDailyUpdates.length === 0 && (
                  <div className="text-center py-16 bg-slate-50 rounded-lg">
                    <h3 className="text-lg font-semibold text-slate-700">
                      No daily updates yet.
                    </h3>
                    <p className="text-slate-500 mt-1">
                      Click "Update Sheet" to add your first update.
                    </p>
                  </div>
                )}
              </div>

              {/* Pagination Controls */}
              <div className="p-4 border-t border-slate-200 bg-white flex flex-col sm:flex-row items-center justify-between gap-4">
                {/* Record Count */}
                <div className="text-xs sm:text-sm text-slate-500 font-medium order-2 sm:order-1 text-center sm:text-left">
                  {totalDailyUpdateRecords > 0 ? (
                    <>
                      Showing <span className="font-semibold text-slate-700">{startRecordDailyUpdates}</span>–
                      <span className="font-semibold text-slate-700">{endRecordDailyUpdates}</span> of{" "}
                      <span className="font-semibold text-slate-700">{totalDailyUpdateRecords}</span> records
                    </>
                  ) : (
                    "Showing 0 records"
                  )}
                </div>

                {/* Navigation Controls */}
                {totalDailyUpdatePages > 1 ? (
                  <div className="flex items-center gap-1 sm:gap-1.5 order-1 sm:order-2 flex-wrap justify-center">
                    {/* Previous Button */}
                    <button
                      type="button"
                      disabled={safeDailyUpdatesPage <= 1}
                      onClick={() => handleDailyUpdatesPageChange(safeDailyUpdatesPage - 1)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs sm:text-sm font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-white transition cursor-pointer shadow-2xs"
                      aria-label="Previous Page"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      <span className="hidden sm:inline">Previous</span>
                    </button>

                    {/* Page Numbers */}
                    <div className="flex items-center gap-1">
                      {dailyUpdatesPaginationRange.map((pageNumber, idx) => {
                        if (pageNumber === "...") {
                          return (
                            <span
                              key={`ellipsis-${idx}`}
                              className="w-8 h-8 flex items-center justify-center text-xs text-slate-400 select-none"
                            >
                              …
                            </span>
                          );
                        }

                        const isCurrent = pageNumber === safeDailyUpdatesPage;
                        return (
                          <button
                            key={`page-${pageNumber}`}
                            type="button"
                            onClick={() => handleDailyUpdatesPageChange(pageNumber)}
                            aria-current={isCurrent ? "page" : undefined}
                            className={`w-8 h-8 sm:w-9 sm:h-9 text-xs sm:text-sm font-semibold rounded-lg transition cursor-pointer flex items-center justify-center ${
                              isCurrent
                                ? "bg-indigo-600 text-white shadow-xs"
                                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-transparent"
                            }`}
                          >
                            {pageNumber}
                          </button>
                        );
                      })}
                    </div>

                    {/* Next Button */}
                    <button
                      type="button"
                      disabled={safeDailyUpdatesPage >= totalDailyUpdatePages}
                      onClick={() => handleDailyUpdatesPageChange(safeDailyUpdatesPage + 1)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs sm:text-sm font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-white transition cursor-pointer shadow-2xs"
                      aria-label="Next Page"
                    >
                      <span className="hidden sm:inline">Next</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                ) : totalDailyUpdateRecords > 0 ? (
                  <div className="flex items-center gap-1 sm:gap-1.5 order-1 sm:order-2 flex-wrap justify-center opacity-40">
                    <button
                      type="button"
                      disabled
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs sm:text-sm font-medium rounded-lg border border-slate-200 bg-white text-slate-400 cursor-not-allowed"
                      aria-label="Previous Page"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      <span className="hidden sm:inline">Previous</span>
                    </button>
                    <button
                      type="button"
                      disabled
                      className="w-8 h-8 sm:w-9 sm:h-9 text-xs sm:text-sm font-semibold rounded-lg bg-indigo-600 text-white shadow-xs cursor-default flex items-center justify-center"
                    >
                      1
                    </button>
                    <button
                      type="button"
                      disabled
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs sm:text-sm font-medium rounded-lg border border-slate-200 bg-white text-slate-400 cursor-not-allowed"
                      aria-label="Next Page"
                    >
                      <span className="hidden sm:inline">Next</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        )}

        <RequestModal
          isOpen={isRequestModalOpen}
          onClose={() => {
            activeModalTaskRef.current = null;
            setIsRequestModalOpen(false);
            setCurrentRequestTask(null);
            if (setSelectedTask) setSelectedTask(null);
          }}
          task={currentRequestTask || selectedTask}
          admin={admin}
          onTaskUpdated={handleTaskUpdated}
        />
      </motion.div>
    );
  }
};

export default TasksSection;
