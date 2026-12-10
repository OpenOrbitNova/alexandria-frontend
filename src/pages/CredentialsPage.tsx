import React, { useState, useEffect } from 'react';
import { apiClient } from '../api/client';
import { useAuth } from '../contexts/AuthContext';
import {
  KeyRound,
  Plus,
  Trash2,
  Copy,
  Check,
  AlertTriangle,
  X,
  ShieldAlert,
} from 'lucide-react';
import { TableSkeleton } from '../components/Skeleton';

export const CredentialsPage: React.FC = () => {
  const { organization } = useAuth();
  const [credentials, setCredentials] = useState<any[]>([]);
  const [buckets, setBuckets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal State
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [newSecretData, setNewSecretData] = useState<any | null>(null);
  const [copiedSecret, setCopiedSecret] = useState(false);
  const [copiedClientId, setCopiedClientId] = useState(false);

  // Form State
  const [credName, setCredName] = useState('');
  const [selectedBuckets, setSelectedBuckets] = useState<string[]>([]);
  const [selectedScopes, setSelectedScopes] = useState<string[]>([
    'bucket:read',
    'object:read',
    'object:upload',
    'object:download',
    'search:read',
    'version:read',
    'version:download',
  ]);
  const [error, setError] = useState('');

  const loadData = async () => {
    try {
      const [credsRes, bucketsRes] = await Promise.all([
        apiClient.get('/credentials'),
        apiClient.get('/buckets'),
      ]);
      if (credsRes.data?.success) setCredentials(credsRes.data.data);
      if (bucketsRes.data?.success) setBuckets(bucketsRes.data.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [organization?.id]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    try {
      const res = await apiClient.post('/credentials', {
        name: credName,
        allowedBuckets: selectedBuckets.length > 0 ? selectedBuckets : undefined,
        scopes: selectedScopes,
      });

      if (res.data?.success) {
        setNewSecretData(res.data.data);
        setShowGenerateModal(false);
        setCredName('');
        setSelectedBuckets([]);
        await loadData();
      }
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Failed to generate credentials');
    }
  };

  const handleRevoke = async (credId: string, name: string) => {
    if (!confirm(`Are you sure you want to revoke '${name}'? Any applications using this credential will be immediately disconnected.`)) return;

    try {
      await apiClient.delete(`/credentials/${credId}`);
      await loadData();
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to revoke credential');
    }
  };

  const allAvailableScopes = [
    { id: 'bucket:read', label: 'bucket:read (List & inspect buckets)' },
    { id: 'bucket:create', label: 'bucket:create (Create new buckets)' },
    { id: 'object:read', label: 'object:read (Read object headers & stats)' },
    { id: 'object:upload', label: 'object:upload (Upload objects & versions)' },
    { id: 'object:download', label: 'object:download (Download file binaries)' },
    { id: 'object:delete', label: 'object:delete (Delete objects where allowed)' },
    { id: 'search:read', label: 'search:read (Execute metadata search)' },
    { id: 'version:read', label: 'version:read (List version histories)' },
    { id: 'version:download', label: 'version:download (Download historical versions)' },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl lg:text-2xl font-bold text-white tracking-tight flex items-center space-x-2.5">
            <span>Machine-to-Machine API Credentials</span>
          </h1>
          <p className="text-xs text-neutral-400 mt-1">
            Generate Client ID & Secret keys for automated applications, backend services, and programmatic S3 pipelines.
          </p>
        </div>

        <button
          onClick={() => setShowGenerateModal(true)}
          className="apple-press px-4 py-2.5 bg-white hover:bg-neutral-200 text-black text-xs font-semibold rounded-xl flex items-center space-x-2 transition self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Generate API Key</span>
        </button>
      </div>

      {/* Secret Reveal Banner / Modal (ONLY ONCE) */}
      {newSecretData && (
        <div className="p-6 rounded-xl bg-gradient-to-r from-amber-950/60 via-neutral-900 to-neutral-900 border-2 border-amber-500/40 shadow-2xl relative">
          <button
            onClick={() => setNewSecretData(null)}
            className="absolute top-4 right-4 text-neutral-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-start space-x-3 mb-4">
            <div className="w-9 h-9 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center flex-shrink-0">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-amber-300">New API Credentials Generated</h3>
              <p className="text-xs text-neutral-300 mt-0.5">
                Copy your Client Secret now. <strong>Alexandria stores only the cryptographic hash and will never display this secret again!</strong>
              </p>
            </div>
          </div>

          <div className="space-y-3 font-mono text-xs">
            <div>
              <span className="text-[10px] text-neutral-400 uppercase font-sans font-semibold block mb-1">Client ID</span>
              <div className="flex items-center space-x-2 p-2.5 rounded-lg bg-black border border-neutral-800 text-neutral-200">
                <span className="flex-1 break-all select-all">{newSecretData.clientId}</span>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(newSecretData.clientId);
                    setCopiedClientId(true);
                    setTimeout(() => setCopiedClientId(false), 2000);
                  }}
                  className="text-neutral-400 hover:text-white p-1"
                >
                  {copiedClientId ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <span className="text-[10px] text-amber-400 uppercase font-sans font-semibold block mb-1">Client Secret (Never Shown Again)</span>
              <div className="flex items-center space-x-2 p-2.5 rounded-lg bg-black border border-amber-500/40 text-amber-200">
                <span className="flex-1 break-all select-all font-bold">{newSecretData.clientSecret}</span>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(newSecretData.clientSecret);
                    setCopiedSecret(true);
                    setTimeout(() => setCopiedSecret(false), 2000);
                  }}
                  className="text-amber-400 hover:text-white p-1"
                >
                  {copiedSecret ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Credentials Table */}
      <div className="glass-panel rounded-2xl overflow-hidden border border-[#1f2228]">
        {loading ? (
          <TableSkeleton rows={4} />
        ) : credentials.length === 0 ? (
          <div className="p-12 text-center text-xs text-neutral-400">
            No API credentials generated yet. Click &ldquo;Generate API Key&rdquo; to authenticate programmatic pipelines.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-sans">
              <thead className="bg-[#0e1014] text-neutral-400 uppercase font-semibold text-[10px] tracking-wider border-b border-[#1f2228]">
                <tr>
                  <th className="px-6 py-3.5">Credential Name</th>
                  <th className="px-6 py-3.5">Client ID</th>
                  <th className="px-6 py-3.5">Allowed Buckets</th>
                  <th className="px-6 py-3.5">Scopes</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5">Last Used</th>
                  <th className="px-6 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#181a20] font-mono">
                {credentials.map((c) => (
                  <tr key={c.id} className="hover:bg-[#13151b] transition">
                    <td className="px-6 py-4 font-sans font-semibold text-white">{c.name}</td>
                    <td className="px-6 py-4 text-neutral-300 select-all font-mono">{c.clientId}</td>
                    <td className="px-6 py-4 font-sans text-neutral-400">
                      {c.allowedBuckets && c.allowedBuckets.length > 0 ? (
                        <span className="text-[11px] font-mono text-neutral-300">{c.allowedBuckets.map((b: any) => b.name).join(', ')}</span>
                      ) : (
                        <span className="text-[10px] text-emerald-400 font-semibold px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
                          All Buckets
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 font-sans">
                      <span className="text-[11px] text-neutral-400">{c.scopes.length} scopes granted</span>
                    </td>
                    <td className="px-6 py-4 font-sans">
                      <span
                        className={`px-2 py-0.5 text-[10px] font-semibold rounded-full uppercase ${
                          c.status === 'active'
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                            : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                        }`}
                      >
                        {c.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-sans text-neutral-400 text-[11px]">
                      {c.lastUsedAt ? new Date(c.lastUsedAt).toLocaleString() : 'Never'}
                    </td>
                    <td className="px-6 py-4 text-right font-sans">
                      {c.status === 'active' && (
                        <button
                          onClick={() => handleRevoke(c.id, c.name)}
                          className="text-neutral-500 hover:text-rose-400 p-1.5 rounded-lg transition"
                          title="Revoke Credential"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Generate Credential Modal */}
      {showGenerateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 overflow-y-auto">
          <div className="w-full max-w-lg glass-modal border border-[#272b35] rounded-3xl p-6 shadow-2xl my-8">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-white flex items-center space-x-2">
                <KeyRound className="w-4 h-4 text-emerald-400" />
                <span>Generate Machine-to-Machine Credentials</span>
              </h3>
              <button onClick={() => setShowGenerateModal(false)} className="text-neutral-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs">
                {error}
              </div>
            )}

            <form onSubmit={handleGenerate} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-300 mb-1">
                  Credential Name / Purpose <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={credName}
                  onChange={(e) => setCredName(e.target.value)}
                  placeholder="e.g. Production Data Pipeline"
                  className="w-full px-3.5 py-2 bg-[#14161d] border border-[#232630] rounded-xl text-xs text-white focus:outline-none focus:border-neutral-500"
                />
              </div>

              {/* Bucket Restriction */}
              <div>
                <label className="block text-xs font-semibold text-neutral-300 mb-1">
                  Allowed Buckets <span className="text-neutral-500 font-normal">(Leave empty for all buckets)</span>
                </label>
                <div className="space-y-1.5 max-h-32 overflow-y-auto p-2.5 bg-[#12141a] border border-[#232630] rounded-xl">
                  {buckets.map((b) => (
                    <label key={b._id} className="flex items-center space-x-2 text-xs text-neutral-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedBuckets.includes(b._id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedBuckets([...selectedBuckets, b._id]);
                          } else {
                            setSelectedBuckets(selectedBuckets.filter((id) => id !== b._id));
                          }
                        }}
                        className="rounded border-[#2a2e38] text-emerald-500 focus:ring-emerald-500"
                      />
                      <span className="font-mono text-neutral-200">{b.name}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Scope Selection */}
              <div>
                <label className="block text-xs font-semibold text-neutral-300 mb-1">Granted Permission Scopes</label>
                <div className="grid grid-cols-1 gap-1.5 p-2.5 bg-[#12141a] border border-[#232630] rounded-xl max-h-48 overflow-y-auto">
                  {allAvailableScopes.map((scope) => (
                    <label key={scope.id} className="flex items-center space-x-2 text-xs text-neutral-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedScopes.includes(scope.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedScopes([...selectedScopes, scope.id]);
                          } else {
                            setSelectedScopes(selectedScopes.filter((s) => s !== scope.id));
                          }
                        }}
                        className="rounded border-[#2a2e38] text-emerald-500 focus:ring-emerald-500"
                      />
                      <span>{scope.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-[#1f2228]">
                <button
                  type="button"
                  onClick={() => setShowGenerateModal(false)}
                  className="apple-press px-4 py-2 text-xs font-medium text-neutral-400 hover:text-white rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="apple-press px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-semibold rounded-xl"
                >
                  Generate Credentials
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

