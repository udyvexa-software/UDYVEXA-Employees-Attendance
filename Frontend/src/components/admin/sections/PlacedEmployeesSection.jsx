import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { motion } from "framer-motion";
import {
  Award,
  Search,
  FileDown,
  FileText,
  Mail,
  Phone,
  Briefcase,
  Clock,
  Users,
  Calendar,
  BadgeCheck,
  UserCheck,
  LayoutGrid,
  Table2,
  Eye,
  Pencil,
  X,
  Building2,
} from "lucide-react";
import axios from "../../../axiosConfig";
import { supabase } from "../../../supabaseClient";
import { getCache, setCache } from "../../../utils/apiCache";
import { CardGridSkeleton } from "../layout/SkeletonLoader";
import RefreshingIndicator from "../layout/RefreshingIndicator";
import RecruitmentDetailsModal from "./RecruitmentDetailsModal";
import RecruitmentAddModal from "./RecruitmentAddModal";
import {
  formatRecruitmentDate,
  upsertRecruitment,
  removeRecruitment,
  syncRecruitmentCaches,
  openApplicantResume,
  exportRecruitmentsExcel,
} from "./recruitmentUtils";

const PlacedEmployeesSection = ({ token }) => {
  const cacheKey = "recruitments:placed";
  const initialCache = getCache(cacheKey);
  const hasCache = !!initialCache;

  const authConfig = useMemo(
    () => (token ? { headers: { Authorization: `Bearer ${token}` } } : undefined),
    [token]
  );

  const [placedList, setPlacedList] = useState(() => initialCache || []);
  const [loading, setLoading] = useState(!hasCache);
  const [refreshing, setRefreshing] = useState(hasCache);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [positionFilter, setPositionFilter] = useState("All");
  const [viewMode, setViewMode] = useState("cards");
  const [selectedApplicant, setSelectedApplicant] = useState(null);
  const [editingApplicant, setEditingApplicant] = useState(null);

  const fetchPlaced = useCallback(
    async ({ silent = false } = {}) => {
      const cached = getCache(cacheKey);
      if (!silent) {
        if (!cached) setLoading(true);
        else setRefreshing(true);
      }

      try {
        const res = await axios.get("/recruitments?status=Placed", authConfig);
        const dataList = (res.data?.data || []).filter((r) => r.status === "Placed");
        setCache(cacheKey, dataList);
        setPlacedList(dataList);
        setError(null);
      } catch {
        if (!silent) setError("Failed to fetch placed employees");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [authConfig]
  );

  const fetchRef = useRef(fetchPlaced);
  fetchRef.current = fetchPlaced;

  useEffect(() => {
    let isMounted = true;
    fetchPlaced();

    const channel = supabase.channel("recruitments-realtime", {
      config: { broadcast: { self: true } },
    });

    channel
      .on("broadcast", { event: "RECRUITMENT_EVENT" }, (payload) => {
        if (!isMounted) return;
        const data = payload.payload || payload || {};
        const { type, record, id } = data;
        setPlacedList((prev) => {
          let updated = prev;
          if (type === "RECRUITMENT_DELETED" && id) {
            updated = removeRecruitment(prev, id);
          } else if (record) {
            if (record.status === "Placed") {
              updated = upsertRecruitment(prev, record);
            } else {
              updated = removeRecruitment(prev, record._id || record.id);
            }
          }
          setCache(cacheKey, updated);
          return updated;
        });

        syncRecruitmentCaches({
          record,
          deletedId: type === "RECRUITMENT_DELETED" ? id : null,
        });

        const removedId =
          type === "RECRUITMENT_DELETED"
            ? id
            : record && record.status !== "Placed"
            ? record._id || record.id
            : null;
        if (removedId) {
          setSelectedApplicant((curr) =>
            curr && String(curr._id || curr.id) === String(removedId) ? null : curr
          );
        }
      })
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "recruitments",
        },
        () => {
          if (isMounted) fetchRef.current?.({ silent: true });
        }
      )
      .subscribe();

    const securityChannel = supabase.channel("security-realtime", {
      config: { broadcast: { self: true } },
    });

    securityChannel
      .on("broadcast", { event: "ADMIN_EVENT" }, () => {
        if (isMounted) fetchRef.current?.({ silent: true });
      })
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "admins",
        },
        () => {
          if (isMounted) fetchRef.current?.({ silent: true });
        }
      )
      .subscribe();

    const handleFocus = () => fetchRef.current?.({ silent: true });
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        fetchRef.current?.({ silent: true });
      }
    };
    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      isMounted = false;
      supabase.removeChannel(channel);
      supabase.removeChannel(securityChannel);
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [fetchPlaced]);

  const activeSelectedApplicant = useMemo(() => {
    if (!selectedApplicant) return null;
    const targetId = String(selectedApplicant._id || selectedApplicant.id);
    return (
      placedList.find((r) => String(r._id || r.id) === targetId) ||
      selectedApplicant
    );
  }, [selectedApplicant, placedList]);

  const positions = useMemo(() => {
    const set = new Set(
      placedList.map((r) => String(r.position || "").trim()).filter(Boolean)
    );
    return ["All", ...Array.from(set).sort()];
  }, [placedList]);

  const filteredPlaced = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return placedList.filter((item) => {
      if (positionFilter !== "All" && item.position !== positionFilter) {
        return false;
      }
      if (!q) return true;
      const haystacks = [
        item.fullName,
        item.employeeId,
        item.email,
        item.accountEmail,
        item.mobile,
        item.position,
        item.experience,
        item.availability,
        item.gender,
        item.resumeName,
      ];
      return haystacks.some((val) =>
        String(val || "").toLowerCase().includes(q)
      );
    });
  }, [placedList, searchQuery, positionFilter]);

  const onboardedCount = useMemo(
    () => placedList.filter((item) => item.isOnboarded).length,
    [placedList]
  );

  const handleStatusUpdate = async (id, newStatus) => {
    try {
      const res = await axios.put(
        `/recruitments/${id}/status`,
        { status: newStatus },
        authConfig
      );
      const updatedRecord = res.data?.record;
      if (newStatus !== "Placed") {
        setPlacedList((prev) => {
          const next = removeRecruitment(prev, id);
          setCache(cacheKey, next);
          return next;
        });
        setSelectedApplicant((curr) =>
          curr && String(curr._id || curr.id) === String(id) ? null : curr
        );
      } else {
        fetchPlaced({ silent: true });
      }
      if (updatedRecord) {
        syncRecruitmentCaches({ record: updatedRecord });
      }
    } catch {
      alert("Failed to update status");
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="space-y-6"
    >
      {/* Hero Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#02122c] via-[#012356] to-[#003882] p-6 md:p-8 text-white shadow-xl shadow-blue-950/20">
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-80 h-80 rounded-full bg-blue-500/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 right-1/4 w-60 h-60 rounded-full bg-cyan-400/10 blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#018ffc] to-[#004bb0] flex items-center justify-center shadow-lg shadow-blue-500/30 shrink-0">
              <Award className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
                Employees Directory
              </h1>
              <p className="text-blue-200/90 text-sm mt-0.5">
                Complete profiles, Employee IDs, joining dates, and resumes of every placed candidate
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-2xl bg-white/10 border border-white/15 px-4 py-2.5 text-left">
              <p className="text-[10px] uppercase tracking-wider text-sky-200 font-semibold">
                Total Placed
              </p>
              <p className="text-lg font-extrabold text-white tabular-nums">
                {placedList.length}
              </p>
            </div>
            <div className="rounded-2xl bg-emerald-400/15 border border-emerald-300/25 px-4 py-2.5 text-left">
              <p className="text-[10px] uppercase tracking-wider text-emerald-200 font-semibold">
                Onboarded
              </p>
              <p className="text-lg font-extrabold text-white tabular-nums">
                {onboardedCount}
              </p>
            </div>
            <div className="rounded-2xl bg-amber-400/15 border border-amber-300/25 px-4 py-2.5 text-left">
              <p className="text-[10px] uppercase tracking-wider text-amber-200 font-semibold">
                Pending Setup
              </p>
              <p className="text-lg font-extrabold text-white tabular-nums">
                {Math.max(0, placedList.length - onboardedCount)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Filter & View Switcher Toolbar */}
      <div className="bg-white/95 backdrop-blur-md rounded-2xl p-4 shadow-sm border border-slate-200/80 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <RefreshingIndicator refreshing={refreshing} />
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name, Employee ID, email, phone, position..."
              className="w-full pl-10 pr-8 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:border-[#018ffc] focus:ring-2 focus:ring-[#018ffc]/15 text-slate-700"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <select
            value={positionFilter}
            onChange={(e) => setPositionFilter(e.target.value)}
            className="border border-slate-200 rounded-xl px-3.5 py-2 text-sm bg-white font-medium text-slate-700 focus:ring-2 focus:ring-[#018ffc]/20 focus:border-[#018ffc] outline-none"
          >
            {positions.map((pos) => (
              <option key={pos} value={pos}>
                {pos === "All" ? `All Positions (${placedList.length})` : pos}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center bg-slate-100 rounded-xl p-1 border border-slate-200/80">
            <button
              type="button"
              onClick={() => setViewMode("cards")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                viewMode === "cards"
                  ? "bg-white text-[#018ffc] shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Directory Cards</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                viewMode === "table"
                  ? "bg-white text-[#018ffc] shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Table2 className="w-3.5 h-3.5" />
              <span>Full Table</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => exportRecruitmentsExcel(authConfig, "Placed")}
            className="px-4 py-2 bg-gradient-to-r from-[#018ffc] to-[#0066cc] text-white rounded-xl flex items-center gap-2 hover:shadow-lg hover:shadow-blue-500/25 text-sm font-semibold transition active:scale-95 cursor-pointer"
          >
            <FileDown className="w-4 h-4" />
            <span>Export Placed Excel</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      {loading && placedList.length === 0 ? (
        <div className="p-2">
          <CardGridSkeleton count={4} />
        </div>
      ) : error ? (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-6 text-center text-rose-700 text-sm font-medium">
          {error}
        </div>
      ) : filteredPlaced.length === 0 ? (
        <div className="bg-white rounded-3xl border border-dashed border-slate-200 p-10 text-center">
          <Award className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800">
            No placed employees found
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            {placedList.length === 0
              ? "Mark candidates as Placed in the Recruitments section and they will automatically appear here."
              : "Try clearing your search or position filter."}
          </p>
        </div>
      ) : viewMode === "cards" ? (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 items-stretch">
          {filteredPlaced.map((person) => {
            const personId = person._id || person.id;
            const detailFields = [
              {
                label: "Employee ID",
                value: person.employeeId || "Not assigned",
                muted: !person.employeeId,
                icon: BadgeCheck,
                iconBg: "bg-indigo-50 text-indigo-600",
              },
              {
                label: "Email Address",
                value: person.email || "—",
                href: person.email ? `mailto:${person.email}` : null,
                icon: Mail,
                iconBg: "bg-blue-50 text-blue-600",
                breakAll: true,
                colSpan: "sm:col-span-2",
              },
              {
                label: "Mobile Number",
                value: person.mobile || "—",
                href: person.mobile ? `tel:${person.mobile}` : null,
                icon: Phone,
                iconBg: "bg-emerald-50 text-emerald-600",
              },
              {
                label: "Position Applied",
                value: person.position || "—",
                icon: Briefcase,
                iconBg: "bg-sky-50 text-sky-600",
              },
              {
                label: "Experience",
                value: person.experience || "—",
                icon: Briefcase,
                iconBg: "bg-orange-50 text-orange-600",
              },
              {
                label: "Availability",
                value: person.availability || "—",
                icon: Clock,
                iconBg: "bg-teal-50 text-teal-600",
              },
              {
                label: "Gender",
                value: person.gender || "—",
                icon: Users,
                iconBg: "bg-pink-50 text-pink-600",
              },
              {
                label: "Date of Joining",
                value: formatRecruitmentDate(person.doj),
                icon: Calendar,
                iconBg: "bg-violet-50 text-violet-600",
              },
              {
                label: "Resume File",
                value: person.resumeName || "No file attached",
                icon: FileText,
                iconBg: "bg-slate-100 text-slate-600",
                colSpan: "sm:col-span-2",
              },
            ];

            if (
              person.accountEmail &&
              person.accountEmail.toLowerCase() !== String(person.email || "").toLowerCase()
            ) {
              detailFields.splice(2, 0, {
                label: "Corporate Email",
                value: person.accountEmail,
                href: `mailto:${person.accountEmail}`,
                icon: Mail,
                iconBg: "bg-sky-50 text-[#018ffc]",
                breakAll: true,
                colSpan: "sm:col-span-3",
              });
            }

            if (person.isOnboarded && (person.accountDepartment || person.accountRole)) {
              detailFields.push({
                label: "Account Profile",
                value: [person.accountRole, person.accountDepartment, person.accountDesignation]
                  .filter(Boolean)
                  .join(" • "),
                icon: Building2,
                iconBg: "bg-emerald-50 text-emerald-700",
                colSpan: "sm:col-span-3",
              });
            }

            return (
              <div
                key={personId}
                className="bg-white rounded-3xl border border-slate-200/80 shadow-xs hover:shadow-lg hover:border-blue-300 transition-all p-5 sm:p-6 flex flex-col justify-between gap-4"
              >
                {/* Card Header */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-slate-100">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#018ffc] to-[#0052b4] text-white flex items-center justify-center font-bold text-base shrink-0 shadow-sm">
                      {String(person.fullName || "E")
                        .trim()
                        .charAt(0)
                        .toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-base sm:text-lg font-bold text-slate-900 break-words leading-snug">
                        {person.fullName}
                      </h2>
                      <p className="text-xs sm:text-sm font-semibold text-[#018ffc] break-words">
                        {person.position}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 mt-2">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 text-[#018ffc] border border-blue-200/70">
                          <Award className="w-3 h-3" />
                          Placed
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                            person.employeeId
                              ? "bg-indigo-50 text-indigo-700 border-indigo-200/70"
                              : "bg-slate-100 text-slate-600 border-slate-200"
                          }`}
                        >
                          <BadgeCheck className="w-3 h-3" />
                          {person.employeeId
                            ? `Emp ID: ${person.employeeId}`
                            : "Emp ID: Not Assigned"}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                            person.isOnboarded
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200/70"
                              : "bg-amber-50 text-amber-700 border-amber-200/70"
                          }`}
                        >
                          <UserCheck className="w-3 h-3" />
                          {person.isOnboarded ? "Account Active" : "Pending Onboarding"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-start">
                    <button
                      type="button"
                      onClick={() => setSelectedApplicant(person)}
                      className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-500 hover:bg-blue-50 hover:text-[#018ffc] transition-colors cursor-pointer"
                      title="Open Full Modal"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingApplicant(person)}
                      className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-500 hover:bg-sky-50 hover:text-[#018ffc] transition-colors cursor-pointer"
                      title="Edit Details & Employee ID"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Complete Untruncated Details Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {detailFields.map((field) => {
                    const Icon = field.icon;
                    return (
                      <div
                        key={field.label}
                        className={`rounded-2xl bg-slate-50/85 border border-slate-100 p-3 flex items-start gap-2.5 ${
                          field.colSpan || ""
                        }`}
                      >
                        <div
                          className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${field.iconBg}`}
                        >
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            {field.label}
                          </p>
                          {field.href ? (
                            <a
                              href={field.href}
                              className={`text-xs font-semibold text-slate-800 hover:text-[#018ffc] mt-0.5 block ${
                                field.breakAll ? "break-all" : "break-words"
                              }`}
                            >
                              {field.value}
                            </a>
                          ) : (
                            <p
                              className={`text-xs font-semibold mt-0.5 ${
                                field.muted ? "text-slate-400 italic" : "text-slate-800"
                              } ${field.breakAll ? "break-all" : "break-words"}`}
                            >
                              {field.value}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Footer */}
                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                  <div className="text-[11px] text-slate-500 flex flex-wrap gap-x-4 gap-y-1">
                    <span>
                      Added:{" "}
                      <strong className="text-slate-700">
                        {formatRecruitmentDate(person.createdAt)}
                      </strong>
                    </span>
                    <span>
                      Updated:{" "}
                      <strong className="text-slate-700">
                        {formatRecruitmentDate(person.updatedAt)}
                      </strong>
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingApplicant(person)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-700 text-xs font-semibold transition cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>{person.employeeId ? "Edit Info" : "Assign Emp ID"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openApplicantResume(personId, authConfig)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#018ffc] to-[#0066cc] text-white text-xs font-semibold hover:shadow-md hover:shadow-blue-500/25 transition cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>View Resume</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Full Table View */
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3.5 font-bold whitespace-nowrap">Employee ID</th>
                  <th className="px-4 py-3.5 font-bold whitespace-nowrap">Candidate Name</th>
                  <th className="px-4 py-3.5 font-bold whitespace-nowrap">Position</th>
                  <th className="px-4 py-3.5 font-bold whitespace-nowrap">Email Address</th>
                  <th className="px-4 py-3.5 font-bold whitespace-nowrap">Corporate Email</th>
                  <th className="px-4 py-3.5 font-bold whitespace-nowrap">Mobile</th>
                  <th className="px-4 py-3.5 font-bold whitespace-nowrap">Experience</th>
                  <th className="px-4 py-3.5 font-bold whitespace-nowrap">Availability</th>
                  <th className="px-4 py-3.5 font-bold whitespace-nowrap">Gender</th>
                  <th className="px-4 py-3.5 font-bold whitespace-nowrap">Date of Joining</th>
                  <th className="px-4 py-3.5 font-bold whitespace-nowrap">Resume File</th>
                  <th className="px-4 py-3.5 font-bold whitespace-nowrap">Onboarding</th>
                  <th className="px-4 py-3.5 font-bold whitespace-nowrap text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPlaced.map((person) => {
                  const personId = person._id || person.id;
                  return (
                    <tr
                      key={personId}
                      className="hover:bg-sky-50/40 transition-colors"
                    >
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                            person.employeeId
                              ? "bg-indigo-50 text-indigo-700 border border-indigo-200/70"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          {person.employeeId || "Not Assigned"}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-bold text-slate-900 whitespace-nowrap">
                        {person.fullName}
                      </td>
                      <td className="px-4 py-3.5 font-medium text-[#018ffc] whitespace-nowrap">
                        {person.position}
                      </td>
                      <td className="px-4 py-3.5 text-slate-700 whitespace-nowrap">
                        {person.email ? (
                          <a
                            href={`mailto:${person.email}`}
                            className="hover:text-[#018ffc] underline-offset-2 hover:underline"
                          >
                            {person.email}
                          </a>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-slate-700 whitespace-nowrap">
                        {person.accountEmail ? (
                          <a
                            href={`mailto:${person.accountEmail}`}
                            className="text-[#018ffc] font-medium hover:underline underline-offset-2"
                          >
                            {person.accountEmail}
                          </a>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-slate-700 whitespace-nowrap">
                        {person.mobile || "—"}
                      </td>
                      <td className="px-4 py-3.5 text-slate-700 whitespace-nowrap">
                        {person.experience || "—"}
                      </td>
                      <td className="px-4 py-3.5 text-slate-700 whitespace-nowrap">
                        {person.availability || "—"}
                      </td>
                      <td className="px-4 py-3.5 text-slate-700 whitespace-nowrap">
                        {person.gender || "—"}
                      </td>
                      <td className="px-4 py-3.5 text-slate-700 whitespace-nowrap">
                        {formatRecruitmentDate(person.doj)}
                      </td>
                      <td className="px-4 py-3.5 text-slate-700 whitespace-nowrap">
                        {person.resumeName || "—"}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                            person.isOnboarded
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200/70"
                              : "bg-amber-50 text-amber-700 border border-amber-200/70"
                          }`}
                        >
                          {person.isOnboarded ? "Active Account" : "Pending Setup"}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openApplicantResume(personId, authConfig)}
                            className="p-1.5 rounded-lg text-[#018ffc] hover:bg-blue-50 transition cursor-pointer"
                            title="View Resume"
                          >
                            <FileText className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedApplicant(person)}
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-blue-50 hover:text-[#018ffc] transition cursor-pointer"
                            title="Open Modal"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingApplicant(person)}
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-sky-50 hover:text-[#018ffc] transition cursor-pointer"
                            title="Edit Details & Employee ID"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <RecruitmentDetailsModal
        applicant={activeSelectedApplicant}
        onClose={() => setSelectedApplicant(null)}
        onViewResume={(id) => openApplicantResume(id, authConfig)}
        onUpdateStatus={handleStatusUpdate}
        onEdit={setEditingApplicant}
      />

      <RecruitmentAddModal
        isOpen={Boolean(editingApplicant)}
        initialApplicant={editingApplicant}
        token={token}
        onClose={() => setEditingApplicant(null)}
        onUpdated={(updatedRecord) => {
          setEditingApplicant(null);
          if (updatedRecord) {
            setPlacedList((prev) => {
              const updated =
                updatedRecord.status === "Placed"
                  ? upsertRecruitment(prev, updatedRecord)
                  : removeRecruitment(prev, updatedRecord._id || updatedRecord.id);
              setCache(cacheKey, updated);
              return updated;
            });
            syncRecruitmentCaches({ record: updatedRecord });
          }
          fetchPlaced({ silent: true });
        }}
      />
    </motion.div>
  );
};

export default PlacedEmployeesSection;
