import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiClient } from '../api/client';
import { Search, Database, ArrowRight, X, FolderTree, Plus, Layers } from 'lucide-react';

interface BucketSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const BucketSearchModal: React.FC<BucketSearchModalProps> = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [buckets, setBuckets] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setLoading(true);
      apiClient
        .get('/buckets')
        .then((res) => {
          if (res.data?.success) {
            setBuckets(res.data.data || []);
          }
        })
        .catch((err) => console.error('Failed to fetch buckets for search', err))
        .finally(() => setLoading(false));

      setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
    }
  }, [isOpen]);

  const filteredBuckets = buckets.filter((b) => {
    const q = query.toLowerCase().trim();
    if (!q) return true;
    return (
      b.name.toLowerCase().includes(q) ||
      (b.description && b.description.toLowerCase().includes(q))
    );
  });

  const handleSelectBucket = (bucketName: string) => {
    onClose();
    navigate(`/files?bucket=${encodeURIComponent(bucketName)}`);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev < filteredBuckets.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev > 0 ? prev - 1 : filteredBuckets.length - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredBuckets[selectedIndex]) {
        handleSelectBucket(filteredBuckets[selectedIndex].name);
      }
    } else if (e.key === 'Escape') {
      onClose();
    }
  };

  const formatBytes = (bytes: number) => {
    if (!bytes || bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl glass-modal rounded-3xl border border-[#272b35] overflow-hidden shadow-2xl flex flex-col max-h-[80vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Header */}
        <div className="flex items-center px-4 py-3.5 border-b border-[#1f2228] bg-[#0e1014]">
          <Search className="w-4 h-4 text-emerald-400 shrink-0 mr-3" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Search buckets by name or description..."
            className="w-full bg-transparent text-sm text-white placeholder-neutral-500 focus:outline-none font-sans"
          />
          {query && (
            <button
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              className="text-neutral-500 hover:text-white p-1 mr-1"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <kbd className="hidden sm:inline-block text-[10px] font-mono bg-[#181a22] text-neutral-400 px-1.5 py-0.5 rounded border border-[#272b35]">
            ESC
          </kbd>
        </div>

        {/* Results List */}
        <div className="overflow-y-auto p-2 space-y-1">
          {loading ? (
            <div className="p-8 text-center text-xs text-neutral-400 flex items-center justify-center space-x-2">
              <div className="w-4 h-4 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin" />
              <span>Loading buckets...</span>
            </div>
          ) : filteredBuckets.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <Database className="w-8 h-8 text-neutral-600 mx-auto" />
              <p className="text-xs text-neutral-300 font-medium">
                No buckets found matching &ldquo;{query}&rdquo;
              </p>
              <div className="flex items-center justify-center space-x-3 pt-2">
                <button
                  onClick={() => {
                    onClose();
                    navigate('/buckets');
                  }}
                  className="apple-press text-xs text-emerald-400 hover:text-emerald-300 font-semibold flex items-center space-x-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Create new bucket</span>
                </button>
                <span className="text-neutral-600">&bull;</span>
                <button
                  onClick={() => {
                    onClose();
                    navigate('/search');
                  }}
                  className="apple-press text-xs text-neutral-400 hover:text-white flex items-center space-x-1"
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>Search objects metadata</span>
                </button>
              </div>
            </div>
          ) : (
            filteredBuckets.map((bucket, idx) => {
              const isSelected = idx === selectedIndex;
              return (
                <div
                  key={bucket._id}
                  onClick={() => handleSelectBucket(bucket.name)}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`apple-press flex items-center justify-between px-3.5 py-3 rounded-2xl cursor-pointer transition ${
                    isSelected
                      ? 'bg-emerald-500/10 border border-emerald-500/25 text-white'
                      : 'hover:bg-[#13151b] border border-transparent text-neutral-300'
                  }`}
                >
                  <div className="flex items-center space-x-3 truncate mr-3">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                        isSelected
                          ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                          : 'bg-[#14161d] text-neutral-400 border-[#232630]'
                      }`}
                    >
                      <Database className="w-4 h-4" />
                    </div>
                    <div className="truncate">
                      <div className="text-xs font-semibold text-white font-mono flex items-center space-x-2">
                        <span>{bucket.name}</span>
                        {bucket.settings?.versioning?.enabled && (
                          <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-sans">
                            Versioned
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-neutral-400 truncate mt-0.5 font-sans">
                        {bucket.description || 'Virtual S3 object container'}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center space-x-3 shrink-0">
                    <div className="text-right hidden sm:block">
                      <div className="text-[11px] text-neutral-300 font-mono font-medium">
                        {formatBytes(bucket.stats?.totalSizeBytes || 0)}
                      </div>
                      <div className="text-[10px] text-neutral-500 font-mono">
                        {bucket.stats?.objectCount || 0} objects
                      </div>
                    </div>
                    <div
                      className={`p-1.5 rounded-lg border transition ${
                        isSelected
                          ? 'bg-emerald-500 text-black border-emerald-400'
                          : 'bg-[#181a22] text-neutral-500 border-[#272b35]'
                      }`}
                    >
                      <ArrowRight className="w-3.5 h-3.5 stroke-[2.5]" />
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer shortcuts */}
        <div className="px-4 py-2.5 border-t border-[#1f2228] bg-[#0c0d11] flex items-center justify-between text-[11px] text-neutral-500 font-sans">
          <div className="flex items-center space-x-3">
            <span className="flex items-center space-x-1">
              <kbd className="px-1.5 py-0.5 rounded bg-[#181a22] border border-[#272b35] font-mono text-[9px] text-neutral-400">↑↓</kbd>
              <span>Navigate</span>
            </span>
            <span className="flex items-center space-x-1">
              <kbd className="px-1.5 py-0.5 rounded bg-[#181a22] border border-[#272b35] font-mono text-[9px] text-neutral-400">↵</kbd>
              <span>Open in File Explorer</span>
            </span>
          </div>
          <button
            onClick={() => {
              onClose();
              navigate('/search');
            }}
            className="apple-press text-neutral-400 hover:text-white flex items-center space-x-1"
          >
            <span>Search files</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      </div>
    </div>
  );
};

