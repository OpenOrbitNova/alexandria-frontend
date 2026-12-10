import React, { useState, useEffect } from 'react';
import { apiClient } from '../api/client';
import { useAuth } from '../contexts/AuthContext';
import { History, CheckCircle, XCircle } from 'lucide-react';
import { TableSkeleton } from '../components/Skeleton';

export const AuditPage: React.FC = () => {
  const { organization } = useAuth();
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const loadAuditLogs = async (p = 1) => {
    setLoading(true);
    try {
      const res = await apiClient.get('/audit', { params: { page: p, limit: 30 } });
      if (res.data?.success) {
        setLogs(res.data.data.logs);
        setPage(res.data.data.page);
        setTotalPages(res.data.data.totalPages);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAuditLogs(1);
  }, [organization?.id]);

  const getActionBadgeClass = (action: string) => {
    const act = (action || '').toUpperCase();
    if (act.includes('UPLOAD') || act.includes('CREATE')) {
      return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
    }
    if (act.includes('DOWNLOAD') || act.includes('GET') || act.includes('PREVIEW') || act.includes('LIST')) {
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
      <div>
        <h1 className="text-xl lg:text-2xl font-bold text-white tracking-tight flex items-center space-x-2.5">
          <span>Security & Activity Audit Logs</span>
        </h1>
        <p className="text-xs text-neutral-400 mt-1">
          Tamper-evident chronological activity trail of security-sensitive operations, storage access, and credentials.
        </p>
      </div>

      <div className="glass-panel rounded-2xl overflow-hidden border border-[#1f2228]">
        {loading ? (
          <TableSkeleton rows={6} />
        ) : logs.length === 0 ? (
          <div className="p-12 text-center text-xs text-neutral-400">No activity recorded yet in this workspace.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-[#0e1014] text-neutral-400 uppercase font-semibold text-[10px] tracking-wider border-b border-[#1f2228] font-sans">
                <tr>
                  <th className="px-6 py-3.5">Timestamp</th>
                  <th className="px-6 py-3.5">Actor</th>
                  <th className="px-6 py-3.5">Action</th>
                  <th className="px-6 py-3.5">Target Resource</th>
                  <th className="px-6 py-3.5">IP Address</th>
                  <th className="px-6 py-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#181a20]">
                {logs.map((log) => (
                  <tr key={log._id} className="hover:bg-[#13151b] transition">
                    <td className="px-6 py-3.5 text-neutral-400 text-[11px] font-mono">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="px-6 py-3.5">
                      <span className="font-semibold text-white font-sans text-xs">
                        {log.actorType === 'dashboard_user' ? 'Dashboard User' : 'API Client'}
                      </span>
                      <div className="text-[10px] text-neutral-400 truncate max-w-xs font-mono">{log.actorId}</div>
                    </td>
                    <td className="px-6 py-3.5 font-sans">
                      <span
                        className={`px-2 py-0.5 rounded-full font-bold border text-[10px] tracking-wide uppercase ${getActionBadgeClass(
                          log.action
                        )}`}
                      >
                        {log.action}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-neutral-300">
                      <span className="text-neutral-400 font-sans capitalize">{log.resourceType}: </span>
                      <span className="font-mono text-neutral-200">{log.resourceId}</span>
                    </td>
                    <td className="px-6 py-3.5 text-neutral-400 text-[11px] font-mono">{log.ipAddress || 'internal'}</td>
                    <td className="px-6 py-3.5 font-sans">
                      {log.status === 'success' ? (
                        <span className="flex items-center space-x-1 text-emerald-400 text-[11px] font-semibold">
                          <CheckCircle className="w-3.5 h-3.5" />
                          <span>Success</span>
                        </span>
                      ) : (
                        <span className="flex items-center space-x-1 text-rose-400 text-[11px] font-semibold">
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Failed</span>
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {totalPages > 1 && (
          <div className="p-4 border-t border-[#1f2228] flex items-center justify-between text-xs font-sans text-neutral-400 bg-[#0e1014]">
            <span>Page {page} of {totalPages}</span>
            <div className="flex space-x-2">
              <button
                disabled={page <= 1}
                onClick={() => loadAuditLogs(page - 1)}
                className="apple-press px-3 py-1.5 bg-[#14161d] hover:bg-[#1b1e27] border border-[#232630] disabled:opacity-30 rounded-xl text-neutral-300"
              >
                Previous
              </button>
              <button
                disabled={page >= totalPages}
                onClick={() => loadAuditLogs(page + 1)}
                className="apple-press px-3 py-1.5 bg-[#14161d] hover:bg-[#1b1e27] border border-[#232630] disabled:opacity-30 rounded-xl text-neutral-300"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
