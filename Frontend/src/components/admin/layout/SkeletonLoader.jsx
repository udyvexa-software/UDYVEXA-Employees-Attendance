import React from "react";

export function TableSkeleton({ columns = 6, rows = 5, showHeader = true }) {
  return (
    <div className="w-full space-y-4 animate-pulse">
      {showHeader && (
        <div className="h-10 bg-slate-100/80 rounded-xl w-full flex items-center px-4 gap-4">
          {[...Array(columns)].map((_, i) => (
            <div key={i} className="h-4 bg-slate-200 rounded-md flex-1" />
          ))}
        </div>
      )}
      <div className="space-y-3">
        {[...Array(rows)].map((_, i) => (
          <div
            key={i}
            className="h-12 bg-white rounded-xl border border-slate-100 flex items-center px-4 gap-4 shadow-xs"
          >
            {[...Array(columns)].map((_, j) => (
              <div
                key={j}
                className={`h-4 rounded-md ${
                  j === 0 ? "bg-slate-300 w-1/3" : "bg-slate-200/80 flex-1"
                }`}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function CardGridSkeleton({ count = 4 }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-pulse">
      {[...Array(count)].map((_, i) => (
        <div
          key={i}
          className="p-5 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-3"
        >
          <div className="flex justify-between items-center">
            <div className="h-4 w-24 bg-slate-200 rounded-md"></div>
            <div className="h-8 w-8 bg-slate-200 rounded-xl"></div>
          </div>
          <div className="h-8 w-20 bg-slate-200 rounded-lg"></div>
          <div className="h-3 w-32 bg-slate-200/60 rounded-md"></div>
        </div>
      ))}
    </div>
  );
}

export default function SkeletonLoader() {
  return (
    <div className="w-full space-y-6 animate-pulse p-4 md:p-6 bg-white/50 backdrop-blur-sm rounded-2xl border border-slate-200/80 shadow-xs">
      {/* Header Skeleton */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div className="space-y-2">
          <div className="h-7 w-48 bg-slate-200 rounded-lg"></div>
          <div className="h-4 w-72 bg-slate-200/70 rounded-md"></div>
        </div>
        <div className="flex gap-3">
          <div className="h-10 w-28 bg-slate-200 rounded-xl"></div>
          <div className="h-10 w-28 bg-indigo-200 rounded-xl"></div>
        </div>
      </div>

      {/* Metrics / Cards Grid Skeleton */}
      <CardGridSkeleton count={4} />

      {/* Main Content Area Skeleton */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-xs">
        <div className="flex justify-between items-center">
          <div className="h-6 w-36 bg-slate-200 rounded-lg"></div>
          <div className="h-9 w-40 bg-slate-200 rounded-xl"></div>
        </div>

        {/* Table Rows Skeleton */}
        <TableSkeleton columns={5} rows={5} showHeader={false} />
      </div>
    </div>
  );
}
