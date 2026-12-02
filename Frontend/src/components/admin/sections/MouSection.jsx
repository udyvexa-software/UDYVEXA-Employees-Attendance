import React from "react";
import { motion } from "framer-motion";
import { FilePlus2, FileCheck, ShieldCheck, ExternalLink, FolderLock, Sparkles } from "lucide-react";

const MouSection = () => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="space-y-6"
    >
      {/* Hero Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#02122c] via-[#012356] to-[#003882] p-6 md:p-8 text-white shadow-xl shadow-blue-950/20">
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-80 h-80 rounded-full bg-blue-500/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 right-1/4 w-60 h-60 rounded-full bg-cyan-400/10 blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#018ffc] to-[#004bb0] flex items-center justify-center shadow-lg shadow-blue-500/30 shrink-0">
              <FilePlus2 className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
                MOU Documents & Agreements Vault
              </h1>
              <p className="text-blue-200/90 text-sm mt-0.5">
                Centralized repository for institutional affiliations, university MOUs, and corporate partnership contracts
              </p>
            </div>
          </div>
          <div className="hidden lg:block text-right">
            <span className="text-xs uppercase tracking-wider font-semibold text-blue-300/80">Compliance & Legal</span>
            <p className="text-sm font-medium text-white/90">UDYVEXA Technologies</p>
          </div>
        </div>
      </div>

      {/* Main Hub Card */}
      <div className="bg-white rounded-3xl shadow-xs border border-slate-200/80 p-8 md:p-12 text-center max-w-3xl mx-auto">
        <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-blue-50 to-sky-100 border border-blue-100 flex items-center justify-center mx-auto mb-6 text-[#018ffc] shadow-xs">
          <FolderLock className="w-10 h-10 text-[#018ffc]" />
        </div>

        <h2 className="text-xl md:text-2xl font-bold text-slate-800 mb-3 tracking-tight">
          Enterprise Cloud Document Vault
        </h2>
        <p className="text-slate-600 text-sm max-w-lg mx-auto mb-8 leading-relaxed">
          Upload, organize, and archive signed Memorandums of Understanding (MOU), academic partnerships, and corporate training agreements through the verified document gateway.
        </p>

        {/* Feature Pills Grid */}
        <div className="grid sm:grid-cols-3 gap-4 mb-8 text-left">
          <div className="bg-slate-50/80 border border-slate-200/60 rounded-2xl p-4">
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center mb-2">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <h4 className="text-xs font-bold text-slate-800">Tamper-Proof Audit</h4>
            <p className="text-[11px] text-slate-500 mt-1">Encrypted and timestamped agreement storage</p>
          </div>

          <div className="bg-slate-50/80 border border-slate-200/60 rounded-2xl p-4">
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-[#018ffc] flex items-center justify-center mb-2">
              <FileCheck className="w-4 h-4" />
            </div>
            <h4 className="text-xs font-bold text-slate-800">Verified Affiliations</h4>
            <p className="text-[11px] text-slate-500 mt-1">Direct linkage to Partner Colleges and Institutes</p>
          </div>

          <div className="bg-slate-50/80 border border-slate-200/60 rounded-2xl p-4">
            <div className="w-8 h-8 rounded-lg bg-cyan-50 text-cyan-600 flex items-center justify-center mb-2">
              <Sparkles className="w-4 h-4" />
            </div>
            <h4 className="text-xs font-bold text-slate-800">Real-time Sync</h4>
            <p className="text-[11px] text-slate-500 mt-1">Instant availability across administrative portals</p>
          </div>
        </div>

        {/* Primary Action Link */}
        <a
          href="https://www.aspirenext.in/admin/uploads"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2.5 px-8 py-3.5 bg-gradient-to-r from-[#018ffc] to-[#0066cc] text-white rounded-xl shadow-lg shadow-blue-500/25 hover:shadow-xl hover:shadow-blue-500/35 transition-all font-semibold text-sm active:scale-95"
        >
          <span>Launch MOU Document Portal</span>
          <ExternalLink className="w-4 h-4" />
        </a>
      </div>
    </motion.div>
  );
};

export default MouSection;
