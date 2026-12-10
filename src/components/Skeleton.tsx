import React from 'react';

interface SkeletonProps {
  className?: string;
}

export const Skeleton: React.FC<SkeletonProps> = ({ className = '' }) => {
  return <div className={`skeleton-shimmer rounded-lg ${className}`} />;
};

export const TableRowSkeleton: React.FC = () => {
  return (
    <tr className="border-b border-[#181a20]">
      <td className="px-6 py-4">
        <div className="flex items-center space-x-3">
          <Skeleton className="w-5 h-5 rounded-md shrink-0" />
          <div className="space-y-1.5 flex-1 max-w-[220px]">
            <Skeleton className="h-3.5 w-3/4 rounded" />
            <Skeleton className="h-2.5 w-1/2 rounded" />
          </div>
        </div>
      </td>
      <td className="px-6 py-4">
        <Skeleton className="h-3 w-16 rounded" />
      </td>
      <td className="px-6 py-4">
        <Skeleton className="h-3 w-20 rounded" />
      </td>
      <td className="px-6 py-4">
        <Skeleton className="h-5 w-16 rounded-full" />
      </td>
      <td className="px-6 py-4">
        <Skeleton className="h-3 w-24 rounded" />
      </td>
      <td className="px-6 py-4 text-right">
        <div className="flex items-center justify-end space-x-2">
          <Skeleton className="w-7 h-7 rounded-lg" />
          <Skeleton className="w-7 h-7 rounded-lg" />
          <Skeleton className="w-7 h-7 rounded-lg" />
        </div>
      </td>
    </tr>
  );
};

export const TableSkeleton: React.FC<{ rows?: number }> = ({ rows = 5 }) => {
  return (
    <div className="w-full overflow-hidden">
      <table className="w-full text-left">
        <thead className="bg-[#0e1014] border-b border-[#1f2228]">
          <tr>
            <th className="px-6 py-3.5">
              <Skeleton className="h-3 w-20 rounded" />
            </th>
            <th className="px-6 py-3.5">
              <Skeleton className="h-3 w-12 rounded" />
            </th>
            <th className="px-6 py-3.5">
              <Skeleton className="h-3 w-12 rounded" />
            </th>
            <th className="px-6 py-3.5">
              <Skeleton className="h-3 w-16 rounded" />
            </th>
            <th className="px-6 py-3.5">
              <Skeleton className="h-3 w-16 rounded" />
            </th>
            <th className="px-6 py-3.5 text-right">
              <div className="flex justify-end">
                <Skeleton className="h-3 w-14 rounded" />
              </div>
            </th>
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }).map((_, i) => (
            <TableRowSkeleton key={i} />
          ))}
        </tbody>
      </table>
    </div>
  );
};

export const CardSkeleton: React.FC = () => {
  return (
    <div className="glass-panel rounded-2xl p-5 space-y-4 border border-[#1f2228]">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <Skeleton className="w-9 h-9 rounded-xl" />
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-28 rounded" />
            <Skeleton className="h-2.5 w-16 rounded" />
          </div>
        </div>
        <Skeleton className="w-6 h-6 rounded-lg" />
      </div>
      <div className="space-y-2 pt-2">
        <Skeleton className="h-3 w-full rounded" />
        <Skeleton className="h-3 w-4/5 rounded" />
      </div>
      <div className="pt-3 border-t border-[#181a20] flex items-center justify-between">
        <Skeleton className="h-3 w-20 rounded" />
        <Skeleton className="h-3 w-16 rounded" />
      </div>
    </div>
  );
};

export const StatCardSkeleton: React.FC = () => {
  return (
    <div className="glass-panel rounded-2xl p-5 space-y-3 border border-[#1f2228]">
      <div className="flex items-center justify-between">
        <Skeleton className="h-3 w-24 rounded" />
        <Skeleton className="w-9 h-9 rounded-xl" />
      </div>
      <Skeleton className="h-7 w-32 rounded mt-2" />
      <Skeleton className="h-2 w-full rounded-full mt-3" />
      <Skeleton className="h-2.5 w-36 rounded mt-1" />
    </div>
  );
};

export const ListRowSkeleton: React.FC = () => {
  return (
    <div className="flex items-center justify-between p-4 border-b border-[#181a20]">
      <div className="flex items-center space-x-3.5">
        <Skeleton className="w-9 h-9 rounded-full shrink-0" />
        <div className="space-y-1.5">
          <Skeleton className="h-3.5 w-32 rounded" />
          <Skeleton className="h-2.5 w-44 rounded" />
        </div>
      </div>
      <div className="flex items-center space-x-3">
        <Skeleton className="h-6 w-20 rounded-full" />
        <Skeleton className="w-7 h-7 rounded-lg" />
      </div>
    </div>
  );
};

export const RecentActivitySkeleton: React.FC<{ rows?: number }> = ({ rows = 5 }) => {
  return (
    <div className="space-y-3 py-2">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center justify-between py-2.5 border-b border-[#181a20]/60 last:border-b-0">
          <div className="flex items-center space-x-3">
            <Skeleton className="h-3 w-12 rounded" />
            <Skeleton className="h-3 w-10 rounded" />
          </div>
          <Skeleton className="h-5 w-24 rounded-full" />
          <Skeleton className="h-3 w-32 rounded hidden sm:block" />
          <Skeleton className="h-3.5 w-8 rounded shrink-0" />
        </div>
      ))}
    </div>
  );
};

export const DonutCardSkeleton: React.FC = () => {
  return (
    <div className="flex flex-col sm:flex-row lg:flex-col items-center gap-6 py-2">
      <div className="relative w-32 h-32 rounded-full border-[12px] border-[#181a22] flex items-center justify-center shrink-0">
        <Skeleton className="w-16 h-4 rounded" />
      </div>
      <div className="w-full space-y-2.5 pt-1">
        <div className="flex justify-between items-center">
          <Skeleton className="h-3 w-24 rounded" />
          <Skeleton className="h-3 w-12 rounded" />
        </div>
        <div className="flex justify-between items-center">
          <Skeleton className="h-3 w-28 rounded" />
          <Skeleton className="h-3 w-14 rounded" />
        </div>
        <div className="flex justify-between items-center">
          <Skeleton className="h-3 w-20 rounded" />
          <Skeleton className="h-3 w-10 rounded" />
        </div>
      </div>
    </div>
  );
};
