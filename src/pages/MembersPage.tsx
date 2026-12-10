import React, { useState, useEffect } from 'react';
import { apiClient } from '../api/client';
import { useAuth } from '../contexts/AuthContext';
import {
  Users,
  UserPlus,
  Shield,
  Trash2,
  Mail,
  Clock,
  X,
  CheckCircle,
} from 'lucide-react';
import { TableSkeleton } from '../components/Skeleton';

export const MembersPage: React.FC = () => {
  const { organization, user } = useAuth();
  const [members, setMembers] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Invite Modal
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [selectedRoleId, setSelectedRoleId] = useState('');
  const [inviteError, setInviteError] = useState('');
  const [inviteSuccess, setInviteSuccess] = useState('');

  const loadData = async () => {
    try {
      const [membersRes, rolesRes] = await Promise.all([
        apiClient.get('/members'),
        apiClient.get('/roles'),
      ]);

      if (membersRes.data?.success) setMembers(membersRes.data.data);
      if (rolesRes.data?.success) {
        setRoles(rolesRes.data.data);
        if (rolesRes.data.data.length > 0 && !selectedRoleId) {
          const dev = rolesRes.data.data.find((r: any) => r.name === 'Developer');
          setSelectedRoleId(dev ? dev._id : rolesRes.data.data[0]._id);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [organization?.id]);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setInviteError('');
    setInviteSuccess('');

    try {
      const res = await apiClient.post('/members/invite', {
        email: inviteEmail,
        roleId: selectedRoleId,
      });

      if (res.data?.success) {
        setInviteSuccess(`Invitation issued for ${inviteEmail}! Token: ${res.data.data.invitationToken}`);
        setInviteEmail('');
        await loadData();
      }
    } catch (err: any) {
      setInviteError(err.response?.data?.error?.message || 'Failed to send invitation');
    }
  };

  const handleChangeRole = async (targetUserId: string, newRoleId: string) => {
    try {
      await apiClient.patch(`/members/${targetUserId}/role`, { roleId: newRoleId });
      await loadData();
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to update member role');
    }
  };

  const handleRemoveMember = async (targetUserId: string, username: string) => {
    if (!confirm(`Are you sure you want to remove member ${username}?`)) return;

    try {
      await apiClient.delete(`/members/${targetUserId}`);
      await loadData();
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to remove member');
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl lg:text-2xl font-bold text-white tracking-tight flex items-center space-x-2.5">
            <span>Organization Members</span>
          </h1>
          <p className="text-xs text-neutral-400 mt-1">
            Manage your team access, assign predefined or custom roles, and invite collaborators.
          </p>
        </div>

        <button
          onClick={() => setShowInviteModal(true)}
          className="apple-press px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-semibold rounded-xl flex items-center space-x-1.5 transition self-start sm:self-auto shadow-sm"
        >
          <UserPlus className="w-4 h-4 stroke-[2.5]" />
          <span>Invite Member</span>
        </button>
      </div>

      {/* Members Table */}
      <div className="glass-panel rounded-2xl overflow-hidden border border-[#1f2228]">
        {loading ? (
          <TableSkeleton rows={4} />
        ) : members.length === 0 ? (
          <div className="p-12 text-center text-xs text-neutral-400">No members found in this workspace.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-sans">
              <thead className="bg-[#0e1014] text-neutral-400 uppercase font-semibold text-[10px] tracking-wider border-b border-[#1f2228]">
                <tr>
                  <th className="px-6 py-3.5">Member</th>
                  <th className="px-6 py-3.5">Assigned Role</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5">Joined Date</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#181a20]">
                {members.map((m) => (
                  <tr key={m.membershipId} className="hover:bg-[#13151b] transition">
                    <td className="px-6 py-4">
                      <div className="font-semibold text-white">{m.user?.username || 'Invited User'}</div>
                      <div className="text-[11px] text-neutral-400 font-mono mt-0.5">{m.user?.email}</div>
                    </td>
                    <td className="px-6 py-4">
                      <select
                        value={m.role?.id}
                        disabled={organization?.role !== 'Owner' && organization?.role !== 'Admin'}
                        onChange={(e) => handleChangeRole(m.user?.id, e.target.value)}
                        className="px-2.5 py-1 bg-[#14161d] border border-[#232630] rounded-lg text-xs font-semibold text-neutral-200 focus:outline-none focus:border-neutral-500"
                      >
                        {roles.map((r) => (
                          <option key={r._id} value={r._id}>
                            {r.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`px-2 py-0.5 text-[10px] font-semibold rounded-full capitalize ${
                          m.status === 'active'
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                            : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                        }`}
                      >
                        {m.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-neutral-400">
                      {m.joinedAt ? new Date(m.joinedAt).toLocaleDateString() : 'Pending Acceptance'}
                    </td>
                    <td className="px-6 py-4 text-right">
                      {m.user?.id !== user?.id && (
                        <button
                          onClick={() => handleRemoveMember(m.user?.id, m.user?.username)}
                          title="Remove member"
                          className="text-neutral-500 hover:text-rose-400 p-1.5 rounded-lg transition"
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

      {/* Invite Member Modal */}
      {showInviteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <div className="w-full max-w-md glass-modal border border-[#272b35] rounded-3xl p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-white flex items-center space-x-2">
                <UserPlus className="w-4 h-4 text-emerald-400" />
                <span>Invite Team Member</span>
              </h3>
              <button onClick={() => setShowInviteModal(false)} className="text-neutral-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            {inviteError && (
              <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs">
                {inviteError}
              </div>
            )}

            {inviteSuccess && (
              <div className="mb-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs break-all">
                {inviteSuccess}
              </div>
            )}

            <form onSubmit={handleInvite} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-300 mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="collaborator@example.com"
                  className="w-full px-3 py-2 bg-[#14161d] border border-[#232630] rounded-xl text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-neutral-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-300 mb-1">Assigned Role</label>
                <select
                  value={selectedRoleId}
                  onChange={(e) => setSelectedRoleId(e.target.value)}
                  className="w-full px-3 py-2 bg-[#14161d] border border-[#232630] rounded-xl text-xs text-white focus:outline-none focus:border-neutral-500"
                >
                  {roles.map((r) => (
                    <option key={r._id} value={r._id}>
                      {r.name} &mdash; {r.description}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-[#1f2228]">
                <button
                  type="button"
                  onClick={() => setShowInviteModal(false)}
                  className="apple-press px-4 py-2 text-xs font-medium text-neutral-400 hover:text-white rounded-xl"
                >
                  Close
                </button>
                <button
                  type="submit"
                  className="apple-press px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-semibold rounded-xl"
                >
                  Send Invitation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

