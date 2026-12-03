import { useState } from 'react';
import { Trash2, X } from 'lucide-react';
import type { VaultFileRecord } from '../types/vault';

interface DeleteModalProps {
  file: VaultFileRecord;
  onCancel: () => void;
  onConfirm: () => Promise<void>;
}

export function DeleteModal({ file, onCancel, onConfirm }: DeleteModalProps) {
  const [deleting, setDeleting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleDelete = async () => {
    setDeleting(true);
    setErrorMessage(null);
    try {
      await onConfirm();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Gagal menghapus file. Silakan coba lagi.',
      );
      setDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600">
              <Trash2 className="h-5 w-5" />
            </div>
            <div>
              <h2 id="delete-modal-title" className="font-display text-base font-semibold text-slate-900">
                Hapus File?
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Tindakan ini tidak dapat dibatalkan.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={deleting}
            onClick={onCancel}
            aria-label="Tutup dialog"
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-4 text-sm text-slate-700 leading-relaxed">
          Anda akan menghapus <span className="font-semibold text-slate-900">{file.name}</span> secara permanen dari brankas dan basis data Anda.
        </p>

        {errorMessage && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
            {errorMessage}
          </div>
        )}

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            disabled={deleting}
            onClick={onCancel}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={handleDelete}
            className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60 whitespace-nowrap"
          >
            {deleting ? 'Menghapus...' : 'Ya, Hapus File'}
          </button>
        </div>
      </div>
    </div>
  );
}
