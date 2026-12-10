import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { apiClient } from '../api/client';
import { useAuth } from '../contexts/AuthContext';
import {
  Database,
  Plus,
  Trash2,
  FolderTree,
  Layers,
  X,
  Search,
} from 'lucide-react';
import { CardSkeleton } from '../components/Skeleton';

export const BucketsPage: React.FC = () => {
  const { organization } = useAuth();
  const [buckets, setBuckets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Form State
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [versioning, setVersioning] = useState(false);
  const [metadataFields, setMetadataFields] = useState<Array<{ name: string; type: string; required: boolean }>>([]);
  const [newFieldName, setNewFieldName] = useState('');
  const [newFieldType, setNewFieldType] = useState('string');
  const [error, setError] = useState('');

  const loadBuckets = async () => {
    try {
      const res = await apiClient.get('/buckets');
      if (res.data?.success) {
        setBuckets(res.data.data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBuckets();
  }, [organization?.id]);

  const handleAddField = () => {
    if (!newFieldName.trim()) return;
    setMetadataFields([
      ...metadataFields,
      { name: newFieldName.trim(), type: newFieldType, required: false },
    ]);
    setNewFieldName('');
  };

  const handleRemoveField = (index: number) => {
    setMetadataFields(metadataFields.filter((_, i) => i !== index));
  };

  const handleCreateBucket = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    try {
      await apiClient.post('/buckets', {
        name,
        description,
        versioning,
        metadataSchema: metadataFields,
      });
      setShowCreateModal(false);
      setName('');
      setDescription('');
      setVersioning(false);
      setMetadataFields([]);
      await loadBuckets();
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Failed to create bucket');
    }
  };

  const handleDeleteBucket = async (bucketId: string, bucketName: string) => {
    if (!confirm(`Are you sure you want to delete bucket '${bucketName}'? Bucket must be empty.`)) return;

    try {
      await apiClient.delete(`/buckets/${bucketId}`);
      await loadBuckets();
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to delete bucket');
    }
  };

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const filteredBuckets = buckets.filter((b) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return b.name.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto font-sans pb-16">
      {/* Header & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl lg:text-2xl font-bold text-white tracking-tight flex items-center space-x-2.5">
            <span>Storage Buckets</span>
          </h1>
          <p className="text-xs text-neutral-400 mt-1 max-w-2xl leading-relaxed">
            Multi-tenant object storage buckets with configurable metadata schemas, versioning chains, and granular permissions.
          </p>
        </div>

        <div className="flex items-center space-x-3 w-full sm:w-auto">
          {/* Search Input */}
          <div className="relative flex-1 sm:w-64 lg:w-72">
            <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search buckets by name..."
              className="w-full pl-9 pr-8 py-2 bg-neutral-900 border border-[#1f2228] rounded-xl text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-neutral-500 transition font-sans"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-white p-0.5"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            onClick={() => setShowCreateModal(true)}
            className="apple-press px-4 py-2 bg-white hover:bg-neutral-200 text-black text-xs font-semibold rounded-xl flex items-center space-x-1.5 transition shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Create Bucket</span>
          </button>
        </div>
      </div>

      {/* Buckets Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      ) : buckets.length === 0 ? (
        <div className="glass-panel rounded-3xl p-12 text-center border border-[#1f2228]">
          <Database className="w-12 h-12 text-neutral-600 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-neutral-200">No buckets found</h3>
          <p className="text-xs text-neutral-400 mt-1 max-w-md mx-auto leading-relaxed">
            You haven't created any storage buckets yet. Click the &ldquo;Create Bucket&rdquo; button above to create your first isolated container.
          </p>
        </div>
      ) : filteredBuckets.length === 0 ? (
        <div className="glass-panel rounded-3xl p-12 text-center border border-[#1f2228]">
          <Database className="w-10 h-10 text-neutral-600 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-neutral-200">No buckets matching &ldquo;{searchQuery}&rdquo;</h3>
          <p className="text-xs text-neutral-400 mt-1 max-w-md mx-auto leading-relaxed">
            No storage buckets matched your search query. Try another bucket name.
          </p>
          <button
            onClick={() => setSearchQuery('')}
            className="apple-press mt-4 inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl bg-neutral-900 text-neutral-300 hover:text-white border border-[#1f2228] text-xs font-medium"
          >
            <span>Clear search filter</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredBuckets.map((b) => (
            <div
              key={b._id}
              className="glass-panel rounded-2xl p-5 border border-[#1f2228] hover:border-neutral-700 transition flex flex-col justify-between group"
            >
              <div>
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-xl bg-neutral-900 text-white border border-[#1f2228] flex items-center justify-center">
                      <Database className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-white font-mono tracking-tight">{b.name}</h3>
                      <span className="text-[11px] text-neutral-400 font-sans">
                        {new Date(b.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  {b.settings?.versioning?.enabled && (
                    <span className="px-2 py-0.5 text-[10px] font-semibold rounded-full bg-neutral-900 text-white border border-[#1f2228] flex items-center space-x-1">
                      <Layers className="w-3 h-3" />
                      <span>Versioned</span>
                    </span>
                  )}
                </div>

                {b.description && (
                  <p className="text-xs text-neutral-400 mt-3 line-clamp-2 leading-relaxed">{b.description}</p>
                )}

                <div className="mt-4 pt-3 border-t border-[#1f2228] grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-[10px] uppercase text-neutral-400 font-semibold block">Objects</span>
                    <span className="text-sm font-bold text-white font-mono">{b.stats?.objectCount || 0}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase text-neutral-400 font-semibold block">Total Size</span>
                    <span className="text-sm font-bold text-white font-mono">{formatBytes(b.stats?.totalSizeBytes || 0)}</span>
                  </div>
                </div>

                {b.metadataSchema && b.metadataSchema.length > 0 && (
                  <div className="mt-3">
                    <span className="text-[10px] uppercase text-neutral-400 font-semibold block mb-1">
                      Metadata Schema
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {b.metadataSchema.map((field: any, idx: number) => (
                        <span
                          key={idx}
                          className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-black text-neutral-300 border border-[#1f2228]"
                        >
                          {field.name}:{field.type}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-5 pt-3 border-t border-[#1f2228] flex items-center justify-between">
                <Link
                  to={`/files?bucket=${b.name}`}
                  className="apple-press inline-flex items-center space-x-1.5 text-xs font-semibold text-white hover:text-neutral-300"
                >
                  <FolderTree className="w-3.5 h-3.5" />
                  <span>Browse Files &rarr;</span>
                </Link>

                <button
                  onClick={() => handleDeleteBucket(b._id, b.name)}
                  className="apple-press text-neutral-500 hover:text-rose-400 p-1.5 rounded-lg hover:bg-rose-500/10 transition"
                  title="Delete empty bucket"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Bucket Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-4 overflow-y-auto animate-in fade-in duration-150">
          <div className="w-full max-w-lg glass-modal rounded-3xl p-6 border border-[#1f2228] my-8">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 rounded-xl bg-neutral-900 text-white border border-[#1f2228]">
                  <Database className="w-4 h-4" />
                </div>
                <h3 className="text-base font-bold text-white tracking-tight">Create Storage Bucket</h3>
              </div>
              <button
                onClick={() => setShowCreateModal(false)}
                className="apple-press text-neutral-400 hover:text-white p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="mb-4 p-3 rounded-xl bg-neutral-900 border border-rose-500/30 text-rose-400 text-xs">
                {error}
              </div>
            )}

            <form onSubmit={handleCreateBucket} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-300 mb-1">Bucket Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. documents-vault"
                  className="w-full px-3.5 py-2 bg-neutral-900 border border-[#1f2228] rounded-xl text-xs font-mono text-white focus:outline-none focus:border-neutral-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-300 mb-1">Description</label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Production documents with schema indexing..."
                  className="w-full px-3.5 py-2 bg-neutral-900 border border-[#1f2228] rounded-xl text-xs text-white focus:outline-none focus:border-neutral-600"
                />
              </div>

              <div className="flex items-center space-x-2 pt-1">
                <input
                  type="checkbox"
                  id="versioning"
                  checked={versioning}
                  onChange={(e) => setVersioning(e.target.checked)}
                  className="w-4 h-4 rounded bg-neutral-900 border border-[#1f2228] text-white focus:ring-0"
                />
                <label htmlFor="versioning" className="text-xs text-neutral-200 font-semibold cursor-pointer">
                  Enable Object Versioning
                </label>
              </div>

              {/* Metadata Schema Builder */}
              <div className="pt-3 border-t border-[#1f2228]">
                <span className="text-xs font-bold text-white block mb-1">Custom Metadata Schema</span>
                <p className="text-[11px] text-neutral-400 mb-2">
                  Define typed metadata attributes that will be indexed and queryable for every file uploaded to this bucket.
                </p>

                <div className="flex items-center space-x-2 mb-3">
                  <input
                    type="text"
                    value={newFieldName}
                    onChange={(e) => setNewFieldName(e.target.value)}
                    placeholder="Field name (e.g. department)"
                    className="flex-1 px-3 py-1.5 bg-neutral-900 border border-[#1f2228] rounded-xl text-xs text-white focus:outline-none focus:border-neutral-600 font-mono"
                  />
                  <select
                    value={newFieldType}
                    onChange={(e) => setNewFieldType(e.target.value)}
                    className="px-3 py-1.5 bg-neutral-900 border border-[#1f2228] rounded-xl text-xs text-white focus:outline-none focus:border-neutral-600"
                  >
                    <option value="string">string</option>
                    <option value="number">number</option>
                    <option value="date">date</option>
                    <option value="boolean">boolean</option>
                  </select>
                  <button
                    type="button"
                    onClick={handleAddField}
                    className="apple-press px-3 py-1.5 bg-neutral-800 hover:bg-neutral-700 text-white text-xs font-semibold rounded-xl border border-neutral-700"
                  >
                    Add
                  </button>
                </div>

                {metadataFields.length > 0 && (
                  <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                    {metadataFields.map((field, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between p-2 rounded-xl bg-black border border-[#1f2228] text-xs font-mono"
                      >
                        <span className="text-white">
                          {field.name} <span className="text-neutral-500">({field.type})</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveField(idx)}
                          className="apple-press text-neutral-500 hover:text-rose-400 p-1"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-[#1f2228]">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="apple-press px-4 py-2 text-xs font-medium text-neutral-400 hover:text-white rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="apple-press px-4 py-2 bg-white hover:bg-neutral-200 text-black text-xs font-semibold rounded-xl"
                >
                  Create Bucket
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
