export function SkeletonBox({ className = "" }: { className?: string }) {
  return (
    <div
      className={`animate-pulse rounded-[6px] bg-[#E3E0D5]/70 ${className}`}
      aria-hidden="true"
    />
  );
}

export function KpiSkeletonRow() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {[0, 1, 2, 3].map((i) => (
        <div
          key={i}
          className="rounded-[6px] border border-[#E3E0D5] bg-white p-4 space-y-2"
        >
          <SkeletonBox className="h-3 w-24" />
          <SkeletonBox className="h-7 w-32" />
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="rounded-[6px] border border-[#E3E0D5] bg-white p-4 space-y-3">
      <SkeletonBox className="h-4 w-full" />
      {Array.from({ length: rows }).map((_, i) => (
        <SkeletonBox key={i} className="h-8 w-full" />
      ))}
    </div>
  );
}

export function MapSkeleton() {
  return (
    <div className="h-[420px] rounded-[6px] border border-[#E3E0D5] bg-white p-4 flex items-center justify-center">
      <SkeletonBox className="h-full w-full" />
    </div>
  );
}
