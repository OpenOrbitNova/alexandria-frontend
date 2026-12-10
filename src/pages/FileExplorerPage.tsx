import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useSearchParams } from 'react-router-dom';
import { apiClient } from '../api/client';
import { useAuth } from '../contexts/AuthContext';
import {
  Folder,
  Upload,
  ChevronRight,
  Database,
  X,
  Search,
  ChevronDown,
  Check,
} from 'lucide-react';
import { ObjectTableView } from '../components/ObjectTableView';

const MAX_UPLOAD_SIZE_MB = Number((import.meta as any).env?.VITE_MAX_UPLOAD_SIZE_MB) || 25;
const MAX_UPLOAD_SIZE_BYTES = MAX_UPLOAD_SIZE_MB * 1024 * 1024;

const parseAllowedExtensions = (): string[] => {
  const envVal = (import.meta as any).env?.VITE_ALLOWED_FILE_EXTENSIONS;
  if (!envVal) {
    return [
      'jpg',
      'jpeg',
      'png',
      'gif',
      'webp',
      'svg',
      'pdf',
      'doc',
      'docx',
      'txt',
      'json',
      'csv',
      'xlsx',
      'zip',
    ];
  }
  if (Array.isArray(envVal)) {
    return envVal.map((s) => String(s).trim().toLowerCase().replace(/^\./, '')).filter(Boolean);
  }
  if (typeof envVal === 'string' && envVal.trim()) {
    try {
      const parsed = JSON.parse(envVal);
      if (Array.isArray(parsed)) {
        return parsed.map((s) => String(s).trim().toLowerCase().replace(/^\./, '')).filter(Boolean);
      }
    } catch {}
    return envVal
      .split(',')
      .map((s) => s.trim().toLowerCase().replace(/^\./, ''))
      .filter(Boolean);
  }
  return [];
};

const ALLOWED_FILE_EXTENSIONS = parseAllowedExtensions();

const getFileExtension = (filename: string): string => {
  const cleanName = filename.split('/').pop() || filename;
  const lastDot = cleanName.lastIndexOf('.');
  return lastDot > 0 ? cleanName.slice(lastDot + 1).toLowerCase() : '';
};

export const FileExplorerPage: React.FC = () => {
  const { organization } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeBucketName = searchParams.get('bucket') || '';

  const [buckets, setBuckets] = useState<any[]>([]);
  const [currentBucket, setCurrentBucket] = useState<any | null>(null);
  const [currentPrefix, setCurrentPrefix] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [folders, setFolders] = useState<string[]>([]);
  const [files, setFiles] = useState<any[]>([]);
  // Start with loading = true so we never flash "This folder is empty" on initial load
  const [loading, setLoading] = useState<boolean>(true);

  // Bucket Dropdown Switcher State
  const [showBucketDropdown, setShowBucketDropdown] = useState(false);
  const [bucketSearchQuery, setBucketSearchQuery] = useState('');
  const [dropdownCoords, setDropdownCoords] = useState<{ top: number; left: number }>({ top: 0, left: 0 });
  const bucketButtonRef = React.useRef<HTMLButtonElement>(null);
  const bucketDropdownRef = React.useRef<HTMLDivElement>(null);

  // Upload Modal State
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [customPath, setCustomPath] = useState('');
  const [metadataInputs, setMetadataInputs] = useState<Record<string, any>>({});
  const [uploadError, setUploadError] = useState('');
  const [uploading, setUploading] = useState(false);

  // Load buckets on mount
  useEffect(() => {
    let isMounted = true;
    const fetchBuckets = async () => {
      setLoading(true);
      try {
        const res = await apiClient.get('/buckets');
        if (res.data?.success && isMounted) {
          setBuckets(res.data.data);
          if (!activeBucketName && res.data.data.length > 0) {
            setSearchParams({ bucket: res.data.data[0].name });
          }
        }
      } catch (e) {
        console.error(e);
      }
    };
    fetchBuckets();
    return () => {
      isMounted = false;
    };
  }, [organization?.id]);

  // Update current bucket when param changes
  useEffect(() => {
    if (activeBucketName && buckets.length > 0) {
      const found = buckets.find((b) => b.name === activeBucketName);
      if (found) {
        setCurrentBucket(found);
        setLoading(true);
        setCurrentPrefix('');
        setSearchQuery('');
        setShowBucketDropdown(false);
      }
    }
  }, [activeBucketName, buckets]);

  // Handle outside click & scroll/resize for bucket dropdown
  useEffect(() => {
    if (!showBucketDropdown) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        bucketDropdownRef.current &&
        !bucketDropdownRef.current.contains(e.target as Node) &&
        bucketButtonRef.current &&
        !bucketButtonRef.current.contains(e.target as Node)
      ) {
        setShowBucketDropdown(false);
      }
    };
    const handleScrollOrResize = () => {
      setShowBucketDropdown(false);
    };

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [showBucketDropdown]);

  const toggleBucketDropdown = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!showBucketDropdown && bucketButtonRef.current) {
      const rect = bucketButtonRef.current.getBoundingClientRect();
      setDropdownCoords({
        top: rect.bottom + window.scrollY + 6,
        left: Math.max(16, rect.left + window.scrollX),
      });
      setBucketSearchQuery('');
    }
    setShowBucketDropdown((prev) => !prev);
  };

  const filteredBucketsForDropdown = buckets.filter((b) => {
    const q = bucketSearchQuery.toLowerCase().trim();
    if (!q) return true;
    return b.name.toLowerCase().includes(q);
  });

  // Load folder contents or perform global bucket search
  const loadContents = async (
    targetPrefix = currentPrefix,
    targetBucket = currentBucket,
    targetSearch = searchQuery
  ) => {
    if (!targetBucket) return;
    setLoading(true);
    try {
      const trimmedSearch = targetSearch?.trim();
      const params: any = {};
      if (trimmedSearch) {
        params.search = trimmedSearch;
      } else {
        params.prefix = targetPrefix;
      }

      const res = await apiClient.get(`/buckets/${targetBucket._id}/files`, { params });
      if (res.data?.success) {
        setFolders(res.data.data.folders || []);
        setFiles(res.data.data.files || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!currentBucket) return;
    const timer = setTimeout(() => {
      loadContents(currentPrefix, currentBucket, searchQuery);
    }, searchQuery ? 250 : 0);

    return () => clearTimeout(timer);
  }, [currentBucket?._id, currentPrefix, searchQuery]);

  const handleFolderClick = (folderPath: string) => {
    // If in search mode, folderPath is the relative path from bucket root (e.g. 'documents/reports')
    // If in normal explorer mode, folderPath is immediate child folder name (e.g. 'reports')
    let cleanFolder = folderPath.replace(/^\/+/, '').replace(/\/+$/, '');
    let newPrefix = '';
    if (searchQuery.trim()) {
      newPrefix = cleanFolder ? `${cleanFolder}/` : '';
    } else {
      newPrefix = currentPrefix ? `${currentPrefix}${cleanFolder}/` : `${cleanFolder}/`;
    }
    setLoading(true);
    setSearchQuery('');
    setCurrentPrefix(newPrefix);
  };

  const handleBreadcrumbClick = (index: number) => {
    setLoading(true);
    setSearchQuery('');
    if (index === -1) {
      setCurrentPrefix('');
      return;
    }
    const parts = currentPrefix.split('/').filter(Boolean);
    const newPrefix = parts.slice(0, index + 1).join('/') + '/';
    setCurrentPrefix(newPrefix);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selected = e.target.files[0];
      const ext = getFileExtension(selected.name);

      if (ALLOWED_FILE_EXTENSIONS.length > 0 && (!ext || !ALLOWED_FILE_EXTENSIONS.includes(ext))) {
        setUploadError(
          `File extension '${ext ? `.${ext}` : 'none'}' is not allowed. Allowed extensions: ${ALLOWED_FILE_EXTENSIONS.map((item) => `.${item}`).join(', ')}`
        );
        setUploadFile(null);
        e.target.value = '';
        return;
      }

      if (selected.size > MAX_UPLOAD_SIZE_BYTES) {
        setUploadError(
          `File '${selected.name}' (${(selected.size / (1024 * 1024)).toFixed(2)}MB) exceeds maximum allowed limit of ${MAX_UPLOAD_SIZE_MB}MB.`
        );
        setUploadFile(null);
        e.target.value = '';
        return;
      }
      setUploadError('');
      setUploadFile(selected);
      if (!customPath) {
        setCustomPath(currentPrefix ? `${currentPrefix}${selected.name}` : selected.name);
      }
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFile || !currentBucket) return;

    const targetPath = customPath.trim()
      ? customPath.trim()
      : currentPrefix
      ? `${currentPrefix}${uploadFile.name}`
      : uploadFile.name;

    const ext = getFileExtension(targetPath);
    if (ALLOWED_FILE_EXTENSIONS.length > 0 && (!ext || !ALLOWED_FILE_EXTENSIONS.includes(ext))) {
      setUploadError(
        `File extension '${ext ? `.${ext}` : 'none'}' is not allowed. Allowed extensions: ${ALLOWED_FILE_EXTENSIONS.map((item) => `.${item}`).join(', ')}`
      );
      return;
    }

    if (uploadFile.size > MAX_UPLOAD_SIZE_BYTES) {
      setUploadError(
        `File size (${(uploadFile.size / (1024 * 1024)).toFixed(2)}MB) exceeds maximum limit of ${MAX_UPLOAD_SIZE_MB}MB.`
      );
      return;
    }

    setUploadError('');
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append('file', uploadFile);
      formData.append('path', targetPath);
      formData.append('metadata', JSON.stringify(metadataInputs));

      await apiClient.post(`/buckets/${currentBucket._id}/files/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setShowUploadModal(false);
      setUploadFile(null);
      setCustomPath('');
      setMetadataInputs({});
      await loadContents();
    } catch (err: any) {
      setUploadError(err.response?.data?.error?.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteFile = async (file: any) => {
    if (!currentBucket) return;
    if (currentBucket.settings?.versioning?.enabled) {
      alert('Object deletion is disabled for buckets with versioning enabled.');
      return;
    }

    if (!confirm(`Are you sure you want to delete '${file.name}'?`)) return;

    try {
      await apiClient.delete(`/buckets/${currentBucket._id}/files`, {
        params: { path: file.path },
      });
      await loadContents();
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Delete failed');
    }
  };

  const breadcrumbs = currentPrefix.split('/').filter(Boolean);
  const totalMatchesCount = files.length + folders.length;

  const renderBucketSwitcher = () => (
    <div className="inline-flex items-center space-x-0.5 shrink-0 bg-neutral-900/60 border border-[#1f2228] rounded-xl p-0.5">
      <button
        onClick={() => handleBreadcrumbClick(-1)}
        className="apple-press text-white hover:text-neutral-300 font-bold flex items-center space-x-1.5 px-2 py-1 rounded-lg hover:bg-neutral-800 transition"
        title="Go to bucket root"
      >
        <Database className="w-3.5 h-3.5 text-neutral-400" />
        <span>{currentBucket?.name || 'bucket'}</span>
      </button>
      <button
        ref={bucketButtonRef}
        onClick={toggleBucketDropdown}
        className={`apple-press p-1 text-neutral-400 hover:text-white hover:bg-neutral-800 rounded-lg transition ${
          showBucketDropdown ? 'bg-neutral-800 text-white' : ''
        }`}
        title="Switch bucket"
        aria-label="Switch bucket"
      >
        <ChevronDown
          className={`w-3.5 h-3.5 transition-transform duration-150 ${
            showBucketDropdown ? 'rotate-180 text-white' : ''
          }`}
        />
      </button>
    </div>
  );

  return (
    <div className="space-y-6 max-w-7xl mx-auto font-sans pb-16">
      {/* Top Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl lg:text-2xl font-bold text-white tracking-tight flex items-center space-x-2.5">
            <span>Virtual File Explorer</span>
          </h1>
          <p className="text-xs text-neutral-400 mt-1 max-w-2xl leading-relaxed">
            Navigate hierarchical directory trees, inspect version snapshots, stream live PDF/image previews, and upload files.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Global Search Input */}
          <div className="relative w-full sm:w-64 lg:w-72">
            <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search files & folders by name..."
              className="w-full pl-9 pr-8 py-2 bg-neutral-900 border border-[#1f2228] rounded-xl text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-neutral-500 transition font-sans"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-white p-0.5"
                title="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            onClick={() => setShowUploadModal(true)}
            disabled={!currentBucket}
            className="apple-press px-4 py-2 bg-white hover:bg-neutral-200 disabled:opacity-50 text-black text-xs font-semibold rounded-xl flex items-center space-x-2 transition"
          >
            <Upload className="w-4 h-4" />
            <span>Upload Object</span>
          </button>
        </div>
      </div>

      {/* Explorer Container */}
      <div className="glass-panel rounded-2xl overflow-hidden border border-[#1f2228]">
        {/* Breadcrumb / Search Bar */}
        <div className="p-3.5 border-b border-[#1f2228] bg-[#0e1014] flex items-center justify-between text-xs font-mono overflow-x-auto gap-2">
          {searchQuery.trim() ? (
            <div className="flex items-center space-x-2 text-neutral-300 truncate">
              {renderBucketSwitcher()}
              <ChevronRight className="w-3.5 h-3.5 text-neutral-600 shrink-0" />
              <span className="text-neutral-400 font-sans truncate">
                Global search: <span className="text-white font-medium">"{searchQuery.trim()}"</span> ({totalMatchesCount} {totalMatchesCount === 1 ? 'match' : 'matches'})
              </span>
            </div>
          ) : (
            <div className="flex items-center space-x-1.5">
              {renderBucketSwitcher()}

              {breadcrumbs.map((crumb, idx) => (
                <React.Fragment key={idx}>
                  <ChevronRight className="w-3.5 h-3.5 text-neutral-600 shrink-0" />
                  <button
                    onClick={() => handleBreadcrumbClick(idx)}
                    className={`apple-press px-2 py-1 rounded-lg hover:bg-neutral-900 transition truncate ${
                      idx === breadcrumbs.length - 1
                        ? 'text-white font-semibold bg-neutral-900'
                        : 'text-neutral-400 hover:text-white'
                    }`}
                  >
                    {crumb}
                  </button>
                </React.Fragment>
              ))}
            </div>
          )}

          {searchQuery.trim() && (
            <button
              onClick={() => setSearchQuery('')}
              className="apple-press ml-auto px-2.5 py-1 text-[11px] font-sans text-neutral-400 hover:text-white bg-neutral-900 hover:bg-neutral-800 border border-[#1f2228] rounded-lg transition shrink-0"
            >
              Clear Search
            </button>
          )}
        </div>

        {/* Unified Object Table View */}
        <ObjectTableView
          objects={files}
          folders={folders}
          bucket={currentBucket}
          loading={loading}
          onFolderClick={handleFolderClick}
          onDelete={handleDeleteFile}
          emptyTitle={searchQuery.trim() ? "No matching files or folders" : "This folder is empty"}
          emptyMessage={
            searchQuery.trim()
              ? `No files or folders matching "${searchQuery.trim()}" found in bucket "${currentBucket?.name || ''}".`
              : "Upload files or create subdirectories to organize your storage repository."
          }
          displayMode={searchQuery.trim() ? 'search' : 'explorer'}
        />
      </div>

      {/* Bucket Dropdown Switcher Portal */}
      {showBucketDropdown && createPortal(
        <div
          ref={bucketDropdownRef}
          style={{
            position: 'absolute',
            top: `${dropdownCoords.top}px`,
            left: `${dropdownCoords.left}px`,
          }}
          className="z-50 w-72 bg-[#12141a] border border-[#1f2228] rounded-2xl shadow-2xl p-2.5 backdrop-blur-xl animate-in fade-in zoom-in-95 duration-100 font-sans"
        >
          {/* Dropdown Header */}
          <div className="flex items-center justify-between px-2 pt-1 pb-2">
            <span className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider">
              Switch Bucket
            </span>
            <span className="text-[10px] text-neutral-500 font-mono">
              {buckets.length} available
            </span>
          </div>

          {/* Search Input inside dropdown */}
          <div className="relative mb-2">
            <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={bucketSearchQuery}
              onChange={(e) => setBucketSearchQuery(e.target.value)}
              placeholder="Search buckets by name..."
              autoFocus
              className="w-full pl-8 pr-7 py-1.5 bg-neutral-900 border border-[#1f2228] rounded-xl text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-neutral-500 transition font-sans"
            />
            {bucketSearchQuery && (
              <button
                onClick={() => setBucketSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-white p-0.5"
                title="Clear"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* Bucket List */}
          <div className="max-h-56 overflow-y-auto space-y-0.5 custom-scrollbar">
            {filteredBucketsForDropdown.length === 0 ? (
              <div className="px-3 py-4 text-center text-xs text-neutral-500 font-sans">
                No buckets matching "{bucketSearchQuery}"
              </div>
            ) : (
              filteredBucketsForDropdown.map((b) => {
                const isSelected = b.name === activeBucketName;
                return (
                  <button
                    key={b._id}
                    onClick={() => {
                      setSearchParams({ bucket: b.name });
                      setShowBucketDropdown(false);
                      setBucketSearchQuery('');
                    }}
                    className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-mono transition text-left ${
                      isSelected
                        ? 'bg-neutral-800 text-white font-semibold border border-[#262a33]'
                        : 'text-neutral-300 hover:bg-neutral-900 hover:text-white border border-transparent'
                    }`}
                  >
                    <div className="flex items-center space-x-2 truncate mr-2">
                      <Database className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-white' : 'text-neutral-500'}`} />
                      <span className="truncate">{b.name}</span>
                      {b.settings?.versioning?.enabled && (
                        <span className="text-[9px] px-1.5 py-0.5 text-neutral-400 bg-neutral-900 border border-[#252830] rounded font-sans shrink-0">
                          Versioned
                        </span>
                      )}
                    </div>
                    {isSelected && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                  </button>
                );
              })
            )}
          </div>
        </div>,
        document.body
      )}

      {/* Upload File Modal */}
      {showUploadModal && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-4 overflow-y-auto animate-in fade-in duration-150">
          <div className="w-full max-w-lg glass-modal rounded-3xl p-6 border border-[#1f2228] my-8">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 rounded-xl bg-neutral-900 text-white border border-[#1f2228]">
                  <Upload className="w-4 h-4" />
                </div>
                <h3 className="text-base font-bold text-white tracking-tight">Upload Object</h3>
              </div>
              <button
                onClick={() => setShowUploadModal(false)}
                className="apple-press text-neutral-400 hover:text-white p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {uploadError && (
              <div className="mb-4 p-3 rounded-xl bg-neutral-900 border border-rose-500/30 text-rose-400 text-xs">
                {uploadError}
              </div>
            )}

            <form onSubmit={handleUploadSubmit} className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-neutral-300">Select File</label>
                  <span className="text-[10px] text-neutral-400 font-mono">Max: {MAX_UPLOAD_SIZE_MB}MB</span>
                </div>
                <input
                  type="file"
                  required
                  accept={ALLOWED_FILE_EXTENSIONS.length > 0 ? ALLOWED_FILE_EXTENSIONS.map((ext) => `.${ext}`).join(',') : undefined}
                  onChange={handleFileSelect}
                  className="w-full text-xs text-neutral-400 file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-white file:text-black hover:file:bg-neutral-200 cursor-pointer"
                />
                {ALLOWED_FILE_EXTENSIONS.length > 0 && (
                  <p className="text-[10px] text-neutral-500 mt-1.5 font-mono leading-relaxed">
                    Allowed types: {ALLOWED_FILE_EXTENSIONS.map((ext) => `.${ext}`).join(', ')}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-300 mb-1">Logical Path</label>
                <input
                  type="text"
                  required
                  value={customPath}
                  onChange={(e) => setCustomPath(e.target.value)}
                  placeholder="e.g. applications/2026/report.pdf"
                  className="w-full px-3.5 py-2 bg-neutral-900 border border-[#1f2228] rounded-xl text-xs font-mono text-white focus:outline-none focus:border-neutral-600"
                />
                <span className="text-[10px] text-neutral-500 block mt-1">
                  Supports arbitrary logical folder hierarchies.
                </span>
              </div>

              {/* Dynamic Metadata Fields based on Bucket Schema */}
              {currentBucket?.metadataSchema && currentBucket.metadataSchema.length > 0 && (
                <div className="pt-3 border-t border-[#1f2228]">
                  <span className="text-xs font-bold text-white block mb-2">Custom Metadata Attributes</span>
                  <div className="space-y-2.5 max-h-48 overflow-y-auto pr-1">
                    {currentBucket.metadataSchema.map((field: any) => (
                      <div key={field.name}>
                        <label className="block text-[11px] font-semibold text-neutral-300 mb-1 font-mono">
                          {field.name} {field.required && <span className="text-rose-400">*</span>}
                          <span className="text-[10px] text-neutral-500 font-sans ml-1">({field.type})</span>
                        </label>
                        <input
                          type={field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : 'text'}
                          required={field.required}
                          value={metadataInputs[field.name] || ''}
                          onChange={(e) =>
                            setMetadataInputs({ ...metadataInputs, [field.name]: e.target.value })
                          }
                          placeholder={`Enter ${field.name}`}
                          className="w-full px-3 py-1.5 bg-neutral-900 border border-[#1f2228] rounded-xl text-xs text-white focus:outline-none focus:border-neutral-600 font-sans"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-end space-x-2 pt-3 border-t border-[#1f2228]">
                <button
                  type="button"
                  onClick={() => setShowUploadModal(false)}
                  className="apple-press px-4 py-2 text-xs font-medium text-neutral-400 hover:text-white rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploading}
                  className="apple-press px-4 py-2 bg-white hover:bg-neutral-200 disabled:opacity-50 text-black text-xs font-semibold rounded-xl"
                >
                  {uploading ? 'Uploading...' : 'Commit Upload'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};
