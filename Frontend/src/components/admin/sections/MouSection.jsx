import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  FileSignature,
  ShieldCheck,
  ExternalLink,
  FolderLock,
  Lock,
  Copy,
  Check,
  Building2,
  FileCheck2,
  Globe,
  ScrollText,
  ArrowUpRight,
} from "lucide-react";

const PORTAL_URL = "https://udyvexa.com/";

const AGREEMENT_STREAMS = [
  {
    title: "Master Service Agreements (MSA)",
    description: "Enterprise software delivery terms, SLAs, and commercial governance.",
    tag: "Client Legal",
    icon: ScrollText,
    iconStyle: "bg-sky-50 text-[#018ffc] border-sky-100",
  },
  {
    title: "Mutual NDAs & IP Protection",
    description: "Confidentiality covenants, source-code ownership, and data security.",
    tag: "IP & Security",
    icon: Lock,
    iconStyle: "bg-emerald-50 text-emerald-600 border-emerald-100",
  },
  {
    title: "Strategic Tech & Vendor MOUs",
    description: "Cloud alliances, API integration partnerships, and reseller terms.",
    tag: "Alliances",
    icon: Building2,
    iconStyle: "bg-indigo-50 text-indigo-600 border-indigo-100",
  },
];

const GOVERNANCE_PILLARS = [
  {
    title: "Tamper-Proof Audit Trail",
    description: "Encrypted, timestamped archiving with immutable version history.",
    icon: ShieldCheck,
    iconWrap: "bg-emerald-50 text-emerald-600 border-emerald-100",
  },
  {
    title: "Verified Counterparties",
    description: "Standardized legal vetting for enterprise clients and tech vendors.",
    icon: FileCheck2,
    iconWrap: "bg-sky-50 text-[#018ffc] border-sky-100",
  },
  {
    title: "Centralized Web Gateway",
    description: "Direct single-click access to corporate records at udyvexa.com.",
    icon: Globe,
    iconWrap: "bg-cyan-50 text-cyan-600 border-cyan-100",
  },
];

const MouSection = () => {
  const [copied, setCopied] = useState(false);

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(PORTAL_URL);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="space-y-6 max-w-7xl mx-auto"
    >
      {/* Executive Software Company Command Header */}
      <div className="relative overflow-hidden rounded-3xl bg-[#0B1220] text-white border border-slate-800/90 shadow-xl">
        <div
          className="absolute inset-0 pointer-events-none opacity-45"
          style={{
            backgroundImage:
              "radial-gradient(circle at 10% 20%, rgba(1, 143, 252, 0.28), transparent 45%), radial-gradient(circle at 90% 80%, rgba(16, 185, 129, 0.14), transparent 45%)",
          }}
        />

        <div className="relative z-10 px-6 py-6 sm:px-8 sm:py-7 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="flex items-start sm:items-center gap-4">
            <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-[#018ffc] to-[#005bb5] flex items-center justify-center shadow-lg shadow-sky-500/25 shrink-0 border border-sky-400/30">
              <FileSignature className="w-6 h-6 text-white" />
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white">
                  MOU &amp; Legal Agreements Vault
                </h1>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  <ShieldCheck className="w-3 h-3" />
                  Legal &amp; Compliance
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-400 max-w-2xl">
                Centralized repository for enterprise MSAs, mutual NDAs, software licensing terms, and strategic technology partner MOUs.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3 self-start lg:self-auto shrink-0">
            <div className="px-3.5 py-2 rounded-xl bg-slate-900/90 border border-slate-800 text-left lg:text-right">
              <span className="block text-[10px] uppercase tracking-wider font-semibold text-sky-400">
                Corporate Entity
              </span>
              <span className="text-xs font-semibold text-slate-200">
                UDYVEXA Software &amp; Digital Technologies Pvt. Ltd.
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Two-Column Enterprise Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Primary Gateway Card */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200/80 shadow-xs p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-50 border border-sky-100 text-[#018ffc] text-xs font-semibold">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                Verified External Gateway
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <Lock className="w-3.5 h-3.5 text-emerald-600" />
                TLS Secured Endpoint
              </span>
            </div>

            <div className="flex items-start gap-4 mb-6">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-sky-50 to-blue-100/80 border border-sky-200/70 flex items-center justify-center shrink-0">
                <FolderLock className="w-7 h-7 text-[#018ffc]" />
              </div>
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
                  UDYVEXA Enterprise Document Portal
                </h2>
                <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                  Upload, review, and archive executed Memorandums of Understanding, client service contracts, and vendor agreements via the official corporate web portal.
                </p>
              </div>
            </div>

            {/* Destination URL Preview + Copy */}
            <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3.5 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Target Portal URL
                </span>
                <a
                  href={PORTAL_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-mono font-semibold text-slate-800 hover:text-[#018ffc] transition-colors truncate block mt-0.5"
                >
                  {PORTAL_URL}
                </a>
              </div>
              <button
                type="button"
                onClick={handleCopyUrl}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer shrink-0 shadow-2xs"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="text-emerald-700">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-slate-500" />
                    <span>Copy Link</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100">
            <a
              href={PORTAL_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-[#018ffc] to-[#005bb5] text-white rounded-xl shadow-md shadow-sky-500/25 hover:shadow-lg hover:shadow-sky-500/35 transition-all font-semibold text-sm active:scale-[0.99]"
            >
              <span>Launch MOU Document Portal</span>
              <ExternalLink className="w-4 h-4" />
            </a>
            <span className="text-xs text-slate-500">
              Opens <span className="font-medium text-slate-700">udyvexa.com</span> in a new secure tab
            </span>
          </div>
        </div>

        {/* Right Column: Covered Agreement Categories */}
        <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200/80 shadow-xs p-6 sm:p-7 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900 tracking-tight">
                  Covered Agreement Types
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Software &amp; technology governance classifications
                </p>
              </div>
              <a
                href={PORTAL_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Open UDYVEXA portal"
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-sky-50 text-slate-600 hover:text-[#018ffc] flex items-center justify-center transition-colors"
              >
                <ArrowUpRight className="w-4 h-4" />
              </a>
            </div>

            <div className="space-y-3">
              {AGREEMENT_STREAMS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="p-3.5 rounded-2xl bg-slate-50/80 border border-slate-200/70 hover:border-sky-200 transition-colors flex items-start gap-3"
                  >
                    <div
                      className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${item.iconStyle}`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-xs font-bold text-slate-800 truncate">
                          {item.title}
                        </h4>
                        <span className="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-[10px] font-semibold text-slate-600 shrink-0">
                          {item.tag}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <span>Access Control: Authorized Personnel</span>
            <span className="font-semibold text-emerald-600">Active Policy</span>
          </div>
        </div>
      </div>

      {/* Bottom Governance Pillars */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {GOVERNANCE_PILLARS.map((pillar) => {
          const Icon = pillar.icon;
          return (
            <div
              key={pillar.title}
              className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs hover:shadow-md hover:border-slate-300/80 transition-all flex items-start gap-3.5"
            >
              <div
                className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${pillar.iconWrap}`}
              >
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-800">
                  {pillar.title}
                </h4>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  {pillar.description}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </motion.div>
  );
};

export default MouSection;
