// index.jsx
import React, { useEffect, useState } from "react";
import useAttendanceActions from "./useAttendanceActions";
import NormalView from "./NormalView";
import SupremeView from "./SupremeView";
import GlobalLoader from "../layout/GlobalLoader";
import ToastContainer from "./Toast";

export default function AttendanceSection({
  role = "Admin",
  token: propToken,
  admin,
}) {
  const baseUrl = "/attendance";
  const {
    loading,
    data,
    fetchMyAttendance,
    mark,
    fetchStaffList,
    fetchReport,
  } = useAttendanceActions({ baseUrl, token: propToken });

  useEffect(() => {
    if (role === "Supreme") {
      fetchStaffList(); // Fetch staff list once
    } else {
      fetchMyAttendance();
    }
    // eslint-disable-next-line
  }, [role]);

  if (loading && role === "Supreme" && data.staffList.length === 0)
    return (
      <div className="p-12">
        <GlobalLoader visible={true} />
      </div>
    );

  return (
    <div className="space-y-6">
      {role === "Supreme" ? (
        <ToastContainer>
          <SupremeView
            staffList={data.staffList}
            report={data.report}
            fetchReport={fetchReport}
            fetchStaffList={fetchStaffList} // Pass fetchStaffList for potential re-fetch
            baseUrl={baseUrl}
          />
        </ToastContainer>
      ) : (
        <>
          <ToastContainer>
            <NormalView
              today={data.today}
              recent={data.recent}
              onMark={mark}
              admin={admin}
            />
          </ToastContainer>
        </>
      )}
    </div>
  );
}
