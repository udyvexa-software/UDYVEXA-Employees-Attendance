// SectionRenderer.jsx
import React, { lazy, Suspense } from "react";
import { motion } from "framer-motion";
import SkeletonLoader from "./layout/SkeletonLoader";
import NoAccess from "./layout/NoAccess";

// Dynamic lazy imports for all section components
const AttendanceSection = lazy(() => import("./attendance"));
const ExamsSection = lazy(() => import("./sections/ExamsSection"));
const FRPSection = lazy(() => import("./sections/FRPSection"));
const FormsSection = lazy(() => import("./sections/FormsSection"));
const ScholarshipsSection = lazy(() => import("./sections/ScholarshipsSection"));
const CollaborationsSection = lazy(() => import("./sections/CollaborationsSection"));
const RecruitmentsSection = lazy(() => import("./sections/RecruitmentsSection"));
const SecuritySection = lazy(() => import("./sections/SecuritySection"));
const MouSection = lazy(() => import("./sections/MouSection"));
const EditProfileSection = lazy(() => import("./sections/EditProfileSection"));
const TasksSection = lazy(() => import("./sections/TasksSection"));
const AcademicPartnersSection = lazy(() => import("./sections/AcademicPartnersSection"));
const PayrollSection = lazy(() => import("./sections/PayrollSection"));
const StudentOnboardingSection = lazy(() => import("./sections/StudentOnboardingSection"));

const sections = {
  attendance: AttendanceSection,
  tasks: TasksSection,
  exams: ExamsSection,
  frp: FRPSection,
  payroll: PayrollSection,
  "academic-partners": AcademicPartnersSection,
  "student-onboarding": StudentOnboardingSection,
  studentLeads: FormsSection,
  scholarships: ScholarshipsSection,
  collaborations: CollaborationsSection,
  recruitments: RecruitmentsSection,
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
