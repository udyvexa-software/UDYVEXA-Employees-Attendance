import { useCallback, useRef, useState } from "react";
import axios from "../../../axiosConfig";
import { getCache, setCache, invalidateCache } from "../../../utils/apiCache";

export default function useAttendanceActions({ baseUrl, admin }) {
  const userKey = admin?._id || admin?.email || "global";

  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const activeLoadingCountRef = useRef(0);
  const beginLoad = () => {
    activeLoadingCountRef.current += 1;
    setLoading(true);
  };
  const endLoad = () => {
    activeLoadingCountRef.current = Math.max(0, activeLoadingCountRef.current - 1);
    if (activeLoadingCountRef.current === 0) {
      setLoading(false);
    }
  };
  const [data, setData] = useState(() => {
    const cachedStaff = getCache("attendance:staffList", userKey) || [];
    const cachedReport = getCache("attendance:report:all", userKey) || { logs: [], meta: {}, summary: {} };
    const cachedMy = getCache("attendance:my", userKey) || { today: null, recent: [] };
    return {
      today: cachedMy.today || null,
      recent: cachedMy.recent || [],
      staffList: cachedStaff,
      report: cachedReport,
    };
  });

  const fetchMyAttendance = useCallback(async () => {
    const cacheKey = "attendance:my";
    const cached = getCache(cacheKey, userKey);
    const hasCache = !!cached;

    if (!hasCache) beginLoad();
    else setRefreshing(true);

    try {
      const res = await axios.get(`${baseUrl}/me`);
      const payload = {
        today: res.data?.data?.today || null,
        recent: res.data?.data?.recent || [],
      };
      setError(null);
      setCache(cacheKey, payload, userKey);
      setData((d) => ({
        ...d,
        today: payload.today,
        recent: payload.recent,
      }));
    } catch (err) {
      console.error("Fetch my attendance error:", err);
      setError(err.response?.data?.message || "Failed to load attendance data");
    } finally {
      if (!hasCache) endLoad();
      setRefreshing(false);
    }
  }, [baseUrl, userKey]);

  const mark = useCallback(
    async (type, reason = "") => {
      try {
        const res = await axios.post(`${baseUrl}/mark`, { type, reason });
        if (res.data?.record) {
          const record = res.data.record;
          const serverLogs = Array.isArray(record.logs) ? record.logs : [];
          const latestMatchingLog = [...serverLogs].reverse().find((l) => l.type === type);
          const serverTs = latestMatchingLog?.timestamp || new Date().toISOString();
          setData((d) => {
            const updatedRecent = [
              {
                _id: `${record._id}-${serverTs}`,
                date: record.date,
                type,
                timestamp: serverTs,
                reason,
              },
              ...(d.recent || []),
            ];
            const nextPayload = { today: record, recent: updatedRecent };
            setCache("attendance:my", nextPayload, userKey);
            return { ...d, ...nextPayload };
          });
        } else {
          fetchMyAttendance();
        }
        // Invalidate attendance reports so latest logs show up
        invalidateCache("attendance:report");
        return { ok: true, data: res.data };
      } catch (err) {
        const resp = err?.response;
        if (resp && resp.status === 422 && resp.data?.requireReason) {
          return { ok: false, requireReason: true, message: resp.data.message };
        }
        return { ok: false, message: resp?.data?.message || err.message };
      }
    },
    [baseUrl, userKey, fetchMyAttendance]
  );

  const fetchStaffList = useCallback(async () => {
    const cacheKey = "attendance:staffList";
    const cached = getCache(cacheKey, userKey);
    if (cached) {
      setData((d) => ({ ...d, staffList: cached }));
    }

    try {
      const staffRes = await axios.get(`/admin/all`);
      const staffList = staffRes.data?.data || [];
      setCache(cacheKey, staffList, userKey);
      setData((d) => ({ ...d, staffList }));
    } catch (err) {
      console.error("fetchStaffList error:", err);
    }
  }, [userKey]);

  const fetchReport = useCallback(
    async (adminId, month, page = 1, limit = 10) => {
      const adminParam = adminId && adminId !== "all" ? adminId : "";
      const cacheKey = `attendance:report:${adminParam || "all"}:${month}:${page}:${limit}`;
      const cached = getCache(cacheKey, userKey);

      if (cached) {
        // Show cached report IMMEDIATELY without flashing empty state or blank screen
        setData((d) => ({ ...d, report: cached }));
        setRefreshing(true);
      } else {
        beginLoad();
        setRefreshing(false);
      }

      try {
        const repRes = await axios.get(
          `${baseUrl}/report?adminId=${adminParam}&month=${month}&page=${page}&limit=${limit}`
        );
        const report = repRes.data?.data || { logs: [], meta: {}, summary: {} };
        setError(null);
        setCache(cacheKey, report, userKey);
        setData((d) => ({ ...d, report }));
      } catch (err) {
        console.error("fetchReport error:", err);
        setError(err.response?.data?.message || "Failed to load attendance report");
      } finally {
        if (!cached) endLoad();
        setRefreshing(false);
      }
    },
    [baseUrl, userKey]
  );

  return {
    loading,
    refreshing,
    error,
    data,
    fetchMyAttendance,
    mark,
    fetchStaffList,
    fetchReport,
  };
}
