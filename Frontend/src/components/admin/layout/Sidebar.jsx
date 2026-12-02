/* eslint-disable react-refresh/only-export-components */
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
  CalendarRange,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import LogoMark from "../../../assets/udyvexa-mark.png";
import LogoWhite from "../../../assets/udyvexa-logo-white-text.png";

export const navItems = [
  { id: "attendance", label: "Dashboard", icon: Clock },
  { id: "leave-management", label: "Leave Management", icon: CalendarRange },
  { id: "tasks", label: "Tasks & Standup", icon: ClipboardList },
  { id: "payroll", label: "Payroll", icon: CreditCard },
  { id: "recruitments", label: "Recruitments", icon: Briefcase },
  { id: "collaborations", label: "Collaborations", icon: Users },
  { id: "security", label: "Security & Roles", icon: Shield },
  { id: "mouUploads", label: "MOU Documents", icon: FileUp },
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
        if (item.id === "leave-management") {
          return safePermissions["leave-management"] !== undefined
            ? safePermissions["leave-management"] === true
            : safePermissions.attendance === true;
        }
        return safePermissions[item.id] === true;
      });

  return (
    <>
      {/* Overlay for mobile when sidebar is open */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-40 md:hidden transition-opacity animate-in fade-in duration-200"
          onClick={toggleSidebar}
        ></div>
      )}
      <aside
        className={`fixed left-0 top-0 bottom-0 z-50 bg-gradient-to-b from-[#02122c] via-[#012356] to-[#003882] text-white flex flex-col justify-between shadow-2xl transition-all duration-300 ease-in-out group ${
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
        {/* Subtle decorative background wave curve */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden opacity-15">
          <svg
            className="absolute bottom-0 left-0 w-full h-64 text-sky-400"
            viewBox="0 0 200 200"
            fill="currentColor"
            preserveAspectRatio="none"
          >
            <path d="M0,100 C50,160 150,40 200,120 L200,200 L0,200 Z" />
          </svg>
        </div>

        {/* Logo and Heading */}
        <div className="relative z-10 flex items-center justify-between px-4 py-4 border-b border-white/10 overflow-hidden">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 flex items-center justify-center shrink-0">
              <img
                src={LogoMark}
                className="w-9 h-9 object-contain drop-shadow-md"
                alt="UDYVEXA Emblem"
              />
            </div>
            <div
              className={`transition-all duration-200 truncate ${
                isDesktopSidebarCollapsed
                  ? "hidden group-hover:block max-md:block"
                  : "block"
              }`}
            >
              <h1 className="text-lg font-black text-white tracking-wider leading-none">
                UDYVEXA
              </h1>
              <span className="text-[10px] text-sky-300 font-medium tracking-tight block mt-0.5 truncate">
                Software &amp; Digital Technologies Pvt. Ltd.
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={toggleSidebar}
            className="md:hidden text-white/70 hover:text-white p-1.5 rounded-lg hover:bg-white/10 transition"
            title="Close Sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation items */}
        <nav className="relative z-10 flex-1 overflow-y-auto scrollbar-hide py-3">
          <ul className="space-y-1 px-3">
            {visibleItems.map(({ id, label, icon: Icon }) => {
              const count = notificationCounts[id] || 0;
              const isActive = activeTab === id;
              return (
                <li key={id}>
                  <button
                    type="button"
                    data-tab={id}
                    onClick={(e) => {
                      e.preventDefault();
                      onChangeTab(id);
                      if (isMobile || window.innerWidth < 768) {
                        toggleSidebar();
                      }
                    }}
                    className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 cursor-pointer overflow-hidden ${
                      isActive
                        ? "bg-[#018ffc] text-white shadow-md shadow-blue-500/35 font-semibold translate-x-0.5"
                        : "text-slate-300 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <div className="flex items-center gap-3 shrink-0">
                      <Icon
                        className={`w-5 h-5 shrink-0 transition-colors ${
                          isActive ? "text-white" : "text-slate-300 group-hover:text-white"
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
                    {count > 0 && (
                      <span
                        className={`bg-rose-500 text-white text-xs font-bold rounded-full w-5 h-5 items-center justify-center shrink-0 shadow-xs ${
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

        {/* Bottom Account Actions */}
        <div className="relative z-10 p-3 border-t border-white/10 bg-black/10 overflow-hidden">
          {/* Action buttons */}
          <div className="flex flex-col gap-1.5">
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                onChangeTab("edit-profile");
                if (isMobile || window.innerWidth < 768) toggleSidebar();
              }}
              className="w-full flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-white/10 transition cursor-pointer overflow-hidden"
            >
              <Edit className="w-3.5 h-3.5 shrink-0 text-sky-400" />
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
              className="w-full flex items-center justify-center gap-2 py-2 bg-white/10 hover:bg-rose-500/20 text-slate-200 hover:text-rose-200 border border-white/10 hover:border-rose-400/30 rounded-lg text-xs font-medium transition cursor-pointer overflow-hidden"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0 text-rose-400" />
              <span
                className={`whitespace-nowrap transition-all duration-200 ${
                  isDesktopSidebarCollapsed
                    ? "hidden group-hover:inline max-md:inline"
                    : "inline"
                }`}
              >
                Sign Out
              </span>
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
