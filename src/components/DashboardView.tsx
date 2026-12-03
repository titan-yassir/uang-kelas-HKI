import { useRef, useState, type DragEvent } from 'react';
import {
  Archive,
  ArrowRight,
  Eye,
  File as FileIcon,
  FileText,
  FileUp,
  FolderOpen,
  Image as ImageIcon,
  Trash2,
  Upload,
} from 'lucide-react';
import { formatBytes, formatIndonesianDateTime, getCategoryLabel } from '../lib/format';
import { computeCategoryBreakdown } from '../lib/vaultService';
import {
  VAULT_LIMITS,
  type DashboardSummary,
  type FileCategory,
  type VaultFileRecord,
} from '../types/vault';

interface DashboardViewProps {
  userName: string;
  files: VaultFileRecord[];
  loadingFiles: boolean;
  serverSummary: DashboardSummary | null;
  onQuickUpload: (options?: { file?: File | null; category?: FileCategory }) => void;
  onViewAllFiles: () => void;
  onPreviewFile: (file: VaultFileRecord) => void;
  onDeleteFile: (file: VaultFileRecord) => void;
}

function DashboardFileIcon({ mimeType, category }: { mimeType: string; category: string }) {
  if (mimeType.startsWith('image/') || category === 'media') {
    return <ImageIcon className="h-4 w-4 text-slate-500 shrink-0" />;
  }
  if (category === 'arsip') {
    return <Archive className="h-4 w-4 text-slate-500 shrink-0" />;
  }
  if (mimeType === 'application/pdf' || mimeType.startsWith('text/')) {
    return <FileText className="h-4 w-4 text-slate-500 shrink-0" />;
  }
  return <FileIcon className="h-4 w-4 text-slate-500 shrink-0" />;
}

export function DashboardView({
  userName,
  files,
  loadingFiles,
  serverSummary,
  onQuickUpload,
  onViewAllFiles,
  onPreviewFile,
  onDeleteFile,
}: DashboardViewProps) {
  const quickFileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);

  const firestoreUsedBytes = files.reduce((sum, f) => sum + (f.size || 0), 0);
  const usedBytes = serverSummary ? serverSummary.usedBytes : firestoreUsedBytes;
  const quotaBytes = serverSummary ? serverSummary.quotaBytes : VAULT_LIMITS.MAX_USER_QUOTA_BYTES;
  const remainingBytes = Math.max(0, quotaBytes - usedBytes);
  const usagePercent = Math.min(100, Math.round((usedBytes / quotaBytes) * 1000) / 10);

  const breakdown = computeCategoryBreakdown(files);
  const recentFiles = files.slice(0, 6);

  const segmentColors: Record<FileCategory, string> = {
    dokumen: 'bg-[#0B192C]',
    media: 'bg-[#2563EB]',
    arsip: 'bg-slate-400',
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const dropped = e.dataTransfer.files?.[0] || null;
    if (dropped) {
      onQuickUpload({ file: dropped });
    }
  };

  return (
    <div className="space-y-6">
      {/* Welcome & Quick Upload Shortcuts */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-7">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="max-w-xl">
            <h2 className="font-display text-xl font-semibold text-slate-900">
              Halo, {userName}
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              Pantau kapasitas penyimpanan brankas Anda, akses file yang baru saja diunggah, atau gunakan pintasan di bawah untuk menambah berkas baru.
            </p>

            {/* Category Quick-Upload Shortcuts */}
            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => onQuickUpload({ category: 'dokumen' })}
                className="inline-flex items-center gap-2 rounded-lg bg-[#0B192C] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#142B4A] whitespace-nowrap"
              >
                <FileText className="h-3.5 w-3.5" />
                Unggah Dokumen
              </button>
              <button
                type="button"
                onClick={() => onQuickUpload({ category: 'media' })}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
              >
                <ImageIcon className="h-3.5 w-3.5 text-slate-500" />
                Gambar &amp; Media
              </button>
              <button
                type="button"
                onClick={() => onQuickUpload({ category: 'arsip' })}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
              >
                <Archive className="h-3.5 w-3.5 text-slate-500" />
                Arsip &amp; Lainnya
              </button>
            </div>
          </div>

          {/* Interactive Drag & Drop Shortcut Box */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            onClick={() => quickFileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                quickFileInputRef.current?.click();
              }
            }}
            className={`lg:w-80 shrink-0 cursor-pointer rounded-xl border border-dashed px-5 py-5 text-center transition-colors ${
              dragging
                ? 'border-[#0B192C] bg-slate-100'
                : 'border-slate-300 bg-[#F6F8FB] hover:border-slate-400'
            }`}
          >
            <input
              ref={quickFileInputRef}
              type="file"
              className="hidden"
              onChange={(e) => {
                const picked = e.target.files?.[0] || null;
                if (picked) {
                  onQuickUpload({ file: picked });
                  e.target.value = '';
                }
              }}
            />
            <div className="mx-auto mb-2.5 flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-[#0B192C]">
              <FileUp className="h-4 w-4" />
            </div>
            <p className="text-sm font-medium text-slate-900">Pintasan Unggah Cepat</p>
            <p className="mt-1 text-xs text-slate-500">
              Seret file ke sini atau klik untuk memilih (maks. 20 MB)
            </p>
          </div>
        </div>
      </section>

      {/* Storage Statistics & Segmented Breakdown */}
      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
          <div className="px-6 py-5">
            <p className="text-xs text-slate-500">Penyimpanan Terpakai</p>
            <p className="mt-1.5 font-display text-2xl font-semibold text-slate-900 tabular-nums">
              {formatBytes(usedBytes)}
            </p>
            <p className="mt-1 text-xs text-slate-500 tabular-nums">
              {usagePercent}% dari {formatBytes(quotaBytes)}
            </p>
          </div>

          <div className="px-6 py-5">
            <p className="text-xs text-slate-500">Sisa Kapasitas</p>
            <p className="mt-1.5 font-display text-2xl font-semibold text-slate-900 tabular-nums">
              {formatBytes(remainingBytes)}
            </p>
            <p className="mt-1 text-xs text-slate-500">Tersedia untuk diunggah</p>
          </div>

          <div className="px-6 py-5 sm:border-t lg:border-t-0 border-slate-200">
            <p className="text-xs text-slate-500">Total File Tersimpan</p>
            <p className="mt-1.5 font-display text-2xl font-semibold text-slate-900 tabular-nums">
              {files.length}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {files.length === 0 ? 'Belum ada file' : 'Terisolasi untuk akun Anda'}
            </p>
          </div>

          <div className="px-6 py-5 sm:border-t lg:border-t-0 border-slate-200">
            <p className="text-xs text-slate-500">Unggahan Terakhir</p>
            <p className="mt-1.5 font-display text-lg font-semibold text-slate-900 tabular-nums truncate">
              {files.length > 0 ? formatIndonesianDateTime(files[0]?.createdAt) : 'Belum ada'}
            </p>
            <p className="mt-1 text-xs text-slate-500 truncate">
              {files.length > 0 ? files[0]?.name : 'Siap menerima file baru'}
            </p>
          </div>
        </div>

        {/* Segmented Storage Bar */}
        <div className="border-t border-slate-200 px-6 py-5 bg-[#F6F8FB]/60">
          <div className="flex items-center justify-between text-xs mb-2.5">
            <span className="font-medium text-slate-700">Distribusi Penyimpanan Berdasarkan Kategori</span>
            <span className="text-slate-500 tabular-nums">
              {formatBytes(usedBytes)} / {formatBytes(quotaBytes)}
            </span>
          </div>

          <div className="h-2.5 w-full rounded-full bg-slate-200 overflow-hidden flex">
            {breakdown.map((item) => {
              if (item.bytes <= 0) return null;
              const widthPercent = Math.max(1.5, (item.bytes / quotaBytes) * 100);
              return (
                <div
                  key={item.category}
                  className={`${segmentColors[item.category]} h-full transition-all duration-300`}
                  style={{ width: `${Math.min(100, widthPercent)}%` }}
                  title={`${item.label}: ${formatBytes(item.bytes)}`}
                />
              );
            })}
          </div>

          <div className="mt-3.5 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-600">
            {breakdown.map((item) => (
              <div key={item.category} className="flex items-center gap-2">
                <span
                  className={`h-2.5 w-2.5 rounded-xs shrink-0 ${segmentColors[item.category]}`}
                  aria-hidden="true"
                />
                <span className="font-medium text-slate-800">{item.label}</span>
                <span className="text-slate-400" aria-hidden="true">·</span>
                <span className="tabular-nums">{item.count} file</span>
                <span className="text-slate-400" aria-hidden="true">·</span>
                <span className="tabular-nums text-slate-500">{formatBytes(item.bytes)}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Recently Uploaded Files */}
      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-6 py-4">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900">
              File yang Baru Saja Diunggah
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Menampilkan hingga 6 unggahan terbaru di brankas Anda.
            </p>
          </div>
          <button
            type="button"
            onClick={onViewAllFiles}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0B192C] hover:underline whitespace-nowrap shrink-0"
          >
            Lihat Semua File
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {loadingFiles ? (
          <div className="divide-y divide-slate-100">
            {[1, 2, 3].map((row) => (
              <div key={row} className="px-6 py-4 flex items-center justify-between gap-4">
                <div className="h-4 w-56 rounded bg-slate-100 animate-pulse" />
                <div className="h-4 w-24 rounded bg-slate-100 animate-pulse hidden sm:block" />
                <div className="h-4 w-20 rounded bg-slate-100 animate-pulse" />
              </div>
            ))}
          </div>
        ) : recentFiles.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <div className="mx-auto mb-3.5 flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-[#F6F8FB] text-slate-400">
              <FolderOpen className="h-5 w-5" />
            </div>
            <p className="font-display text-sm font-semibold text-slate-900">
              Belum ada file yang diunggah
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Mulai unggah dokumen atau gambar pertama Anda menggunakan tombol di bawah ini.
            </p>
            <button
              type="button"
              onClick={() => onQuickUpload()}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#0B192C] px-4 py-2 text-xs font-medium text-white hover:bg-[#142B4A] whitespace-nowrap"
            >
              <Upload className="h-3.5 w-3.5" />
              Unggah File Pertama
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-[#F6F8FB] text-xs font-medium text-slate-500">
                  <th className="py-3 pl-6 pr-4">Nama File</th>
                  <th className="py-3 px-4 hidden md:table-cell">Kategori</th>
                  <th className="py-3 px-4 text-right hidden sm:table-cell">Ukuran</th>
                  <th className="py-3 px-4 text-right hidden lg:table-cell">Waktu Unggah</th>
                  <th className="py-3 pl-4 pr-6 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {recentFiles.map((file) => (
                  <tr key={file.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 pl-6 pr-4 max-w-[260px] sm:max-w-sm">
                      <div className="flex items-center gap-3 min-w-0">
                        <DashboardFileIcon mimeType={file.mimeType} category={file.category} />
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => onPreviewFile(file)}
                            className="font-medium text-slate-900 hover:text-[#1D4ED8] text-left truncate block w-full"
                          >
                            {file.name}
                          </button>
                          <p className="text-xs text-slate-500 truncate sm:hidden mt-0.5 tabular-nums">
                            {formatBytes(file.size)} · {formatIndonesianDateTime(file.createdAt)}
                          </p>
                          {file.notes && (
                            <p className="text-xs text-slate-500 truncate mt-0.5 hidden sm:block">
                              {file.notes}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 hidden md:table-cell whitespace-nowrap">
                      {getCategoryLabel(file.category)}
                    </td>
                    <td className="py-3.5 px-4 text-right text-slate-600 tabular-nums hidden sm:table-cell whitespace-nowrap">
                      {formatBytes(file.size)}
                    </td>
                    <td className="py-3.5 px-4 text-right text-slate-600 tabular-nums hidden lg:table-cell whitespace-nowrap">
                      {formatIndonesianDateTime(file.createdAt)}
                    </td>
                    <td className="py-3.5 pl-4 pr-6 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => onPreviewFile(file)}
                          className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Lihat
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteFile(file)}
                          className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 whitespace-nowrap"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
