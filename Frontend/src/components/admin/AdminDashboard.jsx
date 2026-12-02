import React, { useEffect, useState, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import axios from "../../axiosConfig";
import Sidebar, { navItems } from "./layout/Sidebar";
import Topbar from "./layout/Topbar";
import WelcomePopup from "./layout/WelcomePopup";
import SectionRenderer from "./SectionRenderer";
import NoAccess from "./layout/NoAccess";

const AdminDashboard = ({ admin, onLogout, onUpdateAdmin }) => {
  const [searchParams, setSearchParams] = useSearchParams();

  const [showWelcome, setShowWelcome] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isDesktopSidebarCollapsed, setIsDesktopSidebarCollapsed] =
    useState(true);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  const [newTaskCount, setNewTaskCount] = useState(0);
  const [selectedTask, setSelectedTask] = useState(null);

  const [refreshKey, setRefreshKey] = useState(0);

  // Derive activeTab reactively from URL searchParams and permissions without useEffect loops
  const hasPermission = (tabId) => {
    if (!tabId) return false;
    if (tabId === "leave-management") {
      return admin?.permissions?.["leave-management"] !== undefined
        ? admin.permissions["leave-management"] === true
        : admin?.permissions?.attendance === true;
    }
    return admin?.permissions?.[tabId] === true;
  };

  const firstAllowedItem = navItems.find((item) => hasPermission(item.id));

  const requestedTab =
    searchParams.get("tab") || localStorage.getItem("adminActiveTab");

  let activeTab = "attendance";
  if (admin) {
    if (admin.role === "Supreme") {
      const isValid =
        requestedTab &&
        (requestedTab === "edit-profile" ||
          navItems.some((i) => i.id === requestedTab));
      activeTab = isValid ? requestedTab : "attendance";
    } else {
      const isAllowed =
        requestedTab &&
        (requestedTab === "edit-profile" ||
          (hasPermission(requestedTab) &&
            navItems.some((i) => i.id === requestedTab)));
      activeTab = isAllowed ? requestedTab : firstAllowedItem?.id || "no-access";
    }
  }

  // Pure tab change handler driving React Router URL location
  const handleTabChange = useCallback(
    (tabId) => {
      if (!tabId) return;
      console.log("Sidebar navigation clicked:", tabId);
      if (tabId === "tasks") {
        setNewTaskCount(0);
        axios.post("/tasks/mark-seen").catch(() => {});
      }
      localStorage.setItem("adminActiveTab", tabId);
      setSearchParams({ tab: tabId }, { replace: true });
    },
    [setSearchParams]
  );

  // Logic to show WelcomePopup on first login of the day
  useEffect(() => {
    const today = new Date().toISOString().split("T")[0];
    const lastLoginDate = localStorage.getItem("lastLoginDate");
    if (lastLoginDate !== today) {
      setShowWelcome(true);
      localStorage.setItem("lastLoginDate", today);
    }
  }, []);

  const handleRefresh = () => {
    setRefreshKey((oldKey) => oldKey + 1);
  };

  // Sync default tab into URL if searchParams tab is missing
  useEffect(() => {
    if (admin && !searchParams.get("tab")) {
      setSearchParams({ tab: activeTab }, { replace: true });
    }
  }, [admin, searchParams, activeTab, setSearchParams]);

  // Immediately clear new task badge when activeTab is tasks
  useEffect(() => {
    if (activeTab === "tasks") {
      setNewTaskCount(0);
      axios.post("/tasks/mark-seen").catch(() => {});
    }
  }, [activeTab]);

  // Fetch initial new task count safely with lightweight endpoint
  useEffect(() => {
    let isMounted = true;
    if (admin && admin.role !== "Supreme") {
      if (activeTab === "tasks") {
        setNewTaskCount(0);
        return;
      }
      axios
        .get("/tasks/counts")
        .then((res) => {
          if (isMounted && res?.data) {
            setNewTaskCount(activeTab === "tasks" ? 0 : (res.data.unseenCount || 0));
          }
        })
        .catch((err) => {
          console.error("Failed to fetch task notifications count:", err);
        });
    }
    return () => {
      isMounted = false;
    };
  }, [admin, activeTab]);

  const handleProfilePictureUpdate = (newUrl) => {
    if (onUpdateAdmin && newUrl) {
      onUpdateAdmin({ profilePicture: newUrl });
    }
  };

  const handleTasksSeen = useCallback(() => {
    setNewTaskCount(0);
  }, []);

  // Effect to handle responsive behavior
  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      if (!mobile) {
        setIsSidebarOpen(false);
      }
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  if (!admin) {
    return (
      <div className="h-screen flex items-center justify-center text-xl">
        Loading dashboard...
      </div>
    );
  }

  const toggleSidebar = () => {
    if (isMobile) {
      setIsSidebarOpen(!isSidebarOpen);
    } else {
      setIsDesktopSidebarCollapsed(!isDesktopSidebarCollapsed);
    }
  };

  return (
    <div className="min-h-screen bg-[#f0f4f9] overflow-x-hidden w-full max-w-full font-sans antialiased">
      <Sidebar
        activeTab={activeTab}
        onChangeTab={handleTabChange}
        onLogout={onLogout}
        role={admin.role}
        permissions={admin.permissions}
        isMobile={isMobile}
        isSidebarOpen={isSidebarOpen}
        toggleSidebar={() => setIsSidebarOpen(false)}
        isDesktopSidebarCollapsed={isDesktopSidebarCollapsed}
        setIsDesktopSidebarCollapsed={setIsDesktopSidebarCollapsed}
        newTaskCount={newTaskCount}
      />
      <div
        className={`relative transition-all duration-300 ease-in-out ml-0 w-full max-w-full overflow-x-hidden min-h-screen ${
          isDesktopSidebarCollapsed
            ? "md:ml-20 md:w-[calc(100%-5rem)]"
            : "md:ml-64 md:w-[calc(100%-16rem)]"
        }`}
      >
        <Topbar
          admin={admin}
          adminName={admin.name}
          adminEmail={admin.email}
          profilePictureUrl={admin.profilePicture}
          onLogout={onLogout}
          activeTab={activeTab}
          toggleSidebar={toggleSidebar}
          onChangeTab={handleTabChange}
          onRefresh={handleRefresh}
          role={admin.role}
          setSelectedTask={setSelectedTask}
        />
        <main className="p-3 sm:p-4 md:p-6 w-full max-w-full overflow-x-hidden">
          {activeTab === "no-access" ? (
            <NoAccess />
          ) : (
            <SectionRenderer
              key={refreshKey}
              activeTab={activeTab}
              role={admin.role}
              admin={admin}
              onProfilePictureUpdate={handleProfilePictureUpdate}
              onChangeTab={handleTabChange}
              onTasksSeen={handleTasksSeen}
              selectedTask={selectedTask}
              setSelectedTask={setSelectedTask}
            />
          )}
        </main>
      </div>

      <WelcomePopup
        show={showWelcome}
        onClose={() => setShowWelcome(false)}
        role={admin.role}
        adminName={admin.name}
      />
    </div>
  );
};

export default AdminDashboard;
