import React, { useMemo, useState } from "react";
import { Search, Users, Check, ArrowRightLeft } from "lucide-react";

const TeamMemberSelector = ({
  candidates = [],
  excludeUserId = null,
  selectedIds = [],
  onChange,
  disabled = false,
}) => {
  const [query, setQuery] = useState("");
  const excludeStr = excludeUserId ? String(excludeUserId) : "";
  const selectedSet = useMemo(
    () => new Set((selectedIds || []).map((id) => String(id))),
    [selectedIds]
  );

  const eligibleCandidates = useMemo(() => {
    const q = query.toLowerCase().trim();
    return (candidates || [])
      .filter((c) => {
        const cid = String(c._id || c.id || "");
        if (!cid || cid === excludeStr) return false;
        if (c.role === "Supreme") return false;
        if (!q) return true;
        return (
          (c.name || "").toLowerCase().includes(q) ||
          (c.email || "").toLowerCase().includes(q) ||
          (c.role || "").toLowerCase().includes(q)
        );
      })
      .sort((a, b) => (a.name || "").localeCompare(b.name || ""));
  }, [candidates, excludeStr, query]);

  const toggleMember = (memberId) => {
    if (disabled) return;
    const idStr = String(memberId);
    const next = new Set(selectedSet);
    if (next.has(idStr)) {
      next.delete(idStr);
    } else {
      next.add(idStr);
    }
    onChange(Array.from(next));
  };

  const handleClearAll = () => {
    if (disabled) return;
    onChange([]);
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Users className="w-3.5 h-3.5 text-indigo-600" />
          <span className="text-xs font-bold text-slate-700">
            Assign Candidates (1 TL per employee)
          </span>
          <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 text-[10px] font-bold tabular-nums">
            {selectedSet.size} selected
          </span>
        </div>
        {selectedSet.size > 0 && !disabled && (
          <button
            type="button"
            onClick={handleClearAll}
            className="text-[11px] font-semibold text-rose-600 hover:text-rose-700 cursor-pointer"
          >
            Clear all
          </button>
        )}
      </div>

      <div className="relative">
        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          disabled={disabled}
          placeholder="Search candidates by name, email, or role..."
          className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 outline-none"
        />
      </div>

      <div className="max-h-48 overflow-y-auto border border-slate-200 rounded-xl bg-white divide-y divide-slate-100">
        {eligibleCandidates.length > 0 ? (
          eligibleCandidates.map((cand) => {
            const cid = String(cand._id || cand.id);
            const checked = selectedSet.has(cid);
            const otherLead =
              cand.assignedTeamLead &&
              String(cand.assignedTeamLead.id || cand.assignedTeamLead._id) !== excludeStr
                ? cand.assignedTeamLead
                : null;

            return (
              <button
                key={cid}
                type="button"
                disabled={disabled}
                onClick={() => toggleMember(cid)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-left transition-colors cursor-pointer disabled:cursor-not-allowed ${
                  checked ? "bg-indigo-50/70" : "hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-4 h-4 rounded-md flex items-center justify-center border shrink-0 transition-colors ${
                      checked
                        ? "bg-indigo-600 border-indigo-600 text-white"
                        : "border-slate-300 bg-white"
                    }`}
                  >
                    {checked && <Check className="w-3 h-3 stroke-[3]" />}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-800 truncate">
                      {cand.name}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {cand.email}
                      {cand.role ? ` • ${cand.role}` : ""}
                    </p>
                  </div>
                </div>
                {otherLead && (
                  <span
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200 shrink-0"
                    title={
                      checked
                        ? `Saving will reassign from ${otherLead.name}`
                        : `Currently assigned to ${otherLead.name}`
                    }
                  >
                    <ArrowRightLeft className="w-2.5 h-2.5" />
                    {checked ? `Move from ${otherLead.name}` : `TL: ${otherLead.name}`}
                  </span>
                )}
              </button>
            );
          })
        ) : (
          <p className="p-4 text-center text-xs text-slate-400">
            No matching employees found.
          </p>
        )}
      </div>
    </div>
  );
};

export default TeamMemberSelector;
