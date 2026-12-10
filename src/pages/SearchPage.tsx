import React, { useState, useEffect } from 'react';
import { apiClient } from '../api/client';
import { useAuth } from '../contexts/AuthContext';
import {
  Search,
  Filter,
  Plus,
  Trash2,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import { ObjectTableView } from '../components/ObjectTableView';

export const SearchPage: React.FC = () => {
  const { organization } = useAuth();
  const [buckets, setBuckets] = useState<any[]>([]);
  const [selectedBucket, setSelectedBucket] = useState<any | null>(null);

  // Filters State
  const [filters, setFilters] = useState<
    Array<{ field: string; operator: string; value: any }>
  >([]);
  const [logicalOp, setLogicalOp] = useState<'AND' | 'OR'>('AND');

  // Search Results
  const [results, setResults] = useState<any[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    const loadBuckets = async () => {
      try {
        const res = await apiClient.get('/buckets');
        if (res.data?.success && res.data.data.length > 0) {
          setBuckets(res.data.data);
          setSelectedBucket(res.data.data[0]);
        }
      } catch (e) {
        console.error(e);
      }
    };
    loadBuckets();
  }, [organization?.id]);

  const handleAddFilter = () => {
    if (!selectedBucket || !selectedBucket.metadataSchema || selectedBucket.metadataSchema.length === 0) {
      alert('Selected bucket has no metadata schema defined');
      return;
    }
    const defaultField = selectedBucket.metadataSchema[0];
    setFilters([
      ...filters,
      { field: defaultField.name, operator: 'equals', value: '' },
    ]);
  };

  const handleRemoveFilter = (index: number) => {
    setFilters(filters.filter((_, i) => i !== index));
  };

  const handleFilterChange = (index: number, key: string, val: any) => {
    const updated = [...filters];
    updated[index] = { ...updated[index], [key]: val };
    setFilters(updated);
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBucket) return;
    setError('');
    setLoading(true);

    try {
      const res = await apiClient.post(`/buckets/${selectedBucket._id}/search`, {
        filters,
        logicalOperator: logicalOp,
        pagination: { limit: 50, page: 1 },
      });

      if (res.data?.success) {
        setResults(res.data.data.results);
        setTotalCount(res.data.data.total);
      }
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Search failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto font-sans pb-16">
      {/* Page Title */}
      <div>
        <h1 className="text-xl lg:text-2xl font-bold text-white tracking-tight flex items-center space-x-2.5">
          <span>Metadata Discovery & Search</span>
        </h1>
        <p className="text-xs text-neutral-400 mt-1 max-w-2xl leading-relaxed">
          Perform multi-condition, typed metadata queries across indexed object properties with full preview and versioning support.
        </p>
      </div>

      {/* Query Builder Box */}
      <div className="glass-panel rounded-2xl p-6 border border-[#1f2228] space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#1f2228]">
          <div className="flex items-center space-x-3">
            <label className="text-xs font-semibold text-neutral-300">Target Bucket:</label>
            <select
              value={selectedBucket?._id || ''}
              onChange={(e) => {
                const found = buckets.find((b) => b._id === e.target.value);
                setSelectedBucket(found || null);
                setFilters([]);
                setResults([]);
              }}
              className="px-3.5 py-1.5 bg-neutral-900 border border-[#1f2228] rounded-xl text-xs font-mono text-white focus:outline-none focus:border-neutral-600 transition"
            >
              {buckets.map((b) => (
                <option key={b._id} value={b._id}>
                  {b.name} ({b.metadataSchema?.length || 0} fields)
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center space-x-2">
            <span className="text-xs font-semibold text-neutral-400">Match Logic:</span>
            <div className="inline-flex rounded-xl bg-black p-0.5 border border-[#1f2228]">
              <button
                type="button"
                onClick={() => setLogicalOp('AND')}
                className={`apple-press px-3 py-1 text-xs font-semibold rounded-lg transition ${
                  logicalOp === 'AND'
                    ? 'bg-white text-black'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                AND
              </button>
              <button
                type="button"
                onClick={() => setLogicalOp('OR')}
                className={`apple-press px-3 py-1 text-xs font-semibold rounded-lg transition ${
                  logicalOp === 'OR'
                    ? 'bg-white text-black'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                OR
              </button>
            </div>
          </div>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-neutral-900 border border-rose-500/30 text-rose-400 text-xs flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSearch} className="space-y-3">
          {filters.length === 0 ? (
            <div className="py-8 text-center text-xs text-neutral-400 border border-dashed border-[#1f2228] rounded-2xl bg-black">
              <Sparkles className="w-5 h-5 text-neutral-600 mx-auto mb-2" />
              <p>No filter conditions added yet. Click &ldquo;Add Condition&rdquo; to build a metadata query.</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {filters.map((f, i) => (
                <div
                  key={i}
                  className="flex flex-wrap items-center gap-2.5 p-3 rounded-xl bg-black border border-[#1f2228]"
                >
                  {/* Field Selector */}
                  <select
                    value={f.field}
                    onChange={(e) => handleFilterChange(i, 'field', e.target.value)}
                    className="px-3 py-1.5 bg-neutral-900 border border-[#1f2228] rounded-lg text-xs font-mono text-white focus:outline-none focus:border-neutral-600"
                  >
                    {selectedBucket?.metadataSchema?.map((schemaField: any) => (
                      <option key={schemaField.name} value={schemaField.name}>
                        {schemaField.name} ({schemaField.type})
                      </option>
                    ))}
                  </select>

                  {/* Operator */}
                  <select
                    value={f.operator}
                    onChange={(e) => handleFilterChange(i, 'operator', e.target.value)}
                    className="px-3 py-1.5 bg-neutral-900 border border-[#1f2228] rounded-lg text-xs text-white focus:outline-none focus:border-neutral-600"
                  >
                    <option value="equals">equals</option>
                    <option value="notEquals">not equals</option>
                    <option value="contains">contains</option>
                    <option value="startsWith">starts with</option>
                    <option value="endsWith">ends with</option>
                    <option value="greaterThan">greater than</option>
                    <option value="lessThan">less than</option>
                    <option value="greaterThanOrEqual">&gt;=</option>
                    <option value="lessThanOrEqual">&lt;=</option>
                    <option value="exists">exists</option>
                  </select>

                  {/* Value */}
                  <input
                    type="text"
                    value={f.value}
                    onChange={(e) => handleFilterChange(i, 'value', e.target.value)}
                    placeholder="Value..."
                    className="flex-1 min-w-[140px] px-3 py-1.5 bg-neutral-900 border border-[#1f2228] rounded-lg text-xs text-white focus:outline-none focus:border-neutral-600 font-mono"
                  />

                  {/* Remove Button */}
                  <button
                    type="button"
                    onClick={() => handleRemoveFilter(i)}
                    className="apple-press p-1.5 text-neutral-500 hover:text-rose-400 rounded-lg transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#1f2228]">
            <button
              type="button"
              onClick={handleAddFilter}
              className="apple-press px-3.5 py-1.5 bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-semibold rounded-xl border border-[#1f2228] flex items-center space-x-1.5 transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Condition</span>
            </button>

            <button
              type="submit"
              disabled={loading}
              className="apple-press px-5 py-2 bg-white hover:bg-neutral-200 text-black text-xs font-semibold rounded-xl flex items-center space-x-2 transition disabled:opacity-50"
            >
              <Search className="w-3.5 h-3.5" />
              <span>{loading ? 'Executing Query...' : 'Execute Query'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Results Section with Unified ObjectTableView */}
      <div className="glass-panel rounded-2xl overflow-hidden border border-[#1f2228]">
        <div className="p-4 border-b border-[#1f2228] flex items-center justify-between bg-[#0e1014]">
          <div className="flex items-center space-x-2">
            <Filter className="w-4 h-4 text-neutral-400" />
            <h3 className="text-xs font-bold text-white">Matching Objects ({totalCount})</h3>
          </div>
        </div>

        <ObjectTableView
          objects={results}
          bucket={selectedBucket}
          loading={loading}
          displayMode="search"
          emptyTitle="No matching objects found"
          emptyMessage="No objects match the current filter criteria. Adjust your conditions and execute query again."
        />
      </div>
    </div>
  );
};
