import React, { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FileText,
  CheckCircle2,
  Clock,
  XCircle,
  AlertCircle,
  Search,
  Filter,
  Calendar,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Coffee,
  Check,
  X,
  User,
  Tag,
} from "lucide-react";
import axios from "../../../axiosConfig";
import { useToast } from "./Toast";
import LeaveLogRow from "./LeaveLogRow";

const PAGE_SIZE = 10;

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

export default function SupremeLeavesReportSection({ leaves = [], fetchAllLeaves }) {
  const { pushToast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);

  const [updatingId, setUpdatingId] = useState(null);

  const handleUpdateStatus = async (id, status) => {
    if (updatingId) return;
    setUpdatingId(id);
    try {
      await axios.put(`/leaves/${id}`, { status });
      pushToast({
        title: "Status Updated",
        message: `Leave application has been marked as ${status}.`,
        intent: "success",
      });
      window.dispatchEvent(new CustomEvent("leaveStatusUpdated"));
      if (!fetchAllLeaves) {
        // fallback if used standalone
      }
    } catch (error) {
      pushToast({
        title: "Error updating status",
        message: error.response?.data?.message || "Could not update status.",
        intent: "error",
      });
    } finally {
      setUpdatingId(null);
    }
  };

  // KPI calculations
  const kpiStats = useMemo(() => {
    const total = leaves.length;
    const approved = leaves.filter((l) => l.status === "approved").length;
    const pending = leaves.filter((l) => l.status === "pending").length;
    const emergency = leaves.filter(
      (l) => l.leaveType === "emergency" || l.leaveType === "medical"
    ).length;

    return {
      total,
      approved,
      pending,
      emergency,
    };
  }, [leaves]);

  // Filtered leaves
  const filteredLeaves = useMemo(() => {
    return leaves.filter((leave) => {
      // Search
      const searchLower = searchTerm.toLowerCase().trim();
      const userName = (leave.user?.name || "").toLowerCase();
      const userEmail = (leave.user?.email || "").toLowerCase();
      const reason = (leave.reason || "").toLowerCase();
      const revokeReason = (leave.revokeReason || "").toLowerCase();

      const matchesSearch =
        !searchLower ||
        userName.includes(searchLower) ||
        userEmail.includes(searchLower) ||
        reason.includes(searchLower) ||
        revokeReason.includes(searchLower);

      // Status
      const matchesStatus =
        statusFilter === "all" || leave.status?.toLowerCase() === statusFilter;

      // Type
      const matchesType =
        typeFilter === "all" || leave.leaveType?.toLowerCase() === typeFilter;

      return matchesSearch && matchesStatus && matchesType;
    });
  }, [leaves, searchTerm, statusFilter, typeFilter]);

  // Pagination
  const totalPages = Math.max(1, Math.ceil(filteredLeaves.length / PAGE_SIZE));
  const safeCurrentPage = Math.min(currentPage, totalPages);

  React.useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedLeaves = useMemo(() => {
    const start = (safeCurrentPage - 1) * PAGE_SIZE;
    return filteredLeaves.slice(start, start + PAGE_SIZE);
  }, [filteredLeaves, safeCurrentPage]);

  const paginationRange = getPaginationRange(safeCurrentPage, totalPages);

  const handlePageChange = (page) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Hero Header Banner (Exact Image 2 layout) */}
      <div className="bg-gradient-to-r from-sky-50/90 via-blue-50/40 to-white rounded-3xl p-6 border border-sky-100 shadow-xs relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        {/* Subtle organic background wave */}
        <div className="absolute right-0 top-0 bottom-0 w-80 pointer-events-none opacity-25">
          <svg viewBox="0 0 200 100" className="w-full h-full text-[#018ffc]" fill="currentColor">
            <path d="M0,0 C80,90 120,10 200,80 L200,0 Z" />
          </svg>
        </div>

        <div className="flex items-center gap-4 relative z-10">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#018ffc] to-[#005bb5] text-white flex items-center justify-center shadow-lg shadow-blue-500/30 shrink-0">
            <Coffee className="w-7 h-7" />
          </div>
          <div>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">
              Leaves & Time-Off Management
            </h2>
            <p className="text-sm text-slate-500 mt-0.5 font-normal">
              Review employee leave requests, verify supporting documents, and audit approvals
            </p>
          </div>
        </div>

        <div className="hidden lg:flex flex-col items-end relative z-10 text-right pr-2">
          <span className="text-xs font-bold text-slate-800 tracking-wide flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#018ffc]" />
            Workforce Compliance & Time Off
          </span>
          <span className="text-[11px] text-sky-600 font-medium">
            UDYVEXA Technologies
          </span>
        </div>
      </div>

      {/* 2. Four KPI Summary Stat Cards (Exact Image 2 cards grid) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Leave Requests */}
        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs relative overflow-hidden flex items-center justify-between group hover:shadow-md transition-all">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-slate-500">Total Applications</p>
            <p className="text-2xl font-black text-slate-900">{kpiStats.total}</p>
            <p className="text-[11px] font-semibold text-sky-600 flex items-center gap-0.5">
              <span>All-time</span>
              <span className="text-slate-400 font-normal">logged</span>
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-sky-50 text-[#018ffc] flex items-center justify-center shrink-0 border border-sky-100 shadow-2xs">
            <FileText className="w-6 h-6" />
          </div>
          <div className="absolute -bottom-4 -right-4 w-16 h-16 rounded-full bg-sky-100/40 pointer-events-none" />
        </div>

        {/* Card 2: Approved Leaves */}
        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs relative overflow-hidden flex items-center justify-between group hover:shadow-md transition-all">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-slate-500">Approved Leaves</p>
            <p className="text-2xl font-black text-slate-900">{kpiStats.approved}</p>
            <p className="text-[11px] font-semibold text-emerald-600 flex items-center gap-0.5">
              <span>Verified</span>
              <span className="text-slate-400 font-normal">& accepted</span>
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-100 shadow-2xs">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div className="absolute -bottom-4 -right-4 w-16 h-16 rounded-full bg-emerald-100/40 pointer-events-none" />
        </div>

        {/* Card 3: Pending Approvals */}
        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs relative overflow-hidden flex items-center justify-between group hover:shadow-md transition-all">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-slate-500">Pending Review</p>
            <p className="text-2xl font-black text-slate-900">{kpiStats.pending}</p>
            <p className="text-[11px] font-semibold text-amber-600 flex items-center gap-0.5">
              {kpiStats.pending > 0 ? (
                <>
                  <span className="animate-pulse">Action required</span>
                </>
              ) : (
                <span className="text-slate-400 font-normal">All clear</span>
              )}
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 border border-amber-100 shadow-2xs">
            <Clock className="w-6 h-6" />
          </div>
          <div className="absolute -bottom-4 -right-4 w-16 h-16 rounded-full bg-amber-100/40 pointer-events-none" />
        </div>

        {/* Card 4: Emergency / Medical */}
        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs relative overflow-hidden flex items-center justify-between group hover:shadow-md transition-all">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-slate-500">Emergency / Sick</p>
            <p className="text-2xl font-black text-slate-900">{kpiStats.emergency}</p>
            <p className="text-[11px] font-semibold text-purple-600 flex items-center gap-0.5">
              <span>Medical / unplanned</span>
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0 border border-purple-100 shadow-2xs">
            <AlertCircle className="w-6 h-6" />
          </div>
          <div className="absolute -bottom-4 -right-4 w-16 h-16 rounded-full bg-purple-100/40 pointer-events-none" />
        </div>
      </div>

      {/* 3. Floating Filter Toolbar (Image 2 style) */}
      <div className="bg-white rounded-2xl p-3 shadow-xs border border-slate-200/80 flex flex-col md:flex-row items-center justify-between gap-3 relative z-20">
        <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
          {/* Search Input */}
          <div className="flex items-center bg-slate-50/70 hover:bg-slate-50 px-3.5 py-2 rounded-xl border border-slate-200 w-full sm:w-72 transition-all shadow-2xs">
            <Search className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              type="text"
              placeholder="Search by staff name or reason..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-transparent outline-none ml-2 text-xs sm:text-sm text-slate-700 font-medium w-full placeholder:text-slate-400"
            />
          </div>

          {/* Status Dropdown Filter */}
          <div className="flex items-center bg-slate-50/70 hover:bg-slate-50 px-3.5 py-2 rounded-xl border border-slate-200 w-full sm:w-auto transition-all shadow-2xs">
            <Filter className="w-4 h-4 text-slate-400 shrink-0" />
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-transparent outline-none ml-2 text-xs sm:text-sm text-slate-700 font-medium cursor-pointer"
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending Only</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="revoked">Revoked</option>
            </select>
          </div>

          {/* Leave Type Dropdown Filter */}
          <div className="flex items-center bg-slate-50/70 hover:bg-slate-50 px-3.5 py-2 rounded-xl border border-slate-200 w-full sm:w-auto transition-all shadow-2xs">
            <Tag className="w-4 h-4 text-slate-400 shrink-0" />
            <select
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-transparent outline-none ml-2 text-xs sm:text-sm text-slate-700 font-medium cursor-pointer capitalize"
            >
              <option value="all">All Leave Types</option>
              <option value="emergency">Emergency</option>
              <option value="scheduled">Scheduled</option>
              <option value="casual">Casual</option>
              <option value="medical">Medical</option>
            </select>
          </div>
        </div>

        {/* Total Matches Count Badge */}
        <div className="w-full md:w-auto flex justify-end">
          <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-3 py-1.5 rounded-full border border-slate-200/60">
            {filteredLeaves.length} {filteredLeaves.length === 1 ? "application" : "applications"} found
          </span>
        </div>
      </div>

      {/* 4. Data Card & Records Table (Exact Image 2 layout) */}
      <div className="bg-white rounded-3xl shadow-xs border border-slate-200/80 overflow-hidden">
        {/* Table Header Bar */}
        <div className="p-4 md:p-5 border-b border-slate-100 flex items-center justify-between gap-3 bg-white">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-sky-50 text-[#018ffc] flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4" />
            </div>
            <h3 className="font-bold text-slate-900 text-base">
              Leave Requests & Approvals
            </h3>
          </div>
          <span className="text-xs font-medium text-slate-400">
            Click any row to inspect details & attachments
          </span>
        </div>

        {/* Table View */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="px-5 py-3.5">
                  <div className="flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5" />
                    <span>Employee</span>
                  </div>
                </th>
                <th className="px-5 py-3.5">
                  <div className="flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5" />
                    <span>Leave Type</span>
                  </div>
                </th>
                <th className="px-5 py-3.5">
                  <div className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>Date Range</span>
                  </div>
                </th>
                <th className="px-5 py-3.5">
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" />
                    <span>Duration</span>
                  </div>
                </th>
                <th className="px-5 py-3.5">
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Status</span>
                  </div>
                </th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedLeaves.length > 0 ? (
                paginatedLeaves.map((leave) => (
                  <LeaveLogRow
                    key={leave._id || leave.id}
                    leave={leave}
                    onUpdateStatus={handleUpdateStatus}
                  />
                ))
              ) : (
                <tr>
                  <td colSpan="6" className="py-16 text-center text-slate-400">
                    <div className="w-14 h-14 rounded-2xl bg-sky-50 text-[#018ffc] flex items-center justify-center mx-auto mb-3 shadow-2xs">
                      <Coffee className="w-7 h-7" />
                    </div>
                    <p className="font-bold text-slate-700 text-sm">
                      No Leave Applications Found
                    </p>
                    <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                      {searchTerm || statusFilter !== "all" || typeFilter !== "all"
                        ? "No leave records match your active search filters."
                        : "There are currently no staff leave requests submitted."}
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* 5. Pagination Bar (Exact Image 2 layout) */}
        <div className="p-4 sm:p-5 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4 bg-white">
          <p className="text-xs text-slate-500 font-medium">
            Showing{" "}
            <span className="font-bold text-slate-700">
              {filteredLeaves.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1}
            </span>{" "}
            to{" "}
            <span className="font-bold text-slate-700">
              {Math.min(currentPage * PAGE_SIZE, filteredLeaves.length)}
            </span>{" "}
            of{" "}
            <span className="font-bold text-slate-700">{filteredLeaves.length}</span>{" "}
            applications
          </p>

          <div className="flex items-center gap-2">
            {/* Previous Button */}
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => handlePageChange(currentPage - 1)}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs sm:text-sm font-medium rounded-full border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer shadow-2xs"
            >
              <ChevronLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Previous</span>
            </button>

            {/* Page Number Pills */}
            <div className="flex items-center gap-1">
              {paginationRange.map((pageNumber, idx) => {
                if (pageNumber === "...") {
                  return (
                    <span
                      key={`dots-${idx}`}
                      className="px-2 text-slate-400 text-xs font-bold"
                    >
                      ...
                    </span>
                  );
                }

                const isCurrent = pageNumber === currentPage;
                return (
                  <button
                    key={`page-${pageNumber}`}
                    type="button"
                    onClick={() => handlePageChange(pageNumber)}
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
              disabled={currentPage >= totalPages}
              onClick={() => handlePageChange(currentPage + 1)}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs sm:text-sm font-medium rounded-full border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer shadow-2xs"
            >
              <span className="hidden sm:inline">Next</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
