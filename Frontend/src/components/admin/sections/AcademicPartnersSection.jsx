
import React, { useState } from "react";
import { AnimatePresence } from "framer-motion";
import PageTitle from "../exams/PageTitle";
import Colleges from "../academic-partners/Colleges";
import Institutes from "../academic-partners/Institutes";

export default function AcademicPartnersSection() {
  const [tab, setTab] = useState("colleges");

  return (
    <div className="p-4 md:p-6">
      <PageTitle
        title="Academic Partners"
        right={
          <div className="flex items-center gap-4">
            <div className="bg-white rounded-xl p-1 flex shadow-sm border">
              <button
                onClick={() => setTab("colleges")}
                className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                  tab === "colleges"
                    ? "bg-indigo-600 text-white"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                Colleges
              </button>
              <button
                onClick={() => setTab("institutes")}
                className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                  tab === "institutes"
                    ? "bg-indigo-600 text-white"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                Institutes
              </button>
            </div>
          </div>
        }
      />

      <div className="mt-6">
        <AnimatePresence mode="wait">
          {tab === "colleges" && (
            <Colleges />
          )}
          {tab === "institutes" && (
            <Institutes />
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
