import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Filter, FileDown } from "lucide-react";
import axios from "../../../axiosConfig";
import StudentsTabContent from "./StudentsTabContent";
import { getCache, setCache } from "../../../utils/apiCache";
import { TableSkeleton } from "../layout/SkeletonLoader";
import RefreshingIndicator from "../layout/RefreshingIndicator";

const FormsSection = () => {
  const [tab, setTab] = useState("colleges");
  const [categoryFilter, setCategoryFilter] = useState("All");

  const cacheKey = `forms:${tab}`;
  const initialCache = getCache(cacheKey);
  const hasCache = !!initialCache;

  const [data, setData] = useState(() => initialCache || []);
  const [loading, setLoading] = useState(!hasCache);
  const [refreshing, setRefreshing] = useState(hasCache);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (tab === "students") return;
    const fetchData = async () => {
      const dbName = tab === "colleges" ? "dreamcollege" : "institutes";
      const key = `forms:${tab}`;
      const cached = getCache(key);

      if (cached) {
        setData(cached);
        setRefreshing(true);
        setLoading(false);
      } else {
        setLoading(true);
        setRefreshing(false);
      }

      setError(null);
      try {
        const res = await axios.get(`/forms/${dbName}`);
        const dataList = res.data?.data || [];
        setCache(key, dataList);
        setData(dataList);
      } catch (err) {
        console.log(err);
        setError("Failed to fetch data");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    };
    fetchData();
  }, [tab]);

  // Client-side filtering logic
  const filteredData =
    categoryFilter === "All"
      ? data
      : data.filter((d) => d.category?.toLowerCase() === categoryFilter.toLowerCase());

  const exportExcel = async () => {
    try {
      const dbName = tab === "colleges" ? "dreamcollege" : "institutes";
      const res = await axios.get(`/forms/export/${dbName}`, {
        responseType: "blob",
      });

      const urlBlob = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a");
      link.href = urlBlob;
      link.setAttribute("download", `forms_${dbName}_${categoryFilter}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      alert("Failed to export forms data");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2 sm:gap-3">
        <button
          onClick={() => setTab("colleges")}
          className={`flex-1 sm:flex-none px-4 py-2 rounded-xl text-sm font-semibold transition ${
            tab === "colleges"
              ? "bg-indigo-600 text-white shadow-sm"
              : "bg-slate-100 text-slate-700 hover:bg-slate-200"
          }`}
        >
          Colleges
        </button>
        <button
          onClick={() => setTab("institutes")}
          className={`flex-1 sm:flex-none px-4 py-2 rounded-xl text-sm font-semibold transition ${
            tab === "institutes"
              ? "bg-indigo-600 text-white shadow-sm"
              : "bg-slate-100 text-slate-700 hover:bg-slate-200"
          }`}
        >
          Institutes
        </button>
        <button
          onClick={() => setTab("students")}
          className={`flex-1 sm:flex-none px-4 py-2 rounded-xl text-sm font-semibold transition ${
            tab === "students"
              ? "bg-indigo-600 text-white shadow-sm"
              : "bg-slate-100 text-slate-700 hover:bg-slate-200"
          }`}
        >
          Students
        </button>
      </div>

      {tab === "students" ? (
        <StudentsTabContent />
      ) : (
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="bg-white p-4 sm:p-6 rounded-2xl shadow-md border border-slate-200/80 space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <RefreshingIndicator refreshing={refreshing} />
              <Filter className="text-indigo-600 w-5 h-5 shrink-0" />
              <select
                className="w-full sm:w-auto border rounded-xl px-3 py-2 text-sm bg-white focus:ring-2 focus:ring-indigo-200 focus:border-indigo-500 outline-none transition-all"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
              >
                <option value="All">All Categories</option>
                <option value="Elite">Elite</option>
                <option value="Premium">Premium</option>
                <option value="Pro">Pro</option>
              </select>
            </div>
            <button
              onClick={exportExcel}
              className="w-full sm:w-auto px-4 py-2 bg-indigo-600 text-white rounded-xl flex items-center justify-center gap-2 hover:bg-indigo-700 text-sm font-medium transition shadow-xs"
            >
              <FileDown className="w-4 h-4" /> Export Excel
            </button>
          </div>

          {error && (
            <div className="p-4 bg-red-50 text-red-600 rounded-xl text-sm border border-red-200">
              {error}
            </div>
          )}

          {!error && (
            <>
              {/* Desktop Table View */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-sm text-left border-collapse">
                  <thead className="bg-slate-50 text-slate-500 uppercase text-[11px] tracking-wider font-semibold border-b border-slate-200/80">
                    <tr>
                      <th className="py-3 px-4">Name</th>
                      <th className="py-3 px-4">Phone</th>
                      <th className="py-3 px-4">Qualification</th>
                      <th className="py-3 px-4">Institute</th>
                      <th className="py-3 px-4">Course</th>
                      <th className="py-3 px-4">Category</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {loading && filteredData.length === 0 ? (
                      <tr>
                        <td colSpan="6" className="p-6">
                          <TableSkeleton columns={6} rows={5} showHeader={false} />
                        </td>
                      </tr>
                    ) : filteredData.length > 0 ? (
                      filteredData.map((row) => (
                        <tr
                          key={row._id}
                          className="hover:bg-slate-50/70 transition-colors"
                        >
                          <td className="py-3 px-4 font-semibold text-slate-800">
                            {row.formData?.fullName || "N/A"}
                          </td>
                          <td className="py-3 px-4 text-slate-600">{row.formData?.phone || "N/A"}</td>
                          <td className="py-3 px-4 text-slate-600">{row.formData?.qualification || "N/A"}</td>
                          <td className="py-3 px-4 text-slate-600">{row.formData?.institute || "N/A"}</td>
                          <td className="py-3 px-4 text-slate-600">{row.formData?.course || "N/A"}</td>
                          <td className="py-3 px-4">
                            <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100">
                              {row.category || "General"}
                            </span>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="6" className="p-8 text-center text-slate-500 font-medium">
                          No records found for this selection.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card View */}
              <div className="block md:hidden space-y-3 pt-2">
                {loading && filteredData.length === 0 ? (
                  <TableSkeleton columns={1} rows={4} showHeader={false} />
                ) : filteredData.length > 0 ? (
                  filteredData.map((row) => (
                    <div
                      key={row._id}
                      className="p-4 bg-slate-50/80 rounded-xl border border-slate-200/80 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-bold text-slate-900 text-sm">
                            {row.formData?.fullName || "N/A"}
                          </p>
                          <p className="text-xs text-slate-500">
                            {row.formData?.phone || "N/A"}
                          </p>
                        </div>
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100 shrink-0">
                          {row.category || "General"}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 pt-2 text-xs border-t border-slate-200/60 text-slate-600">
                        <div>
                          <span className="text-slate-400 font-medium block uppercase text-[10px]">Qualification</span>
                          <span className="font-semibold text-slate-800">{row.formData?.qualification || "N/A"}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 font-medium block uppercase text-[10px]">Course</span>
                          <span className="font-semibold text-slate-800">{row.formData?.course || "N/A"}</span>
                        </div>
                        <div className="col-span-2">
                          <span className="text-slate-400 font-medium block uppercase text-[10px]">Institute</span>
                          <span className="font-semibold text-slate-800">{row.formData?.institute || "N/A"}</span>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="p-6 text-center text-slate-500 font-medium text-sm">
                    No records found for this selection.
                  </div>
                )}
              </div>
            </>
          )}
        </motion.div>
      )}
    </div>
  );
};

export default FormsSection;
