import React from "react";
import {
  Clock,
  FileText,
  BookOpen,
  GraduationCap,
  Users,
  Briefcase,
  Shield,
  FileUp,
  LogOut,
  Edit,
  ClipboardList,
  Library,
  FileJson,
  CreditCard,
  UserPlus,
  X,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import Logo from "../../../assets/udyvexa-logo.png";

export const navItems = [
  { id: "attendance", label: "Attendance", icon: Clock },
  { id: "tasks", label: "Tasks", icon: ClipboardList },
  { id: "exams", label: "Exams", icon: BookOpen },
  { id: "frp", label: "FRP", icon: FileJson },
  { id: "payroll", label: "Payroll", icon: CreditCard },
  { id: "academic-partners", label: "Academic Partners", icon: Library },
  { id: "student-onboarding", label: "Student Onboarding", icon: UserPlus },
  { id: "studentLeads", label: "Student Leads", icon: FileText },
  { id: "scholarships", label: "Scholarships", icon: GraduationCap },
  { id: "collaborations", label: "Collaborations", icon: Users },
  { id: "recruitments", label: "Recruitments", icon: Briefcase },
  { id: "security", label: "Security", icon: Shield },
  { id: "mouUploads", label: "MOU Uploads", icon: FileUp },
];

export default function Sidebar({
  activeTab,
  onChangeTab,
  onLogout,
  role,
  permissions = {},
  isMobile,
  isSidebarOpen,
  toggleSidebar,
  isDesktopSidebarCollapsed,
  setIsDesktopSidebarCollapsed,
  newTaskCount = 0,
}) {
  const navigate = useNavigate();

  const notificationCounts = {
    tasks: newTaskCount,
  };

  const safePermissions = permissions || {};

  // Filter based on permissions if not Supreme
  const visibleItems =
    role === "Supreme"
      ? navItems
      : navItems.filter((item) => {
        if (item.id === "student-onboarding") return safePermissions[item.id] !== false;
        return safePermissions[item.id] === true;
      });

  return (
    <>
      {/* Overlay for mobile when sidebar is open */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-40 md:hidden transition-opacity animate-in fade-in duration-200"
          onClick={toggleSidebar}
        ></div>
      )}
      <aside
        className={`fixed left-0 top-0 bottom-0 z-50 bg-gradient-to-b from-slate-900 via-indigo-950 to-blue-950 text-white flex flex-col justify-between shadow-2xl transition-all duration-300 ease-in-out group ${
          isSidebarOpen
            ? "max-md:translate-x-0 max-md:w-72 max-md:max-w-[85vw] max-md:opacity-100 max-md:pointer-events-auto"
            : "max-md:-translate-x-full max-md:w-72 max-md:max-w-[85vw] max-md:opacity-0 max-md:pointer-events-none"
        } ${
          isDesktopSidebarCollapsed
            ? "md:w-20 md:hover:w-64"
            : "md:w-64"
        }`}
        onMouseEnter={() => !isMobile && setIsDesktopSidebarCollapsed(false)}
        onMouseLeave={() => !isMobile && setIsDesktopSidebarCollapsed(true)}
      >
        {/* Logo and Heading */}
        <div className="flex items-center justify-between px-4 py-4 border-b border-white/10 overflow-hidden">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 flex items-center justify-center shrink-0">
              <img
                src={Logo}
                className="w-10 h-10 object-contain drop-shadow-md"
                alt="UDYVEXA Logo"
              />
            </div>
            <h1
              className={`text-xl font-bold text-white tracking-wide whitespace-nowrap transition-all duration-200 ${
                isDesktopSidebarCollapsed
                  ? "hidden group-hover:block max-md:block"
                  : "block"
              }`}
            >
              UDYVEXA
            </h1>
          </div>
          <button
            type="button"
            onClick={toggleSidebar}
            className="md:hidden text-white/70 hover:text-white p-1 rounded-lg transition"
            title="Close Sidebar"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto scrollbar-hide mt-4">
          <ul className="space-y-1 px-3">
            {visibleItems.map(({ id, label, icon: Icon }) => {
              const count = notificationCounts[id] || 0;
              const isActive = activeTab === id;
              return (
                <li key={id}>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      onChangeTab(id);
                      if (isMobile || window.innerWidth < 768) {
                        toggleSidebar();
                      }
                    }}
                    className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-all cursor-pointer overflow-hidden ${
                      isActive
                        ? "bg-white text-indigo-700 shadow-md"
                        : "text-white/80 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <div className="flex items-center gap-3 shrink-0">
                      <Icon
                        className={`w-5 h-5 shrink-0 ${
                          isActive ? "text-indigo-700" : "text-white"
                        }`}
                      />
                      <span
                        className={`whitespace-nowrap transition-all duration-200 ${
                          isDesktopSidebarCollapsed
                            ? "hidden group-hover:inline max-md:inline"
                            : "inline"
                        }`}
                      >
                        {label}
                      </span>
                    </div>
                    {count > 0 && !isActive && (
                      <span
                        className={`bg-red-500 text-white text-xs font-bold rounded-full w-5 h-5 items-center justify-center shrink-0 ${
                          isDesktopSidebarCollapsed
                            ? "hidden group-hover:flex max-md:flex"
                            : "flex"
                        }`}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Edit Profile & Logout */}
        <div className="p-3 border-t border-white/10 overflow-hidden">
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              onChangeTab("edit-profile");
              if (isMobile || window.innerWidth < 768) toggleSidebar();
            }}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold text-white transition mb-3 hover:bg-white/10 cursor-pointer overflow-hidden"
          >
            <Edit className="w-4 h-4 shrink-0" />
            <span
              className={`whitespace-nowrap transition-all duration-200 ${
                isDesktopSidebarCollapsed
                  ? "hidden group-hover:inline max-md:inline"
                  : "inline"
              }`}
            >
              Edit Profile
            </span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              onLogout();
              navigate("/");
            }}
            className="w-full flex items-center justify-center gap-2 py-2.5 bg-white rounded-lg text-sm font-semibold text-indigo-600 transition hover:bg-white/80 cursor-pointer overflow-hidden"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span
              className={`whitespace-nowrap transition-all duration-200 ${
                isDesktopSidebarCollapsed
                  ? "hidden group-hover:inline max-md:inline"
                  : "inline"
              }`}
            >
              Logout
            </span>
          </button>
        </div>
      </aside>
    </>
  );
}
