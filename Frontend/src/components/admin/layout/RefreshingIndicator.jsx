import React from "react";
import { RefreshCw } from "lucide-react";

export default function RefreshingIndicator({ refreshing = false, text = "Refreshing..." }) {
  if (!refreshing) return null;

  return (
    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-indigo-50 text-indigo-600 rounded-full text-xs font-medium animate-pulse border border-indigo-100 shadow-2xs">
      <RefreshCw className="w-3 h-3 animate-spin text-indigo-500" />
      <span>{text}</span>
    </div>
  );
}
