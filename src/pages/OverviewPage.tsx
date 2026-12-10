import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { apiClient } from '../api/client';
import {
  Database,
  Files,
  HardDrive,
  Plus,
  ArrowUpRight,
  FolderTree,
  KeyRound,
  ShieldCheck,
  History,
  CheckCircle,
  XCircle,
} from 'lucide-react';
import {
  StatCardSkeleton,
  TableSkeleton,
  RecentActivitySkeleton,
  DonutCardSkeleton,
} from '../components/Skeleton';

export const OverviewPage: React.FC = () => {
  const { user, organization } = useAuth();
  const [buckets, setBuckets] = useState<any[]>([]);
  const [credentialsCount, setCredentialsCount] = useState<number>(0);
  const [recentLogs, setRecentLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadOverviewData = async () => {
      try {
        const [bucketsRes, credsRes, auditRes] = await Promise.allSettled([
          apiClient.get('/buckets'),
          apiClient.get('/credentials'),
          apiClient.get('/audit', { params: { limit: 5 } }),
        ]);

        if (bucketsRes.status === 'fulfilled' && bucketsRes.value.data?.success) {
          setBuckets(bucketsRes.value.data.data);
        }
        if (credsRes.status === 'fulfilled' && credsRes.value.data?.success) {
          setCredentialsCount(credsRes.value.data.data.length || 0);
        }
        if (auditRes.status === 'fulfilled' && auditRes.value.data?.success) {
          setRecentLogs(auditRes.value.data.data.logs || []);
        }
      } catch (e) {
        console.error('Failed to load overview data', e);
      } finally {
        setLoading(false);
      }
    };
    loadOverviewData();
  }, [organization?.id]);

  const totalStorageBytes = buckets.reduce((acc, b) => acc + (b.stats?.totalSizeBytes || 0), 0);
  const totalObjectsCount = buckets.reduce((acc, b) => acc + (b.stats?.objectCount || 0), 0);
  const maxStorageBytes = (organization as any)?.orgDoc?.settings?.maxStorageBytes || 53687091200; // 50GB default

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const usagePercent = Math.min(100, Math.max(0.01, Number(((totalStorageBytes / maxStorageBytes) * 100).toFixed(2))));

  // 100% Real Storage Allocation by Bucket from MongoDB
  const bucketColors = ['#10b981', '#06b6d4', '#8b5cf6', '#f59e0b', '#ec4899', '#3b82f6'];
  const bucketsWithData = buckets.filter((b) => (b.stats?.totalSizeBytes || 0) > 0);

  let accumulatedOffset = 0;
  const circumference = 2 * Math.PI * 38; // ~238.76

  const bucketSlices = (bucketsWithData.length > 0 ? bucketsWithData : buckets).map((b, idx) => {
    const bytes = b.stats?.totalSizeBytes || 0;
    const percent = totalStorageBytes > 0
      ? Math.max(2, Math.round((bytes / totalStorageBytes) * 100))
      : Math.round(100 / Math.max(1, buckets.length));

    const strokeLength = (percent / 100) * circumference;
    const strokeDasharray = `${strokeLength} ${circumference - strokeLength}`;
    const strokeDashoffset = -accumulatedOffset;
    accumulatedOffset += strokeLength;

    return {
      bucketName: b.name,
      bytes,
      objects: b.stats?.objectCount || 0,
      percent,
      color: bucketColors[idx % bucketColors.length],
      strokeDasharray,
      strokeDashoffset,
    };
  });

  const getActionBadgeClass = (action: string) => {
    const act = (action || '').toUpperCase();
    if (act.includes('UPLOAD') || act.includes('CREATE')) {
      return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
    }
    if (act.includes('DOWNLOAD') || act.includes('GET') || act.includes('PREVIEW')) {
      return 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20';
    }
    if (act.includes('DELETE') || act.includes('REVOKE') || act.includes('FAIL')) {
      return 'bg-rose-500/10 text-rose-400 border-rose-500/20';
    }
    if (act.includes('AUTH') || act.includes('LOGIN') || act.includes('KEY')) {
      return 'bg-violet-500/10 text-violet-400 border-violet-500/20';
    }
    return 'bg-neutral-800 text-neutral-300 border-neutral-700';
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto font-sans pb-16">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-extrabold text-white tracking-tight">
            Dashboard
          </h1>
          <p className="text-xs text-neutral-400 mt-1">
            Storage cluster overview for <span className="text-white font-medium">{organization?.name || 'Workspace'}</span>. Authenticated as <span className="text-emerald-400 font-mono">{user?.username}</span>.
          </p>
        </div>

        <div className="flex items-center space-x-3 shrink-0">
          <Link
            to="/buckets"
            className="apple-press px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-semibold flex items-center space-x-1.5 transition shadow-sm"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>New Bucket</span>
          </Link>
          <Link
            to="/files"
            className="apple-press px-3.5 py-2 rounded-xl bg-[#14161d] hover:bg-[#1a1d26] text-neutral-300 border border-[#21242d] text-xs font-semibold flex items-center space-x-1.5 transition"
          >
            <FolderTree className="w-3.5 h-3.5 text-neutral-400" />
            <span>Browse Files</span>
          </Link>
        </div>
      </div>

      {/* 4 Storage Metric Cards */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <StatCardSkeleton key={i} />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Storage Capacity */}
          <div className="glass-panel rounded-2xl p-5 border border-[#1f2228] transition relative overflow-hidden flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-neutral-400">Storage Used</span>
                <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center font-bold">
                  <HardDrive className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-2.5">
                <div className="text-2xl lg:text-3xl font-extrabold text-white tracking-tight">
                  {formatBytes(totalStorageBytes)}
                </div>
                <div className="flex items-center space-x-1.5 text-xs text-neutral-400 mt-1 font-mono">
                  <span>of {formatBytes(maxStorageBytes)} allocated</span>
                </div>
              </div>
            </div>
            {/* Real Quota Progress */}
            <div className="mt-4 pt-3 border-t border-[#181a20]">
              <div className="flex justify-between text-[11px] font-mono text-neutral-400 mb-1">
                <span>Quota Usage</span>
                <span className="text-emerald-400 font-bold">{usagePercent}%</span>
              </div>
              <div className="w-full bg-[#161820] rounded-full h-1.5 overflow-hidden">
                <div
                  className="bg-emerald-500 h-1.5 rounded-full transition-all duration-500"
                  style={{ width: `${Math.max(2, usagePercent)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Card 2: Active Buckets */}
          <div className="glass-panel rounded-2xl p-5 border border-[#1f2228] transition relative overflow-hidden flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-neutral-400">Storage Buckets</span>
                <div className="w-9 h-9 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 flex items-center justify-center font-bold">
                  <Database className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-2.5">
                <div className="text-2xl lg:text-3xl font-extrabold text-white tracking-tight">
                  {buckets.length}
                </div>
                <div className="text-xs text-neutral-400 mt-1">
                  Active storage containers
                </div>
              </div>
            </div>
            <div className="mt-4 pt-3 border-t border-[#181a20] flex items-center justify-between text-[11px] text-neutral-400">
              <span>Cryptographic isolation</span>
              <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
            </div>
          </div>

          {/* Card 3: Total Objects */}
          <div className="glass-panel rounded-2xl p-5 border border-[#1f2228] transition relative overflow-hidden flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-neutral-400">Stored Objects</span>
                <div className="w-9 h-9 rounded-xl bg-violet-500/10 text-violet-400 border border-violet-500/20 flex items-center justify-center font-bold">
                  <Files className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-2.5">
                <div className="text-2xl lg:text-3xl font-extrabold text-white tracking-tight font-mono">
                  {totalObjectsCount.toLocaleString()}
                </div>
                <div className="text-xs text-neutral-400 mt-1 font-mono">
                  tracked file versions
                </div>
              </div>
            </div>
            <div className="mt-4 pt-3 border-t border-[#181a20] flex items-center justify-between text-[11px] text-neutral-400">
              <span>Metadata indexed</span>
              <span className="text-violet-400 font-mono text-[10px] font-semibold uppercase">S3 / R2</span>
            </div>
          </div>

          {/* Card 4: API Access Credentials */}
          <div className="glass-panel rounded-2xl p-5 border border-[#1f2228] transition relative overflow-hidden flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-neutral-400">Programmatic Access</span>
                <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center justify-center font-bold">
                  <KeyRound className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-2.5">
                <div className="text-2xl lg:text-3xl font-extrabold text-white tracking-tight">
                  {credentialsCount}
                </div>
                <div className="text-xs text-neutral-400 mt-1">
                  Active client credentials
                </div>
              </div>
            </div>
            <div className="mt-4 pt-3 border-t border-[#181a20] flex items-center justify-between text-[11px] text-neutral-400">
              <Link to="/credentials" className="apple-press text-amber-400 hover:text-amber-300 font-medium flex items-center space-x-1">
                <span>Manage API Keys</span>
                <ArrowUpRight className="w-3 h-3" />
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Actual Data Section: Real Storage Allocation Donut & Real Recent Audit Events */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Real Storage Allocation by Bucket Donut Chart (1/3 width) */}
        <div className="glass-panel rounded-2xl p-6 border border-[#1f2228] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1">
              <h3 className="text-sm font-bold text-white tracking-tight">Storage by Bucket</h3>
              <span className="text-[10px] text-neutral-400 font-mono">{buckets.length} buckets</span>
            </div>
            <p className="text-xs text-neutral-400 mb-5">Capacity allocation across storage containers</p>

            {loading ? (
              <DonutCardSkeleton />
            ) : buckets.length === 0 ? (
              <div className="p-8 text-center">
                <Database className="w-8 h-8 text-neutral-600 mx-auto mb-2" />
                <p className="text-xs text-neutral-400">No buckets created yet.</p>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row lg:flex-col items-center gap-6">
                {/* SVG Donut */}
                <div className="relative w-32 h-32 shrink-0">
                  <svg className="w-32 h-32 -rotate-90" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="38" stroke="#181a22" strokeWidth="12" fill="none" />
                    {bucketSlices.map((slice, i) => (
                      <circle
                        key={i}
                        cx="50"
                        cy="50"
                        r="38"
                        stroke={slice.color}
                        strokeWidth="12"
                        strokeDasharray={slice.strokeDasharray}
                        strokeDashoffset={slice.strokeDashoffset}
                        fill="none"
                        className="transition-all duration-300"
                      />
                    ))}
                  </svg>
                  {/* Center Text */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-xs font-extrabold text-white tracking-tight font-mono">
                      {totalStorageBytes > 0 ? formatBytes(totalStorageBytes) : `${buckets.length} B`}
                    </span>
                    <span className="text-[9px] text-neutral-400 font-mono uppercase">
                      {totalObjectsCount} files
                    </span>
                  </div>
                </div>

                {/* Dynamic Real Bucket Legend */}
                <div className="w-full space-y-2 text-xs">
                  {bucketSlices.slice(0, 4).map((slice, idx) => (
                    <div key={idx} className="flex items-center justify-between space-x-2">
                      <div className="flex items-center space-x-2 truncate">
                        <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: slice.color }} />
                        <span className="text-neutral-300 truncate font-mono text-[11px]">{slice.bucketName}</span>
                      </div>
                      <span className="font-semibold text-white font-mono shrink-0 text-[11px]">
                        {slice.bytes > 0 ? formatBytes(slice.bytes) : `${slice.percent}%`}
                      </span>
                    </div>
                  ))}
                  {bucketSlices.length > 4 && (
                    <div className="text-[10px] text-neutral-500 text-right pt-1 font-mono">
                      +{bucketSlices.length - 4} more buckets
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-[#181a20] flex items-center justify-between text-xs">
            <span className="text-neutral-400">Total Files</span>
            <span className="text-white font-mono font-semibold">{totalObjectsCount}</span>
          </div>
        </div>

        {/* Real Live Cluster Operations from Audit Trail (2/3 width) */}
        <div className="lg:col-span-2 glass-panel rounded-2xl p-6 border border-[#1f2228] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center space-x-2">
                <History className="w-4 h-4 text-emerald-400" />
                <h3 className="text-sm font-bold text-white tracking-tight">Recent Cluster Activity</h3>
              </div>
              <Link
                to="/audit"
                className="apple-press text-xs text-neutral-400 hover:text-white font-medium flex items-center space-x-1"
              >
                <span>View Full Audit Log</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <p className="text-xs text-neutral-400 mb-4">Live security and storage operations recorded in this workspace</p>

            {loading ? (
              <RecentActivitySkeleton rows={5} />
            ) : recentLogs.length === 0 ? (
              <div className="p-8 text-center text-xs text-neutral-500">
                No activity recorded yet in this workspace.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs font-mono">
                  <thead className="bg-[#0e1014] text-neutral-400 uppercase font-semibold text-[10px] tracking-wider border-b border-[#1f2228] font-sans">
                    <tr>
                      <th className="px-4 py-2.5">Time</th>
                      <th className="px-4 py-2.5">Actor</th>
                      <th className="px-4 py-2.5">Action</th>
                      <th className="px-4 py-2.5">Target</th>
                      <th className="px-4 py-2.5 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#181a20]">
                    {recentLogs.map((log) => (
                      <tr key={log._id} className="hover:bg-[#13151b] transition">
                        <td className="px-4 py-3 text-neutral-400 text-[11px] whitespace-nowrap">
                          {new Date(log.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </td>
                        <td className="px-4 py-3 font-sans text-white text-xs whitespace-nowrap">
                          {log.actorType === 'dashboard_user' ? 'User' : 'API Client'}
                        </td>
                        <td className="px-4 py-3 font-sans">
                          <span
                            className={`px-2 py-0.5 rounded-full font-bold border text-[9px] tracking-wide uppercase ${getActionBadgeClass(
                              log.action
                            )}`}
                          >
                            {log.action}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-neutral-300 font-mono text-[11px] truncate max-w-[200px]">
                          {log.resourceId || log.resourceType}
                        </td>
                        <td className="px-4 py-3 text-right font-sans">
                          {log.status === 'success' ? (
                            <span className="inline-flex items-center space-x-1 text-emerald-400 text-[11px] font-semibold">
                              <CheckCircle className="w-3 h-3" />
                              <span>OK</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center space-x-1 text-rose-400 text-[11px] font-semibold">
                              <XCircle className="w-3 h-3" />
                              <span>Err</span>
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-[#181a20] flex items-center justify-between text-xs font-mono text-neutral-400">
            <span>Audit status: Tamper-evident</span>
            <span className="text-emerald-400 flex items-center space-x-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>Live logging</span>
            </span>
          </div>
        </div>
      </div>

      {/* Storage Buckets Table */}
      <div className="glass-panel rounded-2xl overflow-hidden border border-[#1f2228]">
        <div className="p-5 border-b border-[#1f2228] flex items-center justify-between bg-[#0e1014]">
          <div className="flex items-center space-x-2">
            <Database className="w-4 h-4 text-emerald-400" />
            <h3 className="text-sm font-bold text-white">Storage Buckets</h3>
          </div>
          <Link
            to="/buckets"
            className="apple-press text-xs text-neutral-400 hover:text-white font-semibold flex items-center space-x-1"
          >
            <span>Manage All</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {loading ? (
          <TableSkeleton rows={4} />
        ) : buckets.length === 0 ? (
          <div className="p-12 text-center">
            <Database className="w-10 h-10 text-neutral-600 mx-auto mb-3" />
            <p className="text-sm font-semibold text-neutral-200">No buckets created yet</p>
            <p className="text-xs text-neutral-400 mt-1 max-w-sm mx-auto">
              Create your first S3-compatible storage bucket with custom metadata schemas and optional versioning.
            </p>
            <Link
              to="/buckets"
              className="apple-press mt-4 inline-flex items-center space-x-2 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Bucket</span>
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-sans">
              <thead className="bg-[#0e1014] text-neutral-400 uppercase font-semibold text-[10px] tracking-wider border-b border-[#1f2228]">
                <tr>
                  <th className="px-6 py-3.5">Bucket Name</th>
                  <th className="px-6 py-3.5">Versioning</th>
                  <th className="px-6 py-3.5">Objects</th>
                  <th className="px-6 py-3.5">Size</th>
                  <th className="px-6 py-3.5">Metadata Fields</th>
                  <th className="px-6 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#181a20] font-mono">
                {buckets.map((b) => (
                  <tr key={b._id} className="hover:bg-[#13151b] transition">
                    <td className="px-6 py-4 font-mono font-medium text-white">
                      <div className="flex items-center space-x-2">
                        <Database className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="font-semibold text-white">{b.name}</span>
                      </div>
                      {b.description && (
                        <div className="text-[11px] text-neutral-400 font-sans mt-0.5">{b.description}</div>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      {b.settings?.versioning?.enabled ? (
                        <span className="px-2 py-0.5 text-[10px] font-semibold rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-sans">
                          Enabled
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 text-[10px] font-semibold rounded-full bg-neutral-900 text-neutral-400 font-sans border border-[#1f2228]">
                          Disabled
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-neutral-300 font-mono">{b.stats?.objectCount || 0}</td>
                    <td className="px-6 py-4 text-neutral-300 font-mono">{formatBytes(b.stats?.totalSizeBytes || 0)}</td>
                    <td className="px-6 py-4 text-neutral-400 font-sans">
                      {b.metadataSchema?.length || 0} fields
                    </td>
                    <td className="px-6 py-4 text-right font-sans">
                      <Link
                        to={`/files?bucket=${b.name}`}
                        className="apple-press text-neutral-300 hover:text-white font-semibold flex items-center justify-end space-x-1"
                      >
                        <span>Browse Files</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
