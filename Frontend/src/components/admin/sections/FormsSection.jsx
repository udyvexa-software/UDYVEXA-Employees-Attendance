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
      <div className="flex gap-3">
        <button
          onClick={() => setTab("colleges")}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
            tab === "colleges"
              ? "bg-indigo-600 text-white shadow"
              : "bg-slate-100 text-slate-700 hover:bg-slate-200"
          }`}
        >
          Colleges
        </button>
        <button
          onClick={() => setTab("institutes")}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
            tab === "institutes"
              ? "bg-indigo-600 text-white shadow"
              : "bg-slate-100 text-slate-700 hover:bg-slate-200"
          }`}
        >
          Institutes
        </button>
        <button
          onClick={() => setTab("students")}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
            tab === "students"
              ? "bg-indigo-600 text-white shadow"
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
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="bg-white p-6 rounded-2xl shadow-md border"
        >
          <div className="flex justify-between items-center mb-4">
            <div className="flex gap-3 items-center">
              <RefreshingIndicator refreshing={refreshing} />
              <Filter className="text-indigo-600 w-5 h-5" />
              <select
                className="border rounded-lg px-3 py-2 text-sm bg-white focus:ring-2 focus:ring-indigo-200 focus:border-indigo-500 outline-none transition-all"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
              >
                <option>All</option>
                <option>Elite</option>
                <option>Premium</option>
                <option>Pro</option>
              </select>
            </div>
            <button
              onClick={exportExcel}
              className="px-3 py-2 bg-indigo-600 text-white rounded-lg flex items-center gap-2 hover:bg-indigo-700"
            >
              <FileDown className="w-4 h-4" /> Export Excel
            </button>
          </div>

          {error && <p className="text-red-500">{error}</p>}
          {!error && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-100">
                  <tr>
                    <th className="text-left py-2 px-3">Name</th>
                    <th className="text-left py-2 px-3">Phone</th>
                    <th className="text-left py-2 px-3">Qualification</th>
                    <th className="text-left py-2 px-3">Institute</th>
                    <th className="text-left py-2 px-3">Course</th>
                    <th className="text-left py-2 px-3">Category</th>
                  </tr>
                </thead>
                <tbody>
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
                        className="border-b hover:bg-slate-50 transition-colors"
                      >
                        <td className="py-2 px-3 font-medium">
                          {row.formData?.fullName}
                        </td>
                        <td className="py-2 px-3">{row.formData?.phone}</td>
                        <td className="py-2 px-3">{row.formData?.qualification}</td>
                        <td className="py-2 px-3">{row.formData?.institute}</td>
                        <td className="py-2 px-3">{row.formData?.course}</td>
                        <td className="py-2 px-3 text-indigo-600 font-medium">
                          {row.category}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="6" className="p-8 text-center text-slate-500">
                        No records for this selection.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
};

export default FormsSection;
