import React, { useCallback, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import confetti from "canvas-confetti";
import { LogIn, LogOut, Calendar, Coffee, Award } from "lucide-react";
import AttendanceManagementSystem from "../../../assets/AttendanceManagementSystem.webp";
import ClockIST from "./ClockIST";
import StatusBadge from "./StatusBadge";
import AttendanceCalendar from "./AttendanceCalendar";
import ReasonModal from "./ReasonModal";
import { safeDate } from "./normalizeTimestamp";
import CreateDailyUpdateModal from "../tasks/CreateDailyUpdateModal";
import { useToast } from "./Toast";
import LeavesReportSection from "./LeavesReportSection"; // New import
import LeaveRequestModal from "./LeaveRequestModal"; // New import

export default function NormalView({
  today = {},
  recent = [],
  onMark,
  admin,
}) {
  const [pending, setPending] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isCreateUpdateModalOpen, setCreateUpdateModalOpen] = useState(false);
  const [showLeavesReport, setShowLeavesReport] = useState(false); // New state
  const [isLeaveRequestModalOpen, setIsLeaveRequestModalOpen] = useState(false); // New state
  const { pushToast } = useToast();

  const hasIn = useMemo(
    () => today?.logs?.some((l) => l.type === "IN"),
    [today]
  );
  const hasOut = useMemo(
    () => today?.logs?.some((l) => l.type === "OUT"),
    [today]
  );

  const showConfetti = (type) => {
    const colors = {
      IN: ["#16a34a", "#34d399"],
      OUT: ["#fb923c", "#fb7185"],
      LEAVE: ["#facc15", "#f59e0b"],
    };
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 },
      colors: colors[type] || colors.LEAVE,
    });
  };

  const doMark = useCallback(
    async (type, reason = "") => {
      setLoading(true);
      try {
        const res = await onMark(type, reason);
        if (res?.ok) {
          const messages = {
            IN: {
              title: "Good morning 👋",
              message: "You're clocked in. Have a productive day!",
            },
            OUT: {
              title: "Good night 🌙",
              message: "You've clocked out. Nice work today!",
            },
          };
          pushToast({
            ...(messages[type] || {
              title: "Saved",
              message: "Marked successfully",
            }),
            intent: "success",
          });
          showConfetti(type);
          if (type === "OUT") {
            setCreateUpdateModalOpen(true);
          }
        } else if (res?.requireReason) {
          setPending({ type });
          setModalOpen(true);
        } else {
          pushToast({
            title: "Error",
            message: res?.message || "Something went wrong",
            intent: "error",
          });
        }
      } catch (err) {
        pushToast({
          title: "Network Error",
          message: err?.message || "Please try again",
          intent: "error",
        });
      } finally {
        setLoading(false);
      }
    },
    [onMark, pushToast]
  );

  const mainButtonAction = () => {
    if (!hasIn) doMark("IN");
    else if (!hasOut) doMark("OUT");
    else
      pushToast({
        title: "Done",
        message: "Completed for today",
        intent: "info",
      });
  };

  const MainButtonIcon = !hasIn ? LogIn : LogOut;
  const mainButtonText = !hasIn
    ? "Clock In"
    : !hasOut
    ? "Clock Out"
    : "Completed";
  const mainButtonClass = !hasIn
    ? "from-green-500 to-green-600"
    : !hasOut
    ? "from-red-500 to-red-600"
    : "from-slate-400 to-slate-500 cursor-not-allowed";

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 p-4 md:p-6">
      {showLeavesReport ? (
        <LeavesReportSection setShowLeavesReport={setShowLeavesReport} admin={admin} />
      ) : (
        <>
          {/* Left Column: Action Center */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className="lg:col-span-1 bg-gradient-to-br from-indigo-50 to-purple-50 rounded-2xl shadow-lg border border-indigo-100 p-4 sm:p-6 flex flex-col items-center text-center"
          >
            <img
              alt="nrml"
              src={AttendanceManagementSystem}
              className="max-w-full h-auto rounded-lg mb-4"
            />
            <h3 className="text-base sm:text-lg font-semibold text-slate-600 mb-2">
              {new Date().toLocaleDateString("en-IN", {
                weekday: "long",
                day: "numeric",
                month: "long",
              })}
            </h3>
            <ClockIST />
            <div className="my-4 sm:my-6">
              <StatusBadge status={today?.status || "—"} />
            </div>
            <div className="w-full space-y-2 sm:space-y-3">
              <button
                onClick={mainButtonAction}
                disabled={loading || (hasIn && hasOut)}
                className={`w-full px-4 py-3 sm:px-6 sm:py-4 rounded-xl font-semibold text-white shadow-lg transform active:scale-95 transition-all duration-300 bg-gradient-to-r ${mainButtonClass} disabled:opacity-70`}
              >
                <span className="inline-flex items-center justify-center gap-2 text-base sm:text-lg">
                  <MainButtonIcon size={20} /> {mainButtonText}
                </span>
              </button>
              <button
                onClick={() => setIsLeaveRequestModalOpen(true)} // Changed onClick
                disabled={loading || today?.status === "Leave"}
                className="w-full px-4 py-2 sm:px-4 sm:py-3 rounded-xl bg-yellow-100 text-yellow-800 font-semibold border border-yellow-200 hover:bg-yellow-200 transition disabled:opacity-70"
              >
                <span className="inline-flex items-center justify-center gap-2 text-sm sm:text-base">
                  <Coffee size={16} /> Request Leave
                </span>
              </button>
              <button
                onClick={() => setShowLeavesReport(true)}
                className="w-full px-4 py-2 sm:px-4 sm:py-3 rounded-xl bg-blue-100 text-blue-800 font-semibold border border-blue-200 hover:bg-blue-200 transition disabled:opacity-70"
              >
                <span className="inline-flex items-center justify-center gap-2 text-sm sm:text-base">
                  <Calendar size={16} /> Leaves Report
                </span>
              </button>
            </div>
          </motion.div>

          {/* Right Column: Information Center */}
          <div className="lg:col-span-2 space-y-4 sm:space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="bg-white rounded-2xl shadow-sm border p-4 sm:p-6"
            >
              <AttendanceCalendar
                recent={recent}
                todayLogs={today?.logs || []}
                showReason={(text) =>
                  pushToast({ title: "Log Details", message: text, intent: "info" })
                }
              />
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="bg-gradient-to-br from-green-50 to-blue-50 rounded-2xl shadow-sm border border-green-100 p-4 sm:p-6"
            >
              <h3 className="font-semibold text-base sm:text-lg text-slate-800 mb-3 sm:mb-4">
                Today's Activity
              </h3>
              <div className="space-y-3 sm:space-y-4">
                {today?.logs?.length > 0 ? (
                  today.logs.map((log, i) => (
                    <div key={i} className="flex items-center gap-3 sm:gap-4">
                      <div
                        className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center ${
                          log.type === "IN"
                            ? "bg-green-100 text-green-600"
                            : "bg-red-100 text-red-600"
                        }`}
                      >
                        {log.type === "IN" ? (
                          <LogIn size={18} />
                        ) : (
                          <LogOut size={18} />
                        )}
                      </div>
                      <div>
                        <p className="font-semibold text-sm sm:text-base text-slate-700">
                          {log.type === "IN" ? "Clocked In" : "Clocked Out"}
                        </p>
                        <p className="text-xs sm:text-sm text-slate-500">
                          {safeDate(log.timestamp).toLocaleTimeString("en-IN", {
                            timeZone: "Asia/Kolkata",
                          })}
                        </p>{" "}
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-slate-500 text-center py-3 sm:py-4">
                    No activity recorded yet for today.
                  </p>
                )}
              </div>
            </motion.div>
            {/* Static Section Example */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="bg-gradient-to-br from-yellow-50 to-orange-50 rounded-2xl shadow-sm border border-yellow-100 p-4 sm:p-6 text-center"
            >
              <Award className="w-8 h-8 sm:w-10 sm:h-10 text-orange-500 mx-auto mb-2 sm:mb-3" />
              <h4 className="font-bold text-base sm:text-lg text-slate-800">
                Stay Productive!
              </h4>
              <p className="text-sm text-slate-600 mt-1">
                "The only way to do great work is to love what you do." - Steve Jobs
              </p>
            </motion.div>
          </div>

          <AnimatePresence>
            {modalOpen && pending && (
              <ReasonModal
                type={pending.type}
                onClose={() => {
                  setModalOpen(false);
                  setPending(null);
                }}
                onSubmit={async (reason) => {
                  setModalOpen(false);
                  await doMark(pending.type, reason);
                  setPending(null);
                }}
              />
            )}
          </AnimatePresence>
          <CreateDailyUpdateModal
            isOpen={isCreateUpdateModalOpen}
            onClose={() => setCreateUpdateModalOpen(false)}
            onUpdateCreated={() => {
              // Handle successful update creation, e.g., show a toast
              pushToast({
                title: "Daily Update Created",
                message: "Your daily update has been successfully recorded.",
                intent: "success",
              });
            }}
            admin={admin}
          />
        </>
      )}
      <LeaveRequestModal
        isOpen={isLeaveRequestModalOpen}
        onClose={() => setIsLeaveRequestModalOpen(false)}
        onLeaveApplied={() => {
            // TODO: Implement logic to refresh leave history in LeavesReportSection
            pushToast({
                title: "Leave Applied",
                message: "Your leave request has been submitted successfully.",
                intent: "success",
            });
        }}
      />
    </div>
  );
}
