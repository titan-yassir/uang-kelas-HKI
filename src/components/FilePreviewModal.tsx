import { useEffect, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import { Download, FileText, Pencil, Save, X } from 'lucide-react';
import { formatBytes, formatIndonesianDateTime, getCategoryLabel } from '../lib/format';
import { fetchVaultFileBlob, updateVaultFileMetadata } from '../lib/vaultService';
import { VAULT_LIMITS, type FileCategory, type VaultFileRecord } from '../types/vault';

interface FilePreviewModalProps {
  user: User;
  file: VaultFileRecord;
  onClose: () => void;
}

export function FilePreviewModal({ user, file, onClose }: FilePreviewModalProps) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [textContent, setTextContent] = useState<string | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(true);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(file.name);
  const [category, setCategory] = useState<FileCategory>(file.category);
  const [notes, setNotes] = useState(file.notes);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const isImage = file.mimeType.startsWith('image/') && file.mimeType !== 'image/svg+xml';
  const isPdf = file.mimeType === 'application/pdf';
  const isText =
    file.mimeType.startsWith('text/') && file.mimeType !== 'text/html'
    || file.mimeType === 'application/json'
    || file.mimeType === 'application/xml';

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;

    async function load() {
      setLoadingPreview(true);
      setPreviewError(null);
      try {
        const blob = await fetchVaultFileBlob(user, file.storageKey);
        if (!active) return;

        objectUrl = URL.createObjectURL(blob);
        setBlobUrl(objectUrl);

        if (isText && blob.size <= 512 * 1024) {
          const text = await blob.text();
          if (active) setTextContent(text);
        }
      } catch (error) {
        if (active) {
          setPreviewError(
            error instanceof Error ? error.message : 'Pratinjau tidak dapat dimuat.',
          );
        }
      } finally {
        if (active) setLoadingPreview(false);
      }
    }

    void load();

    return () => {
      active = false;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [user, file.storageKey, isText]);

  const handleDownload = () => {
    if (!blobUrl) return;
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = file.name;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleSaveMetadata = async (e: FormEvent) => {
    e.preventDefault();
    setSaveError(null);
    setSaving(true);
    try {
      await updateVaultFileMetadata(user.uid, file.id, { name, category, notes });
      setEditing(false);
    } catch (error) {
      setSaveError(
        error instanceof Error ? error.message : 'Gagal memperbarui informasi file.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="preview-modal-title"
    >
      <div className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-xl border border-slate-200 bg-white shadow-xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-6 py-4">
          <div className="min-w-0">
            <h2
              id="preview-modal-title"
              className="font-display text-base font-semibold text-slate-900 truncate"
            >
              {file.name}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 tabular-nums flex items-center gap-2 flex-wrap">
              <span>{getCategoryLabel(file.category)}</span>
              <span aria-hidden="true">·</span>
              <span>{formatBytes(file.size)}</span>
              <span aria-hidden="true">·</span>
              <span>Diunggah {formatIndonesianDateTime(file.createdAt)}</span>
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setEditing((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              <Pencil className="h-3.5 w-3.5" />
              {editing ? 'Tutup Edit' : 'Ubah Detail'}
            </button>
            <button
              type="button"
              disabled={!blobUrl}
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B192C] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#142B4A] disabled:opacity-50 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              Unduh
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup pratinjau"
              className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5 bg-[#F6F8FB]">
          {editing && (
            <form
              onSubmit={handleSaveMetadata}
              className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
            >
              {saveError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                  {saveError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="edit-file-name" className="block text-xs font-medium text-slate-700 mb-1">
                    Nama File
                  </label>
                  <input
                    id="edit-file-name"
                    type="text"
                    required
                    maxLength={VAULT_LIMITS.MAX_FILE_NAME_LENGTH}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#0B192C] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="edit-file-category" className="block text-xs font-medium text-slate-700 mb-1">
                    Kategori
                  </label>
                  <select
                    id="edit-file-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as FileCategory)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#0B192C] focus:outline-none"
                  >
                    <option value="dokumen">Dokumen</option>
                    <option value="media">Gambar &amp; Media</option>
                    <option value="arsip">Arsip &amp; Lainnya</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="edit-file-notes" className="block text-xs font-medium text-slate-700 mb-1">
                  Catatan
                </label>
                <textarea
                  id="edit-file-notes"
                  rows={2}
                  maxLength={VAULT_LIMITS.MAX_NOTES_LENGTH}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#0B192C] focus:outline-none"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B192C] px-4 py-2 text-xs font-medium text-white hover:bg-[#142B4A] disabled:opacity-60 whitespace-nowrap"
                >
                  <Save className="h-3.5 w-3.5" />
                  {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          )}

          {file.notes && !editing && (
            <div className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700">
              <span className="text-xs font-medium text-slate-500 block mb-0.5">Catatan</span>
              {file.notes}
            </div>
          )}

          {/* File Preview Container */}
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden min-h-[300px] flex items-center justify-center">
            {loadingPreview ? (
              <div className="py-16 text-center text-sm text-slate-500">
                Memuat pratinjau file...
              </div>
            ) : previewError ? (
              <div className="py-16 px-6 text-center text-sm text-red-600">{previewError}</div>
            ) : isImage && blobUrl ? (
              <img
                src={blobUrl}
                alt={file.name}
                referrerPolicy="no-referrer"
                className="max-h-[55vh] w-auto object-contain p-4"
              />
            ) : isPdf && blobUrl ? (
              <iframe
                src={blobUrl}
                title={file.name}
                className="w-full h-[55vh] border-0"
              />
            ) : isText && textContent !== null ? (
              <pre className="w-full max-h-[55vh] overflow-auto p-5 text-xs font-mono text-slate-800 whitespace-pre-wrap break-words">
                {textContent}
              </pre>
            ) : (
              <div className="py-16 px-6 text-center">
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
                  <FileText className="h-6 w-6" />
                </div>
                <p className="text-sm font-medium text-slate-800">
                  Pratinjau langsung tidak tersedia untuk format ini
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Tipe file: {file.mimeType}
                </p>
                <button
                  type="button"
                  disabled={!blobUrl}
                  onClick={handleDownload}
                  className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#0B192C] px-4 py-2 text-xs font-medium text-white hover:bg-[#142B4A] whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5" />
                  Unduh File untuk Membuka
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
