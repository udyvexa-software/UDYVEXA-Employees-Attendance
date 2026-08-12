import { useCallback, useState } from "react";
import axios from "axios";

export default function useAttendanceActions({ baseUrl, token }) {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({
    today: null,
    recent: [],
    staffList: [],
    report: { logs: [], meta: {}, summary: {} },
  });

  const fetchMyAttendance = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${baseUrl}/me`);
      setData((d) => ({
        ...d,
        today: res.data.data.today || null,
        recent: res.data.data.recent || [],
      }));
    } catch (err) {
      console.error("Fetch my attendance error:", err);
      setData((d) => ({ ...d, today: null, recent: [] }));
    } finally {
      setLoading(false);
    }
  }, [baseUrl, token]);

  const mark = useCallback(
    async (type, reason = "") => {
      try {
        const res = await axios.post(`${baseUrl}/mark`, { type, reason });
        await fetchMyAttendance();
        return { ok: true, data: res.data };
      } catch (err) {
        const resp = err?.response;
        if (resp && resp.status === 422 && resp.data?.requireReason) {
          return { ok: false, requireReason: true, message: resp.data.message };
        }
        return { ok: false, message: resp?.data?.message || err.message };
      }
    },
    [baseUrl, token, fetchMyAttendance]
  );

  const fetchStaffList = useCallback(async () => {
    setLoading(true);
    try {
      const staffRes = await axios.get(`/admin/all`);
      const staffList = staffRes.data?.data || [];
      setData((d) => ({ ...d, staffList }));
    } catch (err) {
      console.error("fetchStaffList error:", err);
    } finally {
      setLoading(false);
    }
  }, [token]);

  const fetchReport = useCallback(
    async (adminId, month, page = 1) => {
      setLoading(true);
      try {
        const repRes = await axios.get(
          `${baseUrl}/report?adminId=${adminId}&month=${month}&page=${page}`
        );
        const report = repRes.data?.data || { logs: [], meta: {}, summary: {} };
        setData((d) => ({ ...d, report }));
      } catch (err) {
        console.error("fetchReport error:", err);
      } finally {
        setLoading(false);
      }
    },
    [baseUrl, token]
  );

  return {
    loading,
    data,
    fetchMyAttendance,
    mark,
    fetchStaffList,
    fetchReport,
  };
}
