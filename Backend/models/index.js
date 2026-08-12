import AdminSchema from "./Admin.js";
import AttendanceSchema from "./Attendance.js";
import HolidaySchema from "./Holiday.js";
import LeaveSchema from "./Leave.js";

export const registerModels = () => {
  const { adminCore } = global.dbConnections;

  // Register only once
  if (!adminCore.models.Admin) {
    adminCore.model("Admin", AdminSchema);
  }

  if (!adminCore.models.Attendance) {
    adminCore.model("Attendance", AttendanceSchema);
  }


};
