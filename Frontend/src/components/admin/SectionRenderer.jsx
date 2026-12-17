// SectionRenderer.jsx
import React, { lazy, Suspense } from "react";
import { motion } from "framer-motion";
import SkeletonLoader from "./layout/SkeletonLoader";
import NoAccess from "./layout/NoAccess";

// Dynamic lazy imports for corporate section components
const AttendanceSection = lazy(() => import("./attendance"));
const LeaveManagementSection = lazy(() => import("./sections/LeaveManagementSection"));
const TasksSection = lazy(() => import("./sections/TasksSection"));
const PayrollSection = lazy(() => import("./sections/PayrollSection"));
const RecruitmentsSection = lazy(() => import("./sections/RecruitmentsSection"));
const PlacedEmployeesSection = lazy(() => import("./sections/PlacedEmployeesSection"));
const CollaborationsSection = lazy(() => import("./sections/CollaborationsSection"));
const SecuritySection = lazy(() => import("./sections/SecuritySection"));
const MouSection = lazy(() => import("./sections/MouSection"));
const EditProfileSection = lazy(() => import("./sections/EditProfileSection"));

const sections = {
  attendance: AttendanceSection,
  "leave-management": LeaveManagementSection,
  tasks: TasksSection,
  payroll: PayrollSection,
  recruitments: RecruitmentsSection,
  "placed-employees": PlacedEmployeesSection,
  collaborations: CollaborationsSection,
  security: SecuritySection,
  mouUploads: MouSection,
  mouuploads: MouSection,
  "edit-profile": EditProfileSection,
};

const SectionRenderer = React.memo(({
  activeTab,
  role,
  token,
  admin,
  onProfilePictureUpdate,
  onChangeTab,
  onTasksSeen,
  onCollaborationsSeen,
  onRecruitmentsSeen,
  selectedTask,
  setSelectedTask,
  onRefreshAdmin,
}) => {
  const Section = sections[activeTab] || NoAccess;

  return (
    <motion.div
      key={activeTab}
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -15 }}
      transition={{ duration: 0.25 }}
    >
      <Suspense fallback={<SkeletonLoader />}>
        <Section
          role={role}
          token={token}
          admin={admin}
          onProfilePictureUpdate={onProfilePictureUpdate}
          onChangeTab={onChangeTab}
          onTasksSeen={onTasksSeen}
          onCollaborationsSeen={onCollaborationsSeen}
          onRecruitmentsSeen={onRecruitmentsSeen}
          selectedTask={selectedTask}
          setSelectedTask={setSelectedTask}
          onRefreshAdmin={onRefreshAdmin}
        />
      </Suspense>
    </motion.div>
  );
});

export default SectionRenderer;
