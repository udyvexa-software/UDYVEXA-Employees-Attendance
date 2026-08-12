import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Filter, Search, FileDown } from "lucide-react";
import axios from "../../../axiosConfig";
import StudentsTabContent from "./StudentsTabContent";
import { getCache, setCache } from "../../../utils/apiCache";
import { TableSkeleton } from "../layout/SkeletonLoader";
import RefreshingIndicator from "../layout/RefreshingIndicator";

const ScholarshipsSection = () => {
  const [tab, setTab] = useState("colleges");
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");

  const cacheKey = `scholarships:${tab}`;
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
      const key = `scholarships:${tab}`;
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
        const res = await axios.get(`/scholarships/${dbName}`);
        const dataList = res.data?.data || [];
        setCache(key, dataList);
        setData(dataList);
      } catch (err) {
        setError("Failed to fetch data");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    };
    fetchData();
  }, [tab]);

  const filteredData = data.filter(
    (item) =>
      (filter === "All" || item.formData.education === filter) &&
      (item.formData.name.toLowerCase().includes(search.toLowerCase()) ||
        item.formData.email.toLowerCase().includes(search.toLowerCase()))
  );

  const exportExcel = async () => {
    try {
      const dbName = tab === "colleges" ? "dreamcollege" : "institutes";
      const res = await axios.get(`/scholarships/export/${dbName}`, {
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `scholarships_${dbName}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      console.error("Failed to export scholarships data:", err);
      alert("Failed to export scholarships data");
    }
  };

  return (
    <div className="space-y-4">
      {/* Tab Buttons */}
      <div className="flex gap-3">
        <button
          onClick={() => setTab("colleges")}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
            tab === "colleges"
              ? "bg-indigo-600 text-white shadow"
              : "bg-white text-slate-700 border hover:bg-slate-50"
          }`}
        >
          Colleges
        </button>
        <button
          onClick={() => setTab("institutes")}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
            tab === "institutes"
              ? "bg-indigo-600 text-white shadow"
              : "bg-white text-slate-700 border hover:bg-slate-50"
          }`}
        >
          Institutes
        </button>
        <button
          onClick={() => setTab("students")}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
            tab === "students"
              ? "bg-indigo-600 text-white shadow"
              : "bg-white text-slate-700 border hover:bg-slate-50"
          }`}
        >
          Students
        </button>
      </div>

      {tab === "students" ? (
        <StudentsTabContent />
      ) : (
        /* Main Content Card */
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="bg-white rounded-2xl shadow-sm border p-6 space-y-6"
        >
          <div className="flex flex-wrap justify-between gap-3 items-center">
            <div className="flex items-center gap-3">
              <h2 className="text-lg font-semibold text-slate-800">
                Scholarship Applications
              </h2>
              <RefreshingIndicator refreshing={refreshing} />
            </div>
            <div className="flex gap-2 items-center">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search name/email..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9 pr-3 py-2 border rounded-lg text-sm w-48 bg-slate-50"
                />
              </div>

              <button
                onClick={exportExcel}
                className="px-4 py-2 bg-indigo-600 text-white rounded-lg flex items-center gap-2 hover:bg-indigo-700 text-sm"
              >
                <FileDown className="w-4 h-4" /> Export
              </button>
            </div>
          </div>
          {error && <p className="text-red-500 text-center">{error}</p>}
          {!error && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead className="bg-slate-50 text-slate-600 font-semibold">
                  <tr>
                    <th className="text-left p-3">Name</th>
                    <th className="text-left p-3">Number</th>
                    <th className="text-left p-3">Email</th>
                    <th className="text-left p-3">Education</th>
                    <th className="text-left p-3">City</th>
                    <th className="text-left p-3">Enquiry</th>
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
                    filteredData.map((item, i) => (
                      <motion.tr
                        key={item._id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: i * 0.03 }}
                        className="border-b border-slate-100 hover:bg-slate-50"
                      >
                        <td className="p-3 font-medium text-slate-800">
                          {item.formData?.name}
                        </td>
                        <td className="p-3 text-slate-600">
                          {item.formData?.number}
                        </td>
                        <td className="p-3 text-slate-600">
                          {item.formData?.email}
                        </td>
                        <td className="p-3 text-slate-600">
                          {item.formData?.education}
                        </td>
                        <td className="p-3 text-slate-600">{item.formData?.city}</td>
                        <td className="p-3 text-slate-600">
                          {item.formData?.enquiry}
                        </td>
                      </motion.tr>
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

export default ScholarshipsSection;
