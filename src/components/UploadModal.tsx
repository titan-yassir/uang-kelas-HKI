import { useRef, useState, type DragEvent, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import { FileUp, Upload, X } from 'lucide-react';
import { formatBytes, inferFileCategory } from '../lib/format';
import { uploadVaultFile } from '../lib/vaultService';
import { VAULT_LIMITS, type FileCategory } from '../types/vault';

interface UploadModalProps {
  user: User;
  initialFile?: File | null;
  initialCategory?: FileCategory;
  onClose: () => void;
  onUploaded: () => void;
}

export function UploadModal({
  user,
  initialFile = null,
  initialCategory,
  onClose,
  onUploaded,
}: UploadModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(() => {
    if (initialFile && initialFile.size <= VAULT_LIMITS.MAX_FILE_SIZE_BYTES) {
      return initialFile;
    }
    return null;
  });
  const [customName, setCustomName] = useState(() =>
    initialFile ? initialFile.name.slice(0, VAULT_LIMITS.MAX_FILE_NAME_LENGTH) : '',
  );
  const [category, setCategory] = useState<FileCategory>(() => {
    if (initialCategory) return initialCategory;
    if (initialFile) return inferFileCategory(initialFile.type || '', initialFile.name);
    return 'dokumen';
  });
  const [notes, setNotes] = useState('');
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(() => {
    if (initialFile && initialFile.size > VAULT_LIMITS.MAX_FILE_SIZE_BYTES) {
      return 'Ukuran file melebihi batas maksimal 20 MB.';
    }
    return null;
  });

  const handleFilePick = (file: File | null) => {
    if (!file) return;
    setErrorMessage(null);

    if (file.size > VAULT_LIMITS.MAX_FILE_SIZE_BYTES) {
      setErrorMessage('Ukuran file melebihi batas maksimal 20 MB.');
      return;
    }

    setSelectedFile(file);
    setCustomName(file.name.slice(0, VAULT_LIMITS.MAX_FILE_NAME_LENGTH));
    setCategory(initialCategory || inferFileCategory(file.type || '', file.name));
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0] || null;
    handleFilePick(file);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setErrorMessage('Pilih file yang ingin Anda unggah terlebih dahulu.');
      return;
    }

    setUploading(true);
    setProgress(0);
    setErrorMessage(null);

    try {
      await uploadVaultFile(user, selectedFile, customName, category, notes, setProgress);
      onUploaded();
      onClose();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Gagal mengunggah file. Silakan coba lagi.',
      );
    } finally {
      setUploading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-modal-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 id="upload-modal-title" className="font-display text-base font-semibold text-slate-900">
            Unggah File Baru
          </h2>
          <button
            type="button"
            disabled={uploading}
            onClick={onClose}
            aria-label="Tutup jendela unggah"
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {errorMessage && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
              {errorMessage}
            </div>
          )}

          {/* Dropzone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            onClick={() => !uploading && fileInputRef.current?.click()}
            className={`cursor-pointer rounded-xl border border-dashed px-6 py-7 text-center transition-colors ${
              dragging
                ? 'border-[#0B192C] bg-slate-50'
                : 'border-slate-300 bg-[#F6F8FB] hover:border-slate-400'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              onChange={(e) => handleFilePick(e.target.files?.[0] || null)}
            />
            <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-white border border-slate-200 text-[#0B192C]">
              <FileUp className="h-5 w-5" />
            </div>
            {selectedFile ? (
              <div>
                <p className="text-sm font-medium text-slate-900 truncate">{selectedFile.name}</p>
                <p className="mt-1 text-xs text-slate-500 tabular-nums">
                  {formatBytes(selectedFile.size)} · Klik untuk mengganti file
                </p>
              </div>
            ) : (
              <div>
                <p className="text-sm font-medium text-slate-800">
                  Seret dan lepaskan file di sini, atau klik untuk memilih
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Mendukung PDF, gambar, dokumen kerja, dan arsip (maks. 20 MB)
                </p>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="upload-name" className="block text-xs font-medium text-slate-700 mb-1.5">
                Nama File
              </label>
              <input
                id="upload-name"
                type="text"
                required
                disabled={uploading}
                maxLength={VAULT_LIMITS.MAX_FILE_NAME_LENGTH}
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="Nama tampilan file"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B192C] focus:outline-none focus:ring-2 focus:ring-[#0B192C]/10"
              />
            </div>

            <div>
              <label htmlFor="upload-category" className="block text-xs font-medium text-slate-700 mb-1.5">
                Kategori
              </label>
              <select
                id="upload-category"
                disabled={uploading}
                value={category}
                onChange={(e) => setCategory(e.target.value as FileCategory)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0B192C] focus:outline-none focus:ring-2 focus:ring-[#0B192C]/10"
              >
                <option value="dokumen">Dokumen</option>
                <option value="media">Gambar &amp; Media</option>
                <option value="arsip">Arsip &amp; Lainnya</option>
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="upload-notes" className="block text-xs font-medium text-slate-700">
                Catatan (Opsional)
              </label>
              <span className="text-xs text-slate-400 tabular-nums">
                {notes.length}/{VAULT_LIMITS.MAX_NOTES_LENGTH}
              </span>
            </div>
            <textarea
              id="upload-notes"
              rows={2}
              disabled={uploading}
              maxLength={VAULT_LIMITS.MAX_NOTES_LENGTH}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Tambahkan keterangan singkat tentang file ini..."
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B192C] focus:outline-none focus:ring-2 focus:ring-[#0B192C]/10"
            />
          </div>

          {uploading && (
            <div>
              <div className="flex items-center justify-between text-xs text-slate-600 mb-1.5">
                <span>Mengunggah ke brankas...</span>
                <span className="tabular-nums font-medium">{progress}%</span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full bg-[#0B192C] transition-all duration-150"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
            <button
              type="button"
              disabled={uploading}
              onClick={onClose}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={uploading || !selectedFile}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0B192C] px-4 py-2 text-sm font-medium text-white hover:bg-[#142B4A] disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap"
            >
              <Upload className="h-4 w-4" />
              {uploading ? 'Mengunggah...' : 'Unggah File'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
