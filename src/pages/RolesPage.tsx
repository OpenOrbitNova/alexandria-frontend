import React, { useState, useEffect } from 'react';
import { apiClient } from '../api/client';
import { useAuth } from '../contexts/AuthContext';
import { Shield, Plus, X, Check, Lock } from 'lucide-react';
import { CardSkeleton } from '../components/Skeleton';

export const RolesPage: React.FC = () => {
  const { organization } = useAuth();
  const [roles, setRoles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Custom Role Modal
  const [showModal, setShowModal] = useState(false);
  const [roleName, setRoleName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);
  const [error, setError] = useState('');

  const loadRoles = async () => {
    try {
      const res = await apiClient.get('/roles');
      if (res.data?.success) setRoles(res.data.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRoles();
  }, [organization?.id]);

  const allPermissions = [
    'organization:read',
    'organization:update',
    'member:read',
    'member:invite',
    'member:update',
    'member:remove',
    'role:create',
    'role:read',
    'role:update',
    'role:delete',
    'bucket:create',
    'bucket:read',
    'bucket:update',
    'bucket:delete',
    'object:upload',
    'object:read',
    'object:download',
    'object:delete',
    'metadata:read',
    'metadata:update',
    'search:read',
    'version:read',
    'version:download',
    'credential:create',
    'credential:read',
    'credential:revoke',
    'audit:read',
  ];

  const handleCreateRole = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    try {
      await apiClient.post('/roles', {
        name: roleName,
        description,
        permissions: selectedPermissions,
      });
      setShowModal(false);
      setRoleName('');
      setDescription('');
      setSelectedPermissions([]);
      await loadRoles();
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Failed to create role');
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl lg:text-2xl font-bold text-white tracking-tight flex items-center space-x-2.5">
            <span>Roles & Access Control</span>
          </h1>
          <p className="text-xs text-neutral-400 mt-1">
            Predefined system roles and customizable fine-grained permission assignments.
          </p>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="apple-press px-4 py-2.5 bg-white hover:bg-neutral-200 text-black text-xs font-semibold rounded-xl flex items-center space-x-2 transition self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>New Custom Role</span>
        </button>
      </div>

      {/* Roles Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {roles.map((r) => (
            <div key={r._id} className="glass-panel rounded-2xl p-5 shadow-xl flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-bold text-white tracking-tight">{r.name}</span>
                  {r.isSystemRole ? (
                    <span className="px-2 py-0.5 text-[9px] font-semibold rounded-full bg-neutral-800 text-neutral-400 border border-neutral-700/80 flex items-center space-x-1 font-sans">
                      <Lock className="w-2.5 h-2.5" />
                      <span>System</span>
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 text-[9px] font-semibold rounded-full bg-brand-500/10 text-brand-400 border border-brand-500/20 font-sans">
                      Custom
                    </span>
                  )}
                </div>
                <p className="text-xs text-neutral-400 mb-4 leading-relaxed">{r.description || 'Custom organization role'}</p>

                <div className="pt-3 border-t border-white/5 text-xs">
                  <span className="text-[10px] text-neutral-400 uppercase font-semibold block mb-2 font-sans">Granted Privileges</span>
                  <div className="space-y-1 max-h-48 overflow-y-auto font-mono text-[11px] text-neutral-300 pr-1">
                    {r.permissions.map((p: string) => (
                      <div key={p} className="flex items-center space-x-1.5">
                        <Check className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                        <span className="truncate">{p}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Custom Role Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-lg bg-neutral-900 border border-neutral-800 rounded-xl p-6 shadow-2xl my-8">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-white flex items-center space-x-2">
                <Shield className="w-5 h-5 text-brand-400" />
                <span>Create Custom Role</span>
              </h3>
              <button onClick={() => setShowModal(false)} className="text-neutral-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="mb-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs">
                {error}
              </div>
            )}

            <form onSubmit={handleCreateRole} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-300 mb-1">Role Name</label>
                <input
                  type="text"
                  required
                  value={roleName}
                  onChange={(e) => setRoleName(e.target.value)}
                  placeholder="e.g. Compliance Auditor"
                  className="w-full px-3 py-2 bg-neutral-800 border border-neutral-700 rounded-lg text-xs text-white focus:outline-none focus:border-brand-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-300 mb-1">Description</label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="View files and inspect audit logs only"
                  className="w-full px-3 py-2 bg-neutral-800 border border-neutral-700 rounded-lg text-xs text-white focus:outline-none focus:border-brand-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-300 mb-1">Assigned Permissions</label>
                <div className="space-y-1.5 p-3 rounded-lg bg-neutral-950/70 border border-neutral-800 max-h-56 overflow-y-auto font-mono text-xs">
                  {allPermissions.map((perm) => (
                    <label key={perm} className="flex items-center space-x-2 text-neutral-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedPermissions.includes(perm)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedPermissions([...selectedPermissions, perm]);
                          } else {
                            setSelectedPermissions(selectedPermissions.filter((p) => p !== perm));
                          }
                        }}
                        className="rounded border-neutral-700 text-brand-600 focus:ring-brand-500"
                      />
                      <span>{perm}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-neutral-800">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-xs font-medium text-neutral-400 hover:text-white rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="apple-press px-4 py-2 bg-white hover:bg-neutral-200 text-black text-xs font-semibold rounded-xl"
                >
                  Create Role
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

