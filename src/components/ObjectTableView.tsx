import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  FileText,
  Folder,
  Eye,
  History,
  Download,
  Trash2,
  Info,
  ExternalLink,
  X,
  FileImage,
  FileCode,
  FileArchive,
  Sparkles,
  FileSearch,
} from 'lucide-react';
import { apiClient, DASHBOARD_API_BASE_URL, getClientToken } from '../api/client';
import { TableSkeleton } from './Skeleton';

export interface StorageObjectItem {
  id: string;
  name?: string;
  path: string;
  sizeBytes?: number;
  mimeType?: string;
  file?: {
    sizeBytes?: number;
    mimeType?: string;
    checksum?: string;
  };
  metadata?: Record<string, any>;
  versionCount?: number;
  currentVersionId?: string;
  updatedAt?: string;
  createdAt?: string;
}

interface ObjectTableViewProps {
  objects: StorageObjectItem[];
  bucket: any;
  loading?: boolean;
  folders?: string[];
  onFolderClick?: (folderName: string) => void;
  onDelete?: (file: StorageObjectItem) => Promise<void> | void;
  emptyTitle?: string;
  emptyMessage?: string;
  displayMode?: 'explorer' | 'search';
}

const isPreviewable = (file?: { name?: string; path?: string; mimeType?: string } | null) => {
  if (!file) return false;
  const fileName = file.name || file.path?.split('/').pop() || '';
  const ext = fileName.split('.').pop()?.toLowerCase() || '';
  const mime = file.mimeType?.toLowerCase() || '';
  return (
    mime.startsWith('image/') ||
    mime === 'application/pdf' ||
    ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'bmp', 'ico', 'pdf'].includes(ext)
  );
};

const isPdf = (file?: { name?: string; path?: string; mimeType?: string } | null) => {
  if (!file) return false;
  const fileName = file.name || file.path?.split('/').pop() || '';
  const ext = fileName.split('.').pop()?.toLowerCase() || '';
  const mime = file.mimeType?.toLowerCase() || '';
  return mime === 'application/pdf' || ext === 'pdf';
};

export const ObjectTableView: React.FC<ObjectTableViewProps> = ({
  objects,
  bucket,
  loading = false,
  folders = [],
  onFolderClick,
  onDelete,
  emptyTitle = 'No files found',
  emptyMessage = 'No objects exist in this location.',
  displayMode = 'explorer',
}) => {
  // Modal states
  const [selectedFile, setSelectedFile] = useState<StorageObjectItem | null>(null);
  const [showMetadataModal, setShowMetadataModal] = useState(false);
  const [showVersionsModal, setShowVersionsModal] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);

  // Preview state
  const [previewFile, setPreviewFile] = useState<any | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);

  // Versions state
  const [versionHistory, setVersionHistory] = useState<any | null>(null);
  const [loadingVersions, setLoadingVersions] = useState(false);

  const formatBytes = (bytes?: number) => {
    if (!bytes || bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getFileIcon = (file: StorageObjectItem) => {
    const mime = file.mimeType || file.file?.mimeType || '';
    const name = file.name || file.path;
    const ext = name.split('.').pop()?.toLowerCase() || '';

    if (mime.startsWith('image/') || ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'].includes(ext)) {
      return <FileImage className="w-4 h-4 text-neutral-300 shrink-0" />;
    }
    if (mime === 'application/pdf' || ext === 'pdf') {
      return <FileText className="w-4 h-4 text-neutral-300 shrink-0" />;
    }
    if (['zip', 'tar', 'gz', 'rar', '7z'].includes(ext)) {
      return <FileArchive className="w-4 h-4 text-neutral-300 shrink-0" />;
    }
    if (['js', 'ts', 'jsx', 'tsx', 'json', 'html', 'css', 'py', 'go', 'rs'].includes(ext)) {
      return <FileCode className="w-4 h-4 text-neutral-300 shrink-0" />;
    }
    return <FileText className="w-4 h-4 text-neutral-400 shrink-0" />;
  };

  const handleDownload = async (file: StorageObjectItem) => {
    if (!bucket) return;
    const bucketId = bucket._id || bucket.id;
    const fileName = file.name || file.path.split('/').pop() || 'download';

    try {
      const response = await apiClient.get(`/buckets/${bucketId}/files/download`, {
        params: { path: file.path },
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', fileName);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      const token = getClientToken();
      const tokenParam = token ? `&token=${encodeURIComponent(token)}` : '';
      window.open(
        `${DASHBOARD_API_BASE_URL}/buckets/${bucketId}/files/download?path=${encodeURIComponent(file.path)}${tokenParam}`,
        '_blank'
      );
    }
  };

  const handleDownloadVersion = async (path: string, versionId: string) => {
    if (!bucket) return;
    const bucketId = bucket._id || bucket.id;
    try {
      const response = await apiClient.get(`/buckets/${bucketId}/files/download`, {
        params: { path, versionId },
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      const downloadName = path.split('/').pop() || 'download';
      link.setAttribute('download', downloadName);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      const token = getClientToken();
      const tokenParam = token ? `&token=${encodeURIComponent(token)}` : '';
      window.open(
        `${DASHBOARD_API_BASE_URL}/buckets/${bucketId}/files/download?path=${encodeURIComponent(path)}&versionId=${versionId}${tokenParam}`,
        '_blank'
      );
    }
  };

  const handleOpenPreview = async (file: StorageObjectItem, versionId?: string) => {
    if (!bucket) return;
    const bucketId = bucket._id || bucket.id;
    const resolvedName = file.name || file.path.split('/').pop() || 'preview';
    const resolvedMime = file.mimeType || file.file?.mimeType;
    const resolvedSize = file.sizeBytes ?? file.file?.sizeBytes;

    setPreviewFile({
      name: resolvedName,
      path: file.path,
      mimeType: resolvedMime,
      sizeBytes: resolvedSize,
      versionId,
    });
    setShowPreviewModal(true);
    setPreviewLoading(true);
    setPreviewError(null);

    if (previewUrl) {
      window.URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }

    try {
      const response = await apiClient.get(`/buckets/${bucketId}/files/preview`, {
        params: { path: file.path, versionId },
        responseType: 'blob',
      });
      const rawMime = response.headers['content-type'];
      const mime =
        (typeof rawMime === 'string' ? rawMime : null) ||
        (isPdf(file) ? 'application/pdf' : 'image/jpeg');
      const blob = new Blob([response.data], { type: mime });
      const objectUrl = window.URL.createObjectURL(blob);
      setPreviewUrl(objectUrl);
    } catch (err: any) {
      console.error('Failed to load preview:', err);
      setPreviewError(err.response?.data?.error?.message || 'Failed to render file preview.');
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleClosePreview = () => {
    setShowPreviewModal(false);
    if (previewUrl) {
      window.URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }
    setPreviewFile(null);
    setPreviewError(null);
  };

  const handleOpenVersions = async (file: StorageObjectItem) => {
    if (!bucket) return;
    const bucketId = bucket._id || bucket.id;
    setSelectedFile(file);
    setShowVersionsModal(true);
    setLoadingVersions(true);
    setVersionHistory(null);

    try {
      const res = await apiClient.get(`/buckets/${bucketId}/files/versions`, {
        params: { path: file.path },
      });
      if (res.data?.success) {
        setVersionHistory(res.data.data);
      }
    } catch (err) {
      console.error('Failed to fetch versions', err);
    } finally {
      setLoadingVersions(false);
    }
  };

  const isVersioningAvailable = Boolean(bucket?.settings?.versioning?.enabled);

  // If loading or bucket is not ready yet, ALWAYS show skeleton to prevent flashing empty state
  if (loading || !bucket) {
    return <TableSkeleton rows={6} />;
  }

  if (folders.length === 0 && objects.length === 0) {
    return (
      <div className="p-16 text-center">
        <div className="w-12 h-12 rounded-2xl bg-neutral-900 border border-[#1f2228] flex items-center justify-center mx-auto mb-3 text-neutral-500">
          <FileSearch className="w-6 h-6" />
        </div>
        <h4 className="text-sm font-semibold text-neutral-200 tracking-tight">{emptyTitle}</h4>
        <p className="text-xs text-neutral-400 mt-1 max-w-sm mx-auto leading-relaxed">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="w-full">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs font-sans">
          <thead className="bg-[#0e1014] text-neutral-400 uppercase font-semibold text-[10px] tracking-wider border-b border-[#1f2228]">
            <tr>
              <th className="px-6 py-3.5">Name / Logical Path</th>
              <th className="px-6 py-3.5">Size</th>
              <th className="px-6 py-3.5">Type</th>
              <th className="px-6 py-3.5">Metadata</th>
              <th className="px-6 py-3.5">
                {displayMode === 'search' ? 'Versions & Updated' : 'Updated'}
              </th>
              <th className="px-6 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#181a20] font-mono">
            {/* Folders (for file explorer view) */}
            {folders.map((folder) => {
              const folderName = folder.split('/').pop() || folder;
              const hasParent = folder.includes('/');
              return (
                <tr
                  key={folder}
                  onClick={() => onFolderClick && onFolderClick(folder)}
                  className="hover:bg-neutral-900/60 cursor-pointer transition-colors duration-150 group"
                >
                  <td className="px-6 py-3.5 font-medium text-neutral-200">
                    <div className="flex items-center space-x-2.5 truncate max-w-md">
                      <div className="p-1.5 rounded-lg bg-neutral-900 border border-[#1f2228] text-neutral-300 shrink-0">
                        <Folder className="w-4 h-4" />
                      </div>
                      <div className="truncate">
                        <span className="font-semibold text-white block truncate">
                          {displayMode === 'search' && hasParent ? folderName : folder}/
                        </span>
                        {displayMode === 'search' && hasParent && (
                          <span className="text-[10px] text-neutral-400 block truncate font-mono">
                            {folder}/
                          </span>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-3.5 text-neutral-500 font-sans text-[11px]">&mdash;</td>
                  <td className="px-6 py-3.5 text-neutral-500 font-sans text-[11px]">Folder</td>
                  <td className="px-6 py-3.5 text-neutral-500 font-sans text-[11px]">&mdash;</td>
                  <td className="px-6 py-3.5 text-neutral-500 font-sans text-[11px]">&mdash;</td>
                  <td className="px-6 py-3.5 text-right font-sans text-xs text-neutral-400 font-medium">
                    <span className="inline-flex items-center space-x-1 group-hover:text-white transition">
                      <span>Open</span>
                      <span>&rarr;</span>
                    </span>
                  </td>
                </tr>
              );
            })}

            {/* Objects / Files */}
            {objects.map((obj) => {
              const name = obj.name || obj.path.split('/').pop() || obj.path;
              const size = obj.sizeBytes ?? obj.file?.sizeBytes ?? 0;
              const mime = obj.mimeType || obj.file?.mimeType || 'binary/octet-stream';
              const metadataCount = obj.metadata ? Object.keys(obj.metadata).length : 0;
              const dateVal = obj.updatedAt || obj.createdAt;
              const formattedDate = dateVal ? new Date(dateVal).toLocaleDateString() : '&mdash;';
              const canPreview = isPreviewable({ name, path: obj.path, mimeType: mime });
              const showVersions = isVersioningAvailable || (obj.versionCount && obj.versionCount > 0);

              return (
                <tr
                  key={obj.id || obj.path}
                  className="hover:bg-neutral-900/40 transition-colors duration-150 group"
                >
                  {/* Name & Path */}
                  <td className="px-6 py-3.5 font-medium text-neutral-200">
                    <div className="flex items-center space-x-2.5 truncate max-w-md">
                      <div className="p-1.5 rounded-lg bg-neutral-900 border border-[#1f2228] shrink-0">
                        {getFileIcon({ ...obj, name, mimeType: mime })}
                      </div>
                      <div className="truncate">
                        <span className="truncate block font-semibold text-white hover:text-neutral-300 transition-colors">
                          {name}
                        </span>
                        {displayMode === 'search' && (
                          <span className="text-[10px] text-neutral-400 block truncate font-mono">
                            {obj.path}
                          </span>
                        )}
                      </div>
                    </div>
                  </td>

                  {/* Size */}
                  <td className="px-6 py-3.5 text-neutral-300 font-mono text-[11px]">
                    {formatBytes(size)}
                  </td>

                  {/* MIME Type */}
                  <td className="px-6 py-3.5 text-neutral-400 font-sans text-[11px] truncate max-w-[140px]">
                    {mime}
                  </td>

                  {/* Metadata Tags Pill */}
                  <td className="px-6 py-3.5 font-sans">
                    {metadataCount > 0 ? (
                      <button
                        onClick={() => {
                          setSelectedFile({ ...obj, name, mimeType: mime, sizeBytes: size });
                          setShowMetadataModal(true);
                        }}
                        className="apple-press inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-neutral-900 text-neutral-300 border border-[#1f2228] text-[10px] font-medium hover:bg-neutral-800 hover:text-white"
                        title="View custom metadata attributes"
                      >
                        <Sparkles className="w-3 h-3 text-neutral-400" />
                        <span>{metadataCount} tags</span>
                      </button>
                    ) : (
                      <span className="text-neutral-600 text-[11px]">&mdash;</span>
                    )}
                  </td>

                  {/* Date & Version Count */}
                  <td className="px-6 py-3.5 text-neutral-400 font-sans text-[11px]">
                    <div className="flex items-center space-x-1.5">
                      <span>{formattedDate}</span>
                      {obj.versionCount && obj.versionCount > 1 && (
                        <span className="px-1.5 py-0.5 rounded bg-neutral-900 text-neutral-300 border border-[#1f2228] text-[9px] font-mono">
                          v{obj.versionCount}
                        </span>
                      )}
                    </div>
                  </td>

                  {/* Actions */}
                  <td className="px-6 py-3.5 text-right font-sans">
                    <div className="flex items-center justify-end space-x-1">
                      {/* Preview Button */}
                      {canPreview && (
                        <button
                          onClick={() =>
                            handleOpenPreview({ ...obj, name, mimeType: mime, sizeBytes: size })
                          }
                          title="Preview File (PDF / Image)"
                          className="apple-press p-1.5 text-neutral-400 hover:text-white hover:bg-neutral-800 rounded-lg transition"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      )}

                      {/* Versions Button */}
                      {showVersions && (
                        <button
                          onClick={() =>
                            handleOpenVersions({ ...obj, name, mimeType: mime, sizeBytes: size })
                          }
                          title="View Version History"
                          className="apple-press p-1.5 text-neutral-400 hover:text-white hover:bg-neutral-800 rounded-lg transition"
                        >
                          <History className="w-4 h-4" />
                        </button>
                      )}

                      {/* Download Button */}
                      <button
                        onClick={() =>
                          handleDownload({ ...obj, name, mimeType: mime, sizeBytes: size })
                        }
                        title="Download file"
                        className="apple-press p-1.5 text-neutral-400 hover:text-white hover:bg-neutral-800 rounded-lg transition"
                      >
                        <Download className="w-4 h-4" />
                      </button>

                      {/* Delete Button (if onDelete provided) */}
                      {onDelete && (
                        <button
                          onClick={() => onDelete(obj)}
                          disabled={isVersioningAvailable}
                          title={
                            isVersioningAvailable
                              ? 'Object deletion forbidden on versioned buckets'
                              : 'Delete file'
                          }
                          className="apple-press p-1.5 text-neutral-500 hover:text-rose-400 disabled:opacity-20 disabled:cursor-not-allowed hover:bg-rose-500/10 rounded-lg transition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* 1. File Preview Modal */}
      {showPreviewModal && previewFile && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-4 animate-in fade-in duration-150">
          <div className="w-full max-w-4xl glass-modal rounded-3xl overflow-hidden flex flex-col max-h-[92vh] border border-[#1f2228]">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#1f2228] bg-neutral-950/80">
              <div className="flex items-center space-x-3 overflow-hidden">
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-white truncate" title={previewFile.name}>
                    {previewFile.name}
                  </h3>
                  <div className="text-[11px] text-neutral-400 flex items-center space-x-2 font-mono">
                    {previewFile.versionId && (
                      <span className="px-1.5 py-0.5 rounded bg-neutral-900 text-neutral-300 border border-[#1f2228] text-[10px]">
                        {previewFile.versionId}
                      </span>
                    )}
                    <span>{previewFile.sizeBytes ? formatBytes(previewFile.sizeBytes) : ''}</span>
                    <span>&bull;</span>
                    <span className="truncate">{previewFile.path}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <button
                  onClick={() => handleDownload(previewFile)}
                  className="apple-press px-3.5 py-1.5 rounded-xl bg-white hover:bg-neutral-200 text-black text-xs font-semibold flex items-center space-x-1.5 transition"
                  title="Download File"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </button>
                {previewUrl && (
                  <a
                    href={previewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="apple-press p-1.5 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-neutral-300 border border-[#1f2228] transition"
                    title="Open in new window"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                )}
                <button
                  onClick={handleClosePreview}
                  className="apple-press p-1.5 text-neutral-400 hover:text-white rounded-xl hover:bg-neutral-900 transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Content Container */}
            <div className="flex-1 p-6 overflow-auto flex items-center justify-center bg-black min-h-[420px]">
              {previewLoading && (
                <div className="text-center py-12 space-y-3">
                  <div className="w-8 h-8 border-2 border-white border-t-transparent rounded-full animate-spin mx-auto" />
                  <p className="text-xs text-neutral-400 font-medium">Fetching file stream...</p>
                </div>
              )}

              {previewError && (
                <div className="text-center py-12 max-w-sm">
                  <div className="p-3 bg-neutral-900 text-rose-400 rounded-full w-12 h-12 flex items-center justify-center mx-auto mb-3 border border-[#1f2228]">
                    <X className="w-6 h-6" />
                  </div>
                  <h4 className="text-sm font-semibold text-white mb-1">Preview Unavailable</h4>
                  <p className="text-xs text-neutral-400 mb-4">{previewError}</p>
                  <button
                    onClick={() => handleDownload(previewFile)}
                    className="apple-press px-4 py-2 bg-white hover:bg-neutral-200 text-black rounded-xl text-xs font-semibold inline-flex items-center space-x-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download file instead</span>
                  </button>
                </div>
              )}

              {!previewLoading && !previewError && previewUrl && (
                isPdf(previewFile) ? (
                  <iframe
                    src={previewUrl}
                    className="w-full h-[72vh] rounded-2xl border border-[#1f2228]"
                    title={previewFile.name}
                  />
                ) : (
                  <div className="flex items-center justify-center max-h-[72vh] w-full">
                    <img
                      src={previewUrl}
                      alt={previewFile.name}
                      className="max-h-[70vh] max-w-full object-contain rounded-2xl border border-[#1f2228]"
                    />
                  </div>
                )
              )}
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* 2. Version History Modal */}
      {showVersionsModal && selectedFile && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-4 sm:p-6 animate-in fade-in duration-150">
          <div className="w-full max-w-3xl lg:max-w-4xl glass-modal rounded-3xl p-6 sm:p-7 border border-[#1f2228] max-h-[88vh] flex flex-col shadow-2xl">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 border-b border-[#1f2228] shrink-0">
              <div className="flex items-center space-x-3 truncate mr-4">
                <div className="truncate">
                  <h3 className="text-base font-bold text-white font-mono truncate" title={selectedFile.name || selectedFile.path}>
                    {selectedFile.name || selectedFile.path}
                  </h3>
                  <span className="text-xs text-neutral-400 block font-sans mt-0.5">
                    Immutable Historical Version Chain &bull; {versionHistory?.versions?.length || 0} total snapshots
                  </span>
                </div>
              </div>
              <button
                onClick={() => setShowVersionsModal(false)}
                className="apple-press p-2 text-neutral-400 hover:text-white rounded-xl hover:bg-[#14161d] transition shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Versions Content */}
            <div className="flex-1 overflow-y-auto py-4 space-y-3 pr-1">
              {loadingVersions ? (
                <div className="space-y-3 py-2">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <div
                      key={i}
                      className="p-4 rounded-2xl bg-[#12141a] border border-[#1f2228] space-y-2"
                    >
                      <div className="h-4 w-32 skeleton-shimmer rounded" />
                      <div className="h-3 w-56 skeleton-shimmer rounded" />
                    </div>
                  ))}
                </div>
              ) : !versionHistory || versionHistory.versions.length === 0 ? (
                <div className="p-12 text-center text-xs text-neutral-500">
                  No historical versions found for this file.
                </div>
              ) : (
                <div className="space-y-3 font-sans">
                  {versionHistory.versions.map((v: any) => (
                    <div
                      key={v.versionId}
                      className="p-4 sm:p-5 rounded-2xl bg-[#111319] border border-[#1f2228] hover:border-neutral-700 transition flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono font-bold text-xs text-white bg-[#181a22] px-2.5 py-1 rounded-lg border border-[#272b35]">
                            Version {v.versionNumber}
                          </span>
                          {v.isLatest ? (
                            <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/25">
                              Current Active Version
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 text-[10px] font-medium rounded-full bg-neutral-900 text-neutral-400 border border-[#1f2228]">
                              Historical Snapshot
                            </span>
                          )}
                          <span className="text-[10px] font-mono text-neutral-400 px-2 py-0.5 rounded bg-black/60 border border-[#1f2228]">
                            ID: {v.versionId}
                          </span>
                        </div>

                        <div className="text-xs text-neutral-400 flex flex-wrap items-center gap-x-2.5 font-mono pt-0.5">
                          <span className="text-white font-semibold">{formatBytes(v.sizeBytes)}</span>
                          <span>&bull;</span>
                          <span>Created {new Date(v.createdAt).toLocaleString()}</span>
                          {v.mimeType && (
                            <>
                              <span>&bull;</span>
                              <span className="text-neutral-500">{v.mimeType}</span>
                            </>
                          )}
                        </div>

                        {v.metadata && Object.keys(v.metadata).length > 0 && (
                          <div className="mt-2 text-[11px] font-mono bg-black/80 p-2.5 rounded-xl border border-[#1f2228] text-neutral-300 overflow-x-auto max-h-28">
                            <span className="text-neutral-500 block text-[9px] uppercase tracking-wider mb-1 font-sans font-semibold">
                              Metadata Snapshot
                            </span>
                            <pre className="whitespace-pre-wrap break-all text-[11px] text-emerald-400/90">
                              {JSON.stringify(v.metadata, null, 2)}
                            </pre>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center space-x-2.5 shrink-0 self-end md:self-center pt-2 md:pt-0">
                        {isPreviewable({ ...selectedFile, path: selectedFile.path }) && (
                          <button
                            onClick={() => handleOpenPreview(selectedFile, v.versionId)}
                            className="apple-press px-3.5 py-2 rounded-xl bg-[#181a22] hover:bg-[#20232c] text-white text-xs font-semibold flex items-center space-x-1.5 border border-[#272b35] transition"
                            title="Preview this historical snapshot"
                          >
                            <Eye className="w-3.5 h-3.5 text-emerald-400" />
                            <span>Preview</span>
                          </button>
                        )}
                        <button
                          onClick={() => handleDownloadVersion(selectedFile.path, v.versionId)}
                          className="apple-press px-4 py-2 rounded-xl bg-white hover:bg-neutral-200 text-black text-xs font-semibold flex items-center space-x-1.5 transition shadow-sm"
                        >
                          <Download className="w-3.5 h-3.5 stroke-[2.5]" />
                          <span>Download</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* 3. Metadata Inspector Modal */}
      {showMetadataModal && selectedFile && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-4 animate-in fade-in duration-150">
          <div className="w-full max-w-xl glass-modal rounded-3xl p-6 border border-[#1f2228] shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 rounded-xl bg-neutral-900 text-white border border-[#1f2228]">
                  <Info className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white tracking-tight">Metadata Attributes</h3>
                  <span className="text-[10px] text-neutral-400 block font-mono">
                    {selectedFile.name || selectedFile.path}
                  </span>
                </div>
              </div>
              <button
                onClick={() => setShowMetadataModal(false)}
                className="apple-press text-neutral-400 hover:text-white p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <pre className="p-4 rounded-2xl bg-black border border-[#1f2228] text-xs font-mono text-neutral-200 overflow-x-auto max-h-64">
              {JSON.stringify(selectedFile.metadata, null, 2)}
            </pre>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};
