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
  ClipboardList,
  ClipboardCheck,
  CheckCircle2,
  Zap,
  ArrowRight,
  X,
} from "lucide-react";
import CreateTaskModal from "../tasks/CreateTaskModal";
import RequestModal from "../tasks/RequestModal";
import TaskDetailsModal from "../tasks/TaskDetailsModal";
import DeleteTaskModal from "../modals/DeleteTaskModal";
import SearchableDropdown from "../attendance/SearchableDropdown";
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
  const isTeamLead = Boolean(admin?.isTeamLead) && !isSupremeAdmin;
  const userKey = admin?._id || admin?.email || "global";
  const cacheKey = `tasks:${role}:${isTeamLead ? "tl" : "emp"}:${userKey}`;
  const initialCache = getCache(cacheKey, userKey);
  const hasCache = !!initialCache;

  const [tasks, setTasks] = useState(() => ensureArray(initialCache?.tasks));
  const [createdTasks, setCreatedTasks] = useState(() => ensureArray(initialCache?.createdTasks));
  const [dailyUpdates, setDailyUpdates] = useState(() => ensureArray(initialCache?.dailyUpdates));
  const [loading, setLoading] = useState(!hasCache);
  const [, setRefreshing] = useState(hasCache);
  const [subordinates, setSubordinates] = useState(() => ensureArray(initialCache?.subordinates));
  const [admins, setAdmins] = useState(() => ensureArray(initialCache?.admins));
  const [, setUserIdToNameMap] = useState(() => initialCache?.userIdToNameMap || {});
  const [dailyUpdatesView, setDailyUpdatesView] = useState("my"); // "my" | "team"

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [isRequestModalOpen, setIsRequestModalOpen] = useState(false);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [taskToDelete, setTaskToDelete] = useState(null);
  const [currentRequestTask, setCurrentRequestTask] = useState(null);
  const [currentDetailsTask, setCurrentDetailsTask] = useState(null);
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
  const [assignedSearchQuery, setAssignedSearchQuery] = useState("");

  const displayAssignedTasks = useMemo(() => {
    const taskList = ensureArray(tasks);
    const q = assignedSearchQuery.toLowerCase().trim();
    return taskList.filter((task) => {
      const statusOk =
        assignedStatusFilter === "All" || task?.status === assignedStatusFilter;
      if (!statusOk) return false;
      if (!q) return true;
      const title = (task?.title || "").toLowerCase();
      const desc = (task?.description || "").toLowerCase();
      const assigner = (task?.assignedBy?.name || "").toLowerCase();
      return title.includes(q) || desc.includes(q) || assigner.includes(q);
    });
  }, [tasks, assignedStatusFilter, assignedSearchQuery]);

  const activeModalTaskRef = useRef(null);
  const lastAutoOpenedTaskRef = useRef(null);

  useEffect(() => {
    const taskId = selectedTask?._id || selectedTask?.id;
    if (taskId && lastAutoOpenedTaskRef.current !== selectedTask) {
      lastAutoOpenedTaskRef.current = selectedTask;
      const myIdStr = String(admin?._id || admin?.id || "");
      const assignerIdStr = String(
        selectedTask.assignedBy?._id || selectedTask.assignedBy?.id || selectedTask.assignedBy || ""
      );
      if (role === "Supreme" || (isTeamLead && myIdStr && assignerIdStr === myIdStr)) {
        openDetailsModal(selectedTask);
      } else {
        openRequestModal(selectedTask);
      }
    } else if (!selectedTask) {
      lastAutoOpenedTaskRef.current = null;
    }
  }, [selectedTask, role, isTeamLead, admin]);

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
        // Normal User (Team Lead or Regular Employee)
        try {
          // Fetch ALL endpoints in a SINGLE parallel batch to eliminate waterfall latency!
          const [subordinatesRes, tasksRes, updatesRes, createdTasksRes] =
            await Promise.all([
              isTeamLead
                ? axios.get("/admin/subordinates").catch(() => ({ data: { data: [] } }))
                : Promise.resolve({ data: { data: [] } }),
              axios.get("/tasks").catch(() => ({ data: [] })),
              axios.get("/daily-updates").catch(() => ({ data: [] })),
              isTeamLead
                ? axios.get("/tasks?type=assigned_by").catch(() => ({ data: [] }))
                : Promise.resolve({ data: [] }),
            ]);

          if (!isMounted) return;

          const subs = ensureArray(subordinatesRes.data);
          setSubordinates(subs);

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
  }, [role, admin, isTeamLead, cacheKey, userKey]);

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
          const assignedToId = String(task.assignedTo?._id || task.assignedTo?.id || task.assignedTo || "");
          const assignedById = String(task.assignedBy?._id || task.assignedBy?.id || task.assignedBy || "");
          const myId = String(userId);

          if (role === "Supreme" || (assignedToId === myId && task.status !== "SCHEDULED")) {
            setTasks((prev) => upsertTask(prev, task));
          }
          if (assignedById === myId) {
            setCreatedTasks((prev) => upsertTask(prev, task));
          }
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
        if (role === "Supreme") {
          axios.get("/tasks").then((res) => {
            setTasks(ensureArray(res.data));
          }).catch(() => {});
        } else {
          Promise.all([
            axios.get("/tasks?type=assigned_to"),
            axios.get("/tasks?type=assigned_by"),
          ]).then(([assignedRes, createdRes]) => {
            setTasks(ensureArray(assignedRes.data));
            setCreatedTasks(ensureArray(createdRes.data));
          }).catch(() => {});
        }
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      supabase.removeChannel(userChannel);
      if (supremeChannel) supabase.removeChannel(supremeChannel);
    };
  }, [admin, role]);

  // Separate effect for Supreme & Team Lead Daily Updates filtering
  useEffect(() => {
    const shouldFetchTeamUpdates =
      role === "Supreme" || (isTeamLead && dailyUpdatesView === "team");
    if (shouldFetchTeamUpdates) {
      const fetchId = ++dailyUpdatesFetchIdRef.current;
      setIsDailyUpdatesLoading(true);
      setDailyUpdatesError(null);

      const adminVal =
        typeof selectedAdminForDailyUpdates === "object"
          ? selectedAdminForDailyUpdates?.value
          : selectedAdminForDailyUpdates;
      const filterAdminId = !adminVal || adminVal === "all" ? "" : adminVal;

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
  }, [role, isTeamLead, dailyUpdatesView, selectedAdminForDailyUpdates, dateRange]);

  const handleTaskCreated = (newTask) => {
    if (role === "Supreme") {
      setTasks((prevTasks) => upsertTask(prevTasks, newTask));
    } else {
      setCreatedTasks((prevTasks) => upsertTask(prevTasks, newTask));
    }
  };

  const handleTaskUpdated = (updatedTask) => {
    if (!updatedTask) return;
    const updatedId = String(updatedTask._id || updatedTask.id);
    setTasks((prevTasks) =>
      prevTasks.map((task) =>
        String(task._id || task.id) === updatedId ? { ...task, ...updatedTask } : task
      )
    );
    setCreatedTasks((prevTasks) =>
      prevTasks.map((task) =>
        String(task._id || task.id) === updatedId ? { ...task, ...updatedTask } : task
      )
    );
    if (isDetailsModalOpen && setSelectedTask) {
      lastAutoOpenedTaskRef.current = updatedTask;
      setSelectedTask(updatedTask);
    }
    if (
      currentDetailsTask &&
      String(currentDetailsTask._id || currentDetailsTask.id) ===
        String(updatedTask._id || updatedTask.id)
    ) {
      setCurrentDetailsTask(updatedTask);
    }
    if (
      currentRequestTask &&
      String(currentRequestTask._id || currentRequestTask.id) ===
        String(updatedTask._id || updatedTask.id)
    ) {
      setCurrentRequestTask(updatedTask);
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

  const openEditTaskModal = (task) => {
    setEditingTask(task);
    setIsCreateModalOpen(true);
  };

  const openEditUpdateModal = (update) => {
    setEditingUpdate(update);
    setIsCreateUpdateModalOpen(true);
  };

  const handleStatusChange = async (taskId, newStatus) => {
    const previousTasks = tasks;
    try {
      setTasks(
        tasks.map((task) =>
          task._id === taskId ? { ...task, status: newStatus } : task
        )
      );
      await axios.put(`/tasks/${taskId}/status`, { status: newStatus });
    } catch (err) {
      console.error("Failed to update task status", err);
      setTasks(previousTasks);
      alert(err.response?.data?.message || "Failed to update task status.");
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
      }
    } catch (err) {
      console.error("Failed to mark requests as read", err);
    }
  };

  const openDetailsModal = async (task) => {
    if (!task) return;
    const targetId = task._id || task.id;
    activeModalTaskRef.current = targetId;
    setIsRequestModalOpen(false);
    setCurrentDetailsTask(task);
    if (setSelectedTask) {
      lastAutoOpenedTaskRef.current = task;
      setSelectedTask(task);
    }
    setIsDetailsModalOpen(true);
    window.dispatchEvent(
      new CustomEvent("taskRequestsRead", { detail: { taskId: targetId } })
    );
    try {
      let res;
      try {
        res = await axios.post(`/tasks/${targetId}/notifications/read`);
      } catch {
        res = await axios.put(`/tasks/${targetId}/requests/mark-read`);
      }
      if (activeModalTaskRef.current !== targetId) return;
      const updatedTask = res.data?.task || res.data;
      if (updatedTask?._id || updatedTask?.id) {
        const updatedId = updatedTask._id || updatedTask.id;
        setTasks((prevTasks) =>
          prevTasks.map((t) => ((t._id || t.id) === updatedId ? updatedTask : t))
        );
        setCreatedTasks((prevTasks) =>
          prevTasks.map((t) => ((t._id || t.id) === updatedId ? updatedTask : t))
        );
        setCurrentDetailsTask(updatedTask);
        if (setSelectedTask) {
          lastAutoOpenedTaskRef.current = updatedTask;
          setSelectedTask(updatedTask);
        }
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



  const assignTaskDropdownOptions = useMemo(() => {
    if (role === "Supreme") return admins;
    return [
      { value: "all", label: isTeamLead ? "All Candidates" : "All Staff" },
      ...subordinates.map((s) => ({ value: s._id || s.id, label: s.name })),
    ];
  }, [role, isTeamLead, admins, subordinates]);

  const assignTaskViewNode = (
    <div>
      {!isSupremeAdmin && isTeamLead && !loading && subordinates.length === 0 && (
        <div className="mb-5 p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-xs sm:text-sm">
          No team candidates are assigned to you yet. Ask your Super Admin to assign candidates under <strong>Security &amp; Roles</strong> so you can delegate tasks to them.
        </div>
      )}
      <button
        onClick={() => {
          setEditingTask(null);
          setIsCreateModalOpen(true);
        }}
        disabled={!isSupremeAdmin && isTeamLead && subordinates.length === 0}
        className="w-full md:w-auto flex items-center justify-center gap-2 bg-gradient-to-r from-[#018ffc] to-[#005bb5] hover:from-[#007fe0] hover:to-[#004ca3] text-white px-5 py-2.5 rounded-full shadow-sm shadow-blue-500/25 transition-all mb-6 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed font-semibold text-sm"
      >
        <Plus size={18} />
        <span>Create New Task</span>
      </button>
      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6 p-4 bg-white rounded-2xl border border-slate-200/80 shadow-2xs">
        <div className="relative">
          <Search
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            size={18}
          />
          <input
            id="task-search-input"
            name="searchQuery"
            type="text"
            placeholder="Search by title or description..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#018ffc]/20 focus:border-[#018ffc] outline-none text-sm transition-all"
          />
        </div>
        <div>
          <SearchableDropdown
            options={assignTaskDropdownOptions}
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
              const myIdStr = String(admin?._id || admin?.id || "");
              const unreadRequests = (task.requests || []).filter((req) => {
                const reqUserId = String(req.requestedBy?._id || req.requestedBy?.id || req.requestedBy || "");
                if (myIdStr && reqUserId === myIdStr) return false;
                return role === "Supreme" ? !req.readBySupreme : !req.readByNormal;
              }).length;

              const assignerName = typeof task.assignedBy === "object" ? task.assignedBy.name : (task.assignedBy || "Supreme Admin");
              const commentText = task.latestComment || (task.requests && task.requests.length > 0 ? task.requests[task.requests.length - 1]?.message : "No comments");

              const isAssignedByMe =
                String(task.assignedBy?._id || task.assignedBy?.id) ===
                String(admin?._id || admin?.id);

              const canEdit = isSupremeAdmin || (isTeamLead && isAssignedByMe);

              const canDelete = isSupremeAdmin || (isTeamLead && isAssignedByMe);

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
                      {canEdit && (
                        <button
                          onClick={() => openEditTaskModal(task)}
                          className="text-slate-500 hover:text-[#018ffc] p-1 transition-colors cursor-pointer"
                          title="Edit Task"
                        >
                          <Pencil size={18} />
                        </button>
                      )}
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
          onClose={() => {
            setIsCreateModalOpen(false);
            setEditingTask(null);
          }}
          onTaskCreated={handleTaskCreated}
          onTaskUpdated={handleTaskUpdated}
          loggedInAdminName={admin.name}
          admin={admin}
          existingTask={editingTask}
        />
        <TaskDetailsModal
          isOpen={isDetailsModalOpen}
          onClose={() => {
            activeModalTaskRef.current = null;
            setIsDetailsModalOpen(false);
            setCurrentDetailsTask(null);
            if (setSelectedTask) setSelectedTask(null);
          }}
          task={currentDetailsTask || selectedTask}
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

        {/* Hero Header Banner */}
        <div className="bg-gradient-to-r from-sky-50/90 via-blue-50/40 to-white rounded-3xl p-6 border border-sky-100 shadow-xs relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-4 relative z-10">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#018ffc] to-[#005bb5] text-white flex items-center justify-center shadow-lg shadow-blue-500/30 shrink-0">
              <ClipboardList className="w-7 h-7" />
            </div>
            <div>
              <h2 className="text-2xl font-black text-slate-900 tracking-tight">
                Task Management & Workflows
              </h2>
              <p className="text-sm text-slate-500 mt-0.5 font-normal">
                Assign deliverables, track status milestones, and audit daily updates
              </p>
            </div>
          </div>

          <div className="hidden lg:flex flex-col items-end relative z-10 text-right pr-2">
            <span className="text-xs font-bold text-slate-800 tracking-wide">
              Productivity & Execution
            </span>
            <span className="text-[11px] text-sky-600 font-medium">
              UDYVEXA Operations Engine
            </span>
          </div>
        </div>

        {/* Pill Tabs (Image 2 style) */}
        <div className="bg-white rounded-2xl p-1.5 shadow-2xs border border-slate-200/80 inline-flex gap-2 mb-6">
          <button
            onClick={() => setActiveTab("assignTasks")}
            className={`py-2 px-5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
              activeTab === "assignTasks"
                ? "bg-[#018ffc] text-white shadow-md shadow-blue-500/25"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-100 font-medium"
            }`}
          >
            Assign Tasks
          </button>
          <button
            onClick={() => setActiveTab("dailyUpdates")}
            className={`py-2 px-5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
              activeTab === "dailyUpdates"
                ? "bg-[#018ffc] text-white shadow-md shadow-blue-500/25"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-100 font-medium"
            }`}
          >
            Daily Updates
          </button>
        </div>
        {activeTab === "assignTasks" && assignTaskViewNode}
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
                    className="px-5 py-2.5 bg-gradient-to-r from-[#018ffc] to-[#005bb5] hover:from-[#007fe0] hover:to-[#004ca3] text-white rounded-full flex items-center gap-2 shadow-sm shadow-blue-500/25 transition-all cursor-pointer shrink-0 font-semibold text-xs sm:text-sm"
                  >
                    <FileDown className="w-4 h-4" />
                    <span>Export</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-slate-200/80 bg-white shadow-2xs">
              <table className="w-full text-sm">
                <thead className="bg-sky-50/60 text-slate-600 border-b border-slate-100">
                  <tr>
                    <th className="p-3 text-left font-semibold text-xs uppercase tracking-wider">Date</th>
                    <th className="p-3 text-left font-semibold text-xs uppercase tracking-wider">Name</th>
                    <th className="p-3 text-left font-semibold text-xs uppercase tracking-wider">
                      Assigned By
                    </th>
                    <th className="p-3 text-left font-semibold text-xs uppercase tracking-wider">
                      Task Details
                    </th>
                    <th className="p-3 text-left font-semibold text-xs uppercase tracking-wider">Comments</th>
                    {!isSupremeAdmin && (
                      <th className="p-3 text-center font-semibold text-xs uppercase tracking-wider">Actions</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {isDailyUpdatesLoading ? (
                    <tr>
                      <td colSpan={isSupremeAdmin ? 5 : 6} className="p-8 text-center text-slate-500">
                        <div className="flex items-center justify-center gap-2">
                          <div className="w-5 h-5 border-2 border-[#018ffc] border-t-transparent rounded-full animate-spin"></div>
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
                          className="mt-2 inline-flex items-center text-xs font-semibold text-[#018ffc] hover:text-[#005bb5] underline cursor-pointer"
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
                          className="border-t border-slate-100 hover:bg-sky-50/30 transition-colors"
                        >
                          <td className="p-3 text-slate-600 whitespace-nowrap">
                            {formatDate(update.date)}
                          </td>
                          <td className="p-3 font-semibold text-slate-800">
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
                                  className="text-slate-500 hover:text-[#018ffc] p-1 cursor-pointer transition-colors"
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
    // NORMAL ADMIN VIEW (Manager or Employee) — Command Header + Split Rail Workspace
    const totalTasksCount = tasks.length;
    const pendingTasks = tasks.filter((t) => t.status === "Pending").length;
    const inProgressTasks = tasks.filter((t) => t.status === "In Progress").length;
    const completedTasks = tasks.filter((t) => t.status === "Completed").length;

    const highPriorityCount = tasks.filter((t) => t.priority === "High").length;
    const mediumPriorityCount = tasks.filter((t) => t.priority === "Medium").length;
    const lowPriorityCount = tasks.filter((t) => t.priority === "Low").length;

    const completionPercent =
      totalTasksCount > 0 ? Math.round((completedTasks / totalTasksCount) * 100) : 0;
    const ringRadius = 26;
    const ringCircumference = 2 * Math.PI * ringRadius;
    const ringOffset =
      ringCircumference - (completionPercent / 100) * ringCircumference;

    const statusQueueItems = [
      { key: "All", label: "All Deliverables", count: totalTasksCount, dot: "bg-slate-400" },
      { key: "Pending", label: "Pending", count: pendingTasks, dot: "bg-amber-400" },
      { key: "In Progress", label: "In Progress", count: inProgressTasks, dot: "bg-[#1677E8]" },
      { key: "Completed", label: "Completed", count: completedTasks, dot: "bg-emerald-500" },
    ];

    const priorityStripeColors = {
      High: "bg-rose-500",
      Medium: "bg-amber-400",
      Low: "bg-emerald-500",
    };

    const isFiltered = assignedStatusFilter !== "All" || assignedSearchQuery.trim() !== "";

    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="w-full max-w-7xl mx-auto space-y-4"
      >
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
        <CreateTaskModal
          isOpen={isCreateModalOpen}
          onClose={() => {
            setIsCreateModalOpen(false);
            setEditingTask(null);
          }}
          onTaskCreated={handleTaskCreated}
          onTaskUpdated={handleTaskUpdated}
          loggedInAdminName={admin.name}
          admin={admin}
          existingTask={editingTask}
        />
        <TaskDetailsModal
          isOpen={isDetailsModalOpen}
          onClose={() => {
            activeModalTaskRef.current = null;
            setIsDetailsModalOpen(false);
            setCurrentDetailsTask(null);
            if (setSelectedTask) setSelectedTask(null);
          }}
          task={currentDetailsTask || selectedTask}
          admin={admin}
          onTaskUpdated={handleTaskUpdated}
        />
        <DeleteTaskModal
          isOpen={isDeleteModalOpen}
          onClose={() => setIsDeleteModalOpen(false)}
          onConfirm={confirmDeleteTask}
          taskTitle={taskToDelete?.title}
        />

        {/* SECTION A: Integrated Navy Command Header (Title + Tabs + Quick CTA) */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#092344] via-[#102B50] to-[#153969] px-5 sm:px-6 py-4 text-white shadow-sm border border-[#102B50]">
          <div className="absolute right-0 top-0 bottom-0 w-72 bg-gradient-to-l from-[#1677E8]/15 to-transparent pointer-events-none" />
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-[#1677E8] text-white flex items-center justify-center shadow-md shadow-blue-950/30 shrink-0">
                <ClipboardList className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2 className="text-lg sm:text-xl font-bold tracking-tight text-white truncate">
                  My Workspace Tasks
                </h2>
                <p className="text-xs text-sky-200/90 mt-0.5 truncate">
                  {admin?.name || "Employee"} &bull; {admin?.designation || admin?.role || "Staff"} &mdash; Track deliverables &amp; daily standups
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {/* Segmented Dark-Glass Tab Switcher */}
              <div className="inline-flex items-center bg-white/10 border border-white/15 rounded-xl p-1 gap-1">
                <button
                  type="button"
                  onClick={() => setActiveTab("assignedTasks")}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    activeTab === "assignedTasks"
                      ? "bg-[#1677E8] text-white shadow-xs"
                      : "text-sky-100/80 hover:text-white hover:bg-white/10"
                  }`}
                >
                  Assigned Tasks
                </button>
                {isTeamLead && (
                  <button
                    type="button"
                    onClick={() => setActiveTab("assignTasks")}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      activeTab === "assignTasks"
                        ? "bg-[#1677E8] text-white shadow-xs"
                        : "text-sky-100/80 hover:text-white hover:bg-white/10"
                    }`}
                  >
                    Assign Tasks
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setActiveTab("dailyUpdates")}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    activeTab === "dailyUpdates"
                      ? "bg-[#1677E8] text-white shadow-xs"
                      : "text-sky-100/80 hover:text-white hover:bg-white/10"
                  }`}
                >
                  Daily Updates
                </button>
              </div>
            </div>
          </div>
        </div>

        {activeTab === "assignTasks" && isTeamLead && assignTaskViewNode}

        {/* SECTION B: Split Two-Panel Assigned Tasks Workspace */}
        {activeTab === "assignedTasks" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            {/* LEFT PANEL: Task Overview & Filter Rail */}
            <aside className="lg:col-span-4 flex flex-col gap-4">
              {/* Completion Ring & Priority Summary Card */}
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
                      <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64">
                        <circle
                          cx="32"
                          cy="32"
                          r={ringRadius}
                          fill="none"
                          stroke="#EAF3FF"
                          strokeWidth="6"
                        />
                        <circle
                          cx="32"
                          cy="32"
                          r={ringRadius}
                          fill="none"
                          stroke="#1677E8"
                          strokeWidth="6"
                          strokeLinecap="round"
                          strokeDasharray={ringCircumference}
                          strokeDashoffset={ringOffset}
                        />
                      </svg>
                      <span className="absolute text-xs font-bold text-[#102B50] tabular-nums">
                        {completionPercent}%
                      </span>
                    </div>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Sprint Progress
                      </p>
                      <p className="text-base font-bold text-[#102B50] mt-0.5">
                        {completedTasks} of {totalTasksCount} Done
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {pendingTasks} pending &bull; {inProgressTasks} active
                      </p>
                    </div>
                  </div>
                </div>

                {/* Priority Breakdown Strip */}
                <div className="mt-3.5 pt-3 border-t border-slate-100 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-rose-50/70 border border-rose-100 px-2 py-1.5">
                    <p className="text-[10px] font-semibold text-rose-600 uppercase">High</p>
                    <p className="text-sm font-bold text-rose-800 tabular-nums">{highPriorityCount}</p>
                  </div>
                  <div className="rounded-xl bg-amber-50/70 border border-amber-100 px-2 py-1.5">
                    <p className="text-[10px] font-semibold text-amber-600 uppercase">Medium</p>
                    <p className="text-sm font-bold text-amber-800 tabular-nums">{mediumPriorityCount}</p>
                  </div>
                  <div className="rounded-xl bg-emerald-50/70 border border-emerald-100 px-2 py-1.5">
                    <p className="text-[10px] font-semibold text-emerald-600 uppercase">Low</p>
                    <p className="text-sm font-bold text-emerald-800 tabular-nums">{lowPriorityCount}</p>
                  </div>
                </div>
              </div>

              {/* Vertical Status Queue & Live Search */}
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-4 space-y-3 flex-1">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="assigned-task-search"
                    type="text"
                    value={assignedSearchQuery}
                    onChange={(e) => setAssignedSearchQuery(e.target.value)}
                    placeholder="Search assigned tasks..."
                    className="w-full pl-9 pr-8 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:border-[#1677E8] focus:ring-2 focus:ring-[#1677E8]/15 text-slate-700"
                  />
                  {assignedSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setAssignedSearchQuery("")}
                      aria-label="Clear search"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2 px-1">
                    Task Queue
                  </p>
                  <div className="space-y-1.5">
                    {statusQueueItems.map((item) => {
                      const active = assignedStatusFilter === item.key;
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => setAssignedStatusFilter(item.key)}
                          className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                            active
                              ? "bg-[#102B50] text-white shadow-xs"
                              : "bg-slate-50/80 hover:bg-[#EAF3FF] text-slate-700 hover:text-[#102B50]"
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            <span className={`w-2 h-2 rounded-full ${item.dot}`} />
                            <span>{item.label}</span>
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] tabular-nums ${
                              active
                                ? "bg-[#1677E8] text-white"
                                : "bg-white text-slate-600 border border-slate-200"
                            }`}
                          >
                            {item.count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </aside>

            {/* RIGHT PANEL: Deliverables Feed */}
            <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden flex flex-col">
              <div className="bg-gradient-to-r from-[#092344] to-[#102B50] px-4 sm:px-5 py-3 flex items-center justify-between gap-2 text-white">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-7 h-7 rounded-lg bg-[#1677E8] flex items-center justify-center shrink-0">
                    <Zap className="w-4 h-4 text-white" />
                  </div>
                  <h3 className="font-bold text-sm sm:text-base tracking-tight truncate">
                    {assignedStatusFilter === "All"
                      ? "All Assigned Deliverables"
                      : `${assignedStatusFilter} Deliverables`}
                  </h3>
                  <span className="px-2 py-0.5 rounded-full bg-white/15 text-[11px] font-semibold tabular-nums">
                    {displayAssignedTasks.length}
                  </span>
                </div>
                {isFiltered && (
                  <button
                    type="button"
                    onClick={() => {
                      setAssignedStatusFilter("All");
                      setAssignedSearchQuery("");
                    }}
                    className="text-xs font-semibold text-sky-200 hover:text-white cursor-pointer shrink-0"
                  >
                    Show All ({totalTasksCount})
                  </button>
                )}
              </div>

              <div className="p-4 sm:p-5 flex-1 flex flex-col">
                {loading ? (
                  <div className="space-y-3">
                    {Array.from({ length: 3 }).map((_, idx) => (
                      <div
                        key={idx}
                        className="h-28 rounded-xl bg-slate-100 animate-pulse"
                      />
                    ))}
                  </div>
                ) : displayAssignedTasks.length > 0 ? (
                  <div className="space-y-3">
                    {displayAssignedTasks.map((task) => {
                      const taskId = task._id || task.id;
                      const stripe =
                        priorityStripeColors[task.priority] || "bg-slate-400";
                      const canDelete =
                        isSupremeAdmin ||
                        (isTeamLead &&
                          String(task.assignedBy?._id || task.assignedBy?.id) ===
                            String(admin?._id || admin?.id));
                      const myIdStr = String(admin?._id || admin?.id || "");
                      const unreadRequests = (task.requests || []).filter((req) => {
                        const reqUserId = String(
                          req.requestedBy?._id || req.requestedBy?.id || req.requestedBy || ""
                        );
                        if (myIdStr && reqUserId === myIdStr) return false;
                        return role === "Supreme" ? !req.readBySupreme : !req.readByNormal;
                      }).length;
                      const commentText =
                        task.latestComment ||
                        (task.requests && task.requests.length > 0
                          ? task.requests[task.requests.length - 1]?.message
                          : "No comments");
                      return (
                        <div
                          key={taskId}
                          className="relative overflow-hidden rounded-xl border border-slate-200/80 bg-white hover:border-[#1677E8]/40 hover:shadow-sm transition-all flex"
                        >
                          <div className={`w-1.5 shrink-0 ${stripe}`} />
                          <div className="flex-1 p-4 min-w-0">
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <h4
                                    onClick={() => openDetailsModal(task)}
                                    className="text-sm sm:text-base font-bold text-[#102B50] hover:text-[#1677E8] break-words cursor-pointer transition-colors"
                                    title="Click to preview full task details"
                                  >
                                    {task.title}
                                  </h4>
                                  <span
                                    className={`px-2.5 py-0.5 text-[11px] font-semibold rounded-full ${
                                      priorityColors[task.priority] ||
                                      "bg-slate-100 text-slate-700"
                                    }`}
                                  >
                                    {task.priority}
                                  </span>
                                  <span
                                    className={`px-2.5 py-0.5 text-[11px] font-semibold rounded-full ${
                                      statusColors[task.status] ||
                                      "bg-slate-100 text-slate-700"
                                    }`}
                                  >
                                    {task.status}
                                  </span>
                                </div>
                                <p className="text-xs text-slate-600 mt-1.5 whitespace-pre-wrap break-words leading-relaxed">
                                  {task.description}
                                </p>
                              </div>
                            </div>

                            <div className="mt-3 pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500 min-w-0 flex-1">
                                <span className="inline-flex items-center gap-1 shrink-0">
                                  <User size={12} className="text-[#1677E8]" />
                                  <strong className="text-slate-700">
                                    {task.assignedBy?.name || "Supreme Admin"}
                                  </strong>
                                </span>
                                <span className="inline-flex items-center gap-1 shrink-0">
                                  <Calendar size={12} className="text-[#1677E8]" />
                                  Due{" "}
                                  <strong className="text-slate-700">
                                    {formatDate(task.dueDate)}
                                  </strong>
                                </span>
                                <span
                                  className="inline-flex items-start gap-1.5 min-w-0 break-words"
                                  title={commentText}
                                >
                                  <MessageSquare size={12} className="text-slate-400 shrink-0 mt-0.5" />
                                  <span className="break-words">{commentText}</span>
                                </span>
                              </div>

                              <div className="flex flex-wrap items-center gap-2 shrink-0">
                                <select
                                  value={task.status}
                                  onChange={(e) =>
                                    handleStatusChange(taskId, e.target.value)
                                  }
                                  aria-label={`Update status for ${task.title}`}
                                  className="px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-white focus:border-[#1677E8] outline-none cursor-pointer"
                                >
                                  <option value="Pending">Pending</option>
                                  <option value="In Progress">In Progress</option>
                                  <option value="Completed">Completed</option>
                                </select>
                                <button
                                  type="button"
                                  onClick={() => openDetailsModal(task)}
                                  className="relative inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200/80 border border-slate-200 text-[#102B50] rounded-lg text-xs font-semibold transition cursor-pointer"
                                  title="Preview full task details & discussion"
                                >
                                  <Eye size={14} className="text-[#1677E8]" />
                                  <span>View Details</span>
                                  {unreadRequests > 0 && (
                                    <span className="inline-flex h-4 min-w-[16px] px-1 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
                                      {unreadRequests}
                                    </span>
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openRequestModal(task)}
                                  className="px-3 py-1.5 bg-[#EAF3FF] hover:bg-[#d8e9ff] border border-sky-200/80 text-[#102B50] rounded-lg text-xs font-semibold transition cursor-pointer"
                                >
                                  Make Request
                                </button>
                                {canDelete && (
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteTask(task)}
                                    className="text-rose-500 hover:text-rose-700 p-1.5 rounded-lg hover:bg-rose-50 transition cursor-pointer"
                                    title="Delete Task"
                                  >
                                    <Trash2 size={15} />
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : totalTasksCount > 0 ? (
                  <div className="flex-1 flex flex-col items-center justify-center py-8 px-4 text-center rounded-xl bg-slate-50/90 border border-dashed border-slate-200">
                    <Filter className="w-7 h-7 text-slate-300 mx-auto mb-2" />
                    <h4 className="text-sm font-bold text-[#102B50]">
                      No tasks match this filter
                    </h4>
                    <p className="text-xs text-slate-500 mt-1 mb-3">
                      {assignedSearchQuery
                        ? `No results for "${assignedSearchQuery}" under ${assignedStatusFilter}.`
                        : `You have 0 tasks with status "${assignedStatusFilter}".`}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setAssignedStatusFilter("All");
                        setAssignedSearchQuery("");
                      }}
                      className="px-4 py-2 bg-[#1677E8] hover:bg-[#1264c9] text-white rounded-xl text-xs font-semibold transition cursor-pointer"
                    >
                      Show All Deliverables ({totalTasksCount})
                    </button>
                  </div>
                ) : (
                  <div className="flex-1 rounded-xl bg-[#F8FAFC] border border-dashed border-slate-200 p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-5">
                    <div className="flex flex-col sm:flex-row items-center gap-4 text-center sm:text-left">
                      <div className="w-16 h-16 rounded-2xl bg-[#EAF3FF] border border-sky-200/80 text-[#1677E8] flex items-center justify-center shrink-0 shadow-2xs">
                        <ClipboardCheck className="w-8 h-8" />
                      </div>
                      <div>
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#EAF3FF] text-[#1677E8] text-[11px] font-semibold mb-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Queue Clear</span>
                        </div>
                        <h4 className="text-base font-bold text-[#102B50]">
                          No Tasks Assigned Yet
                        </h4>
                        <p className="text-xs text-slate-500 mt-1 max-w-md">
                          You&apos;re all caught up with your deliverables. Keep your daily standup sheet up to date while awaiting new sprint items.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab("dailyUpdates")}
                      className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#102B50] hover:bg-[#163969] text-white text-xs font-semibold transition cursor-pointer"
                    >
                      <span>Open Daily Updates</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === "dailyUpdates" && (
          <div className="space-y-4">
            {isTeamLead && (
              <div className="bg-white rounded-2xl p-1.5 shadow-2xs border border-slate-200/80 inline-flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setDailyUpdatesView("my")}
                  className={`py-1.5 px-4 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    dailyUpdatesView === "my"
                      ? "bg-[#102B50] text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                  }`}
                >
                  My Standups
                </button>
                <button
                  type="button"
                  onClick={() => setDailyUpdatesView("team")}
                  className={`py-1.5 px-4 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    dailyUpdatesView === "team"
                      ? "bg-[#102B50] text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                  }`}
                >
                  Team Standups ({subordinates.length})
                </button>
              </div>
            )}

            {isTeamLead && dailyUpdatesView === "team" ? (
              <div>
                <div className="bg-white rounded-2xl p-5 shadow-sm border mb-6 relative z-20 overflow-visible">
                  <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                    <div>
                      <h3 className="text-xl font-bold text-slate-800">
                        Team Daily Updates Report
                      </h3>
                      <p className="text-sm text-slate-500 mt-1">
                        Review and export daily standups submitted by your assigned candidates.
                      </p>
                    </div>
                    <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto ml-auto">
                      <div className="w-full sm:w-64 relative z-30">
                        <SearchableDropdown
                          value={selectedAdminForDailyUpdates}
                          onChange={(opt) =>
                            setSelectedAdminForDailyUpdates(
                              opt || { value: "all", label: "All Candidates" }
                            )
                          }
                          options={assignTaskDropdownOptions}
                          placeholder="All Candidates"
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
                        type="button"
                        onClick={handleExport}
                        className="px-5 py-2.5 bg-gradient-to-r from-[#018ffc] to-[#005bb5] hover:from-[#007fe0] hover:to-[#004ca3] text-white rounded-full flex items-center gap-2 shadow-sm shadow-blue-500/25 transition-all cursor-pointer shrink-0 font-semibold text-xs sm:text-sm"
                      >
                        <FileDown className="w-4 h-4" />
                        <span>Export</span>
                      </button>
                    </div>
                  </div>
                </div>

                <div className="overflow-x-auto rounded-2xl border border-slate-200/80 bg-white shadow-2xs">
                  <table className="w-full text-sm">
                    <thead className="bg-[#102B50] text-white">
                      <tr>
                        <th className="p-3.5 text-left font-semibold text-xs uppercase tracking-wider">Date</th>
                        <th className="p-3.5 text-left font-semibold text-xs uppercase tracking-wider">Candidate</th>
                        <th className="p-3.5 text-left font-semibold text-xs uppercase tracking-wider">Assigned By</th>
                        <th className="p-3.5 text-left font-semibold text-xs uppercase tracking-wider">Task Details</th>
                        <th className="p-3.5 text-left font-semibold text-xs uppercase tracking-wider">Comments</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {isDailyUpdatesLoading ? (
                        <tr>
                          <td colSpan={5} className="p-8 text-center text-slate-500">
                            <div className="flex items-center justify-center gap-2">
                              <div className="w-5 h-5 border-2 border-[#018ffc] border-t-transparent rounded-full animate-spin"></div>
                              <span>Loading team standups...</span>
                            </div>
                          </td>
                        </tr>
                      ) : dailyUpdatesError ? (
                        <tr>
                          <td colSpan={5} className="p-8 text-center text-red-500">
                            <p className="font-medium">{dailyUpdatesError}</p>
                          </td>
                        </tr>
                      ) : allDailyUpdates.length > 0 ? (
                        allDailyUpdates.map((update) => (
                          <tr
                            key={update._id || update.id}
                            className="border-t border-slate-100 hover:bg-sky-50/30 transition-colors"
                          >
                            <td className="p-3 text-slate-600 whitespace-nowrap">
                              {formatDate(update.date)}
                            </td>
                            <td className="p-3 font-semibold text-slate-800 whitespace-nowrap">
                              {update.adminId?.name || "Candidate"}
                            </td>
                            <td className="p-3 text-slate-600 whitespace-nowrap">
                              {update.assignedBy || "Admin"}
                            </td>
                            <td className="p-3 text-slate-600">{update.taskDetails}</td>
                            <td className="p-3 text-slate-600">{update.comments || "No comments"}</td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={5} className="p-8 text-center text-slate-500">
                            {subordinates.length === 0
                              ? "No candidates are currently assigned to you."
                              : "No team standup records for this selection."}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
            <>
            {/* Compact Standup Summary Bar */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Total Standups
                  </p>
                  <p className="text-lg font-bold text-[#102B50] tabular-nums">
                    {totalDailyUpdateRecords}
                  </p>
                </div>
                <div className="h-8 w-px bg-slate-200 hidden sm:block" />
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Latest Entry
                  </p>
                  <p className="text-sm font-semibold text-slate-700">
                    {sortedDailyUpdates[0]?.date
                      ? formatDate(sortedDailyUpdates[0].date)
                      : "No entries yet"}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsCreateUpdateModalOpen(true)}
                className="inline-flex items-center justify-center gap-2 bg-[#1677E8] hover:bg-[#1264c9] text-white px-4 py-2 rounded-xl shadow-xs transition cursor-pointer font-semibold text-xs sm:text-sm"
              >
                <Plus size={16} />
                <span>Update Sheet</span>
              </button>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-[#102B50] text-white">
                    <tr>
                      <th className="p-3.5 text-left font-semibold text-xs uppercase tracking-wider">
                        Date
                      </th>
                      <th className="p-3.5 text-left font-semibold text-xs uppercase tracking-wider">
                        Assigned By
                      </th>
                      <th className="p-3.5 text-left font-semibold text-xs uppercase tracking-wider">
                        Task Details
                      </th>
                      <th className="p-3.5 text-left font-semibold text-xs uppercase tracking-wider">
                        Comments
                      </th>
                      <th className="p-3.5 text-left font-semibold text-xs uppercase tracking-wider">
                        Actions
                      </th>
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
                            className={`w-8 h-8 text-xs sm:text-sm font-bold rounded-full transition cursor-pointer flex items-center justify-center ${
                              isCurrent
                                ? "bg-[#018ffc] text-white shadow-xs"
                                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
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
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs sm:text-sm font-medium rounded-full border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-white transition cursor-pointer shadow-2xs"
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
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs sm:text-sm font-medium rounded-full border border-slate-200 bg-white text-slate-400 cursor-not-allowed"
                      aria-label="Previous Page"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      <span className="hidden sm:inline">Previous</span>
                    </button>
                    <button
                      type="button"
                      disabled
                      className="w-8 h-8 text-xs sm:text-sm font-bold rounded-full bg-[#018ffc] text-white shadow-xs cursor-default flex items-center justify-center"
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
            </>
            )}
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
