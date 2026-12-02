import React, { useState, useEffect, useCallback, lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import axios from "./axiosConfig";
import GlobalLoader from "./components/admin/layout/GlobalLoader";
import "primereact/resources/themes/lara-light-blue/theme.css";
import "primereact/resources/primereact.min.css";
import "primeicons/primeicons.css";

const AdminLogin = lazy(() => import("./components/AdminLogin"));
const AdminDashboard = lazy(() => import("./components/admin/AdminDashboard"));

function App() {
  const [adminInfo, setAdminInfo] = useState(null);
  const [loading, setLoading] = useState(true);

  // Derived state for authentication status
  const isAuthenticated = !!adminInfo;

  // Global 401 interceptor: clear stale session state if cookie expires mid-session
  useEffect(() => {
    const interceptorId = axios.interceptors.response.use(
      (response) => response,
      (error) => {
        const status = error?.response?.status;
        const reqUrl = error?.config?.url || "";
        if (
          status === 401 &&
          !reqUrl.includes("/auth/login") &&
          !reqUrl.includes("/auth/verify")
        ) {
          setAdminInfo(null);
          localStorage.removeItem("adminInfo");
        }
        return Promise.reject(error);
      }
    );
    return () => {
      axios.interceptors.response.eject(interceptorId);
    };
  }, []);

  // Verify active cookie session before mounting dashboard
  useEffect(() => {
    const checkSession = async () => {
      try {
        const res = await axios.get("/auth/verify");
        const adminData = res.data.admin || res.data;
        setAdminInfo(adminData);
        localStorage.setItem("adminInfo", JSON.stringify(adminData));
      } catch (e) {
        if (e?.response?.status !== 401) {
          console.error("Session verification error:", e.message);
        }
        setAdminInfo(null);
        localStorage.removeItem("adminInfo");
      } finally {
        setLoading(false);
      }
    };
    checkSession();
  }, []);

  const handleLogin = (adminData) => {
    if (adminData && typeof adminData === "object") {
      setAdminInfo(adminData);
      localStorage.setItem("adminInfo", JSON.stringify(adminData));
    } else {
      axios.get("/auth/verify").then((res) => {
        const data = res.data.admin || res.data;
        setAdminInfo(data);
        localStorage.setItem("adminInfo", JSON.stringify(data));
      });
    }
  };

  const handleLogout = async () => {
    try {
      await axios.post("/auth/logout");
    } catch (error) {
      console.error("Logout failed:", error);
    } finally {
      setAdminInfo(null);
      localStorage.removeItem("adminInfo");
    }
  };

  const handleUpdateAdmin = useCallback((updatedFields) => {
    setAdminInfo((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, ...updatedFields };
      try {
        localStorage.setItem("adminInfo", JSON.stringify(updated));
      } catch (e) {
        console.error("Failed to update localStorage adminInfo:", e);
      }
      return updated;
    });
  }, []);

  if (loading) {
    return <GlobalLoader visible={true} />;
  }

  return (
    <BrowserRouter>
      <Suspense fallback={<GlobalLoader visible={true} />}>
        <Routes>
          {/* Admin routes */}
          <Route
            path="/admin"
            element={
              isAuthenticated ? (
                <AdminDashboard
                  admin={adminInfo}
                  onLogout={handleLogout}
                  onUpdateAdmin={handleUpdateAdmin}
                />
              ) : (
                <AdminLogin onLogin={handleLogin} />
              )
            }
          />

          {/* Default redirect */}
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

export default App;
