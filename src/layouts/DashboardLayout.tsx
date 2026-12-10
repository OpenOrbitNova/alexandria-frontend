import React, { useState, useEffect } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import {
  LayoutDashboard,
  Database,
  FolderTree,
  Search,
  Users,
  Shield,
  KeyRound,
  History,
  LogOut,
  Building2,
  ChevronDown,
  PlusCircle,
  Menu,
  X,
  Library,
  Terminal,
} from 'lucide-react';
import { apiClient } from '../api/client';
import { BucketSearchModal } from '../components/BucketSearchModal';

export const DashboardLayout: React.FC = () => {
  const { user, organization, organizations, logout, switchOrganization, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [showOrgDropdown, setShowOrgDropdown] = useState(false);
  const [showNewOrgModal, setShowNewOrgModal] = useState(false);
  const [showBucketSearch, setShowBucketSearch] = useState(false);
  const [newOrgName, setNewOrgName] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowBucketSearch((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleCreateOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOrgName.trim()) return;
    try {
      await apiClient.post('/organizations', { name: newOrgName });
      setNewOrgName('');
      setShowNewOrgModal(false);
      await refreshProfile();
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to create organization');
    }
  };

  const navSections = [
    {
      title: 'OVERVIEW',
      items: [
        { label: 'Dashboard', to: '/', icon: LayoutDashboard },
        { label: 'File Explorer', to: '/files', icon: FolderTree },
        { label: 'Metadata Search', to: '/search', icon: Search },
      ],
    },
    {
      title: 'STORAGE & INFRA',
      items: [
        { label: 'Buckets', to: '/buckets', icon: Database },
        { label: 'API Credentials', to: '/credentials', icon: KeyRound },
      ],
    },
    {
      title: 'SECURITY & ACCESS',
      items: [
        { label: 'Team Members', to: '/members', icon: Users },
        { label: 'Roles & Access', to: '/roles', icon: Shield },
        { label: 'Audit Logs', to: '/audit', icon: History },
      ],
    },
    {
      title: 'DEVELOPER',
      items: [
        { label: 'API Docs & cURL', to: '/docs', icon: Terminal },
      ],
    },
  ];

  return (
    <div className="flex h-screen bg-black text-white overflow-hidden font-sans">
      {/* Sidebar for Desktop */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-[#0a0b0e] border-r border-[#1f2228] flex flex-col transition-transform duration-200 ease-out lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand */}
        <div className="h-16 px-6 flex items-center justify-between border-b border-[#1f2228] bg-[#0a0b0e]">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center font-bold">
              <Library className="w-4 h-4" />
            </div>
            <div>
              <span className="font-extrabold text-base tracking-tight text-white">
                Alexandria
              </span>
              <span className="text-[10px] block text-neutral-400 font-mono uppercase tracking-wider font-semibold">
                Object Storage
              </span>
            </div>
          </div>
          <button
            className="apple-press lg:hidden text-neutral-400 hover:text-white p-1 rounded-lg"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Workspace Selector */}
        <div className="p-4 border-b border-[#1f2228]">
          <label className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider block mb-1.5 font-sans">
            Active Workspace
          </label>
          <div className="relative">
            <button
              onClick={() => setShowOrgDropdown(!showOrgDropdown)}
              className="apple-press w-full flex items-center justify-between p-2.5 rounded-xl bg-[#12141a] border border-[#1f2228] hover:bg-[#181a22] text-left transition"
            >
              <div className="flex items-center space-x-2.5 truncate">
                <Building2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <div className="truncate">
                  <div className="text-sm font-semibold text-white truncate">
                    {organization?.name || 'Workspace'}
                  </div>
                  <div className="text-[11px] text-neutral-400 capitalize">
                    {organization?.type} &bull; {organization?.role}
                  </div>
                </div>
              </div>
              <ChevronDown className="w-4 h-4 text-neutral-400 shrink-0" />
            </button>

            {showOrgDropdown && (
              <div className="absolute top-full left-0 right-0 mt-2 glass-modal rounded-2xl py-1.5 z-50 border border-[#272b35]">
                <div className="max-h-48 overflow-y-auto">
                  {organizations.map((org) => (
                    <button
                      key={org.organizationId}
                      onClick={() => {
                        switchOrganization(org.organizationId);
                        setShowOrgDropdown(false);
                      }}
                      className={`apple-press w-full text-left px-3 py-2 text-xs flex items-center justify-between hover:bg-[#181a22] transition ${
                        org.organizationId === organization?.id
                          ? 'bg-emerald-500/10 text-emerald-400 font-semibold'
                          : 'text-neutral-300'
                      }`}
                    >
                      <span className="truncate">{org.name}</span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-black text-neutral-400 ml-2 border border-[#1f2228]">
                        {org.role}
                      </span>
                    </button>
                  ))}
                </div>
                <div className="border-t border-[#1f2228] mt-1 pt-1">
                  <button
                    onClick={() => {
                      setShowOrgDropdown(false);
                      setShowNewOrgModal(true);
                    }}
                    className="apple-press w-full text-left px-3 py-2 text-xs text-white hover:bg-[#181a22] flex items-center space-x-2 font-semibold"
                  >
                    <PlusCircle className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Create Organization</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-3 space-y-4 overflow-y-auto">
          {navSections.map((section) => (
            <div key={section.title} className="space-y-1">
              <div className="px-3 text-[10px] font-bold text-neutral-500 uppercase tracking-wider font-mono">
                {section.title}
              </div>
              {section.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) =>
                      `apple-press flex items-center space-x-3 px-3 py-2 rounded-xl text-xs font-medium transition ${
                        isActive
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-semibold shadow-sm'
                          : 'text-neutral-400 hover:text-white hover:bg-[#13151b] border border-transparent'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        {/* User Card */}
        <div className="p-3 border-t border-[#1f2228] bg-[#0a0b0e]">
          <div className="flex items-center justify-between p-2.5 rounded-2xl bg-[#12141a] border border-[#1f2228]">
            <div className="flex items-center space-x-2.5 truncate mr-2">
              <div className="w-8 h-8 rounded-xl bg-[#1b1e26] text-neutral-200 font-bold text-xs flex items-center justify-center border border-[#272b35] shrink-0">
                {user?.username ? user.username.slice(0, 2).toUpperCase() : 'US'}
              </div>
              <div className="truncate">
                <div className="text-xs font-semibold text-white truncate">{user?.username}</div>
                <div className="text-[10px] text-neutral-400 truncate">{organization?.name || user?.email}</div>
              </div>
            </div>
            {/* Gray Logout Button */}
            <button
              onClick={handleLogout}
              title="Sign Out"
              className="apple-press p-2 text-neutral-400 hover:text-white bg-[#191b22] hover:bg-[#22252e] border border-[#272b35] rounded-xl transition shadow-sm shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden bg-black">
        {/* Top Header */}
        <header className="h-16 border-b border-[#1f2228] bg-[#0b0c0f]/90 backdrop-blur-xl px-6 flex items-center justify-between z-10">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => setSidebarOpen(true)}
              className="apple-press lg:hidden text-neutral-400 hover:text-white p-1 rounded-lg"
            >
              <Menu className="w-6 h-6" />
            </button>

            {/* Header Search Bar */}
            <div
              onClick={() => setShowBucketSearch(true)}
              className="hidden sm:flex items-center space-x-2.5 px-3.5 py-1.5 rounded-xl bg-[#13151b] border border-[#20232b] text-xs text-neutral-400 w-64 lg:w-80 cursor-pointer hover:border-neutral-600 transition"
            >
              <Search className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
              <span className="text-neutral-400">Search buckets...</span>
              <kbd className="ml-auto text-[10px] font-mono bg-[#1c1f27] text-neutral-400 px-1.5 py-0.5 rounded border border-[#282c37]">⌘K</kbd>
            </div>
          </div>

          <div className="flex items-center space-x-3 ml-auto">
            <div className="flex items-center space-x-2 text-xs">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              <span className="text-neutral-400 font-sans">
                Cluster: <strong className="text-white">Healthy</strong>
              </span>
            </div>
            <div className="h-4 w-px bg-[#1f2228]"></div>
            <span className="px-2.5 py-1 text-xs font-semibold uppercase tracking-wider rounded-full bg-[#12141a] text-white border border-[#1f2228]">
              {organization?.role || 'Member'}
            </span>
          </div>
        </header>

        {/* Dynamic Outlet */}
        <main className="flex-1 overflow-y-auto p-6 lg:p-8 bg-black">
          <Outlet />
        </main>
      </div>

      {/* Create Organization Modal */}
      {showNewOrgModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-4 animate-in fade-in duration-150">
          <div className="w-full max-w-md glass-modal rounded-3xl p-6 border border-neutral-800">
            <h3 className="text-lg font-bold text-white tracking-tight mb-2">Create New Organization</h3>
            <p className="text-xs text-neutral-400 mb-4 leading-relaxed">
              Organizations provide isolated multi-tenant workspaces where you can invite team members and configure buckets.
            </p>
            <form onSubmit={handleCreateOrg}>
              <label className="block text-xs font-semibold text-neutral-300 mb-1">Organization Name</label>
              <input
                type="text"
                required
                value={newOrgName}
                onChange={(e) => setNewOrgName(e.target.value)}
                placeholder="e.g. Acme Financial Technologies"
                className="w-full px-3.5 py-2 bg-neutral-900 border border-neutral-800 rounded-xl text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-neutral-600 mb-5"
              />
              <div className="flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowNewOrgModal(false)}
                  className="apple-press px-4 py-2 text-xs font-medium text-neutral-400 hover:text-white rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="apple-press px-4 py-2 bg-white hover:bg-neutral-200 text-black text-xs font-semibold rounded-xl"
                >
                  Create Organization
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bucket Search & Quick Navigation Modal */}
      <BucketSearchModal
        isOpen={showBucketSearch}
        onClose={() => setShowBucketSearch(false)}
      />
    </div>
  );
};
