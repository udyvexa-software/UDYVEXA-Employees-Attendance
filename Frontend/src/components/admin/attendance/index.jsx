// index.jsx
import React, { useEffect, useState } from "react";
import useAttendanceActions from './useAttendanceActions';
import axios from '../../../axiosConfig';
import NormalView from "./NormalView";
import SupremeView from "./SupremeView";
import ToastContainer from "./Toast";

export default function AttendanceSection({
  role = "Admin",
  token: propToken,
  admin,
}) {
  const baseUrl = "/attendance";
  const [leaves, setLeaves] = useState([]);
  const [pendingLeavesCount, setPendingLeavesCount] = useState(0);

  const fetchAllLeaves = async () => {
    try {
      const response = await axios.get('/leaves/all');
      setLeaves(response.data);
      setPendingLeavesCount(response.data.filter(l => l.status === 'pending').length);
    } catch (error) {
      console.error('Failed to fetch leaves', error);
    }
  };

  const {
    loading,
    refreshing,
    data,
    fetchMyAttendance,
    mark,
    fetchStaffList,
    fetchReport,
  } = useAttendanceActions({ baseUrl, token: propToken, admin });

  useEffect(() => {
    if (role === "Supreme") {
      fetchStaffList();
      fetchAllLeaves();
      const onLeaveUpdated = () => fetchAllLeaves();
      window.addEventListener("leaveStatusUpdated", onLeaveUpdated);
      return () => window.removeEventListener("leaveStatusUpdated", onLeaveUpdated);
    } else {
      fetchMyAttendance();
    }
    // eslint-disable-next-line
  }, [role]);

  return (
    <div className="space-y-6">
      {role === "Supreme" ? (
        <ToastContainer>
          <SupremeView
            leaves={leaves}
            pendingLeavesCount={pendingLeavesCount}
            staffList={data.staffList}
            report={data.report}
            fetchReport={fetchReport}
            fetchStaffList={fetchStaffList}
            baseUrl={baseUrl}
            loading={loading}
            refreshing={refreshing}
          />
        </ToastContainer>
      ) : (
        <ToastContainer>
          <NormalView
            today={data.today}
            recent={data.recent}
            onMark={mark}
            onRefresh={fetchMyAttendance}
            admin={admin}
            loading={loading}
            refreshing={refreshing}
          />
        </ToastContainer>
      )}
    </div>
  );
}
