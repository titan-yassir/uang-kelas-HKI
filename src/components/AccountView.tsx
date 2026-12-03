import { useState, type FormEvent } from 'react';
import { updateProfile, type User } from 'firebase/auth';
import { CheckCircle2, ShieldCheck } from 'lucide-react';
import { formatBytes, formatIndonesianDate } from '../lib/format';
import { updateUserProfileName } from '../lib/vaultService';
import { VAULT_LIMITS, type UserProfileRecord } from '../types/vault';

interface AccountViewProps {
  user: User;
  profile: UserProfileRecord | null;
  fileCount: number;
  usedBytes: number;
}

export function AccountView({ user, profile, fileCount, usedBytes }: AccountViewProps) {
  const [displayName, setDisplayName] = useState(
    profile?.displayName || user.displayName || user.email?.split('@')[0] || '',
  );
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSavedNotice(false);
    const trimmed = displayName.trim().slice(0, VAULT_LIMITS.MAX_DISPLAY_NAME_LENGTH);
    if (!trimmed) {
      setErrorMessage('Nama lengkap tidak boleh kosong.');
      return;
    }

    setSaving(true);
    try {
      await updateProfile(user, { displayName: trimmed });
      await updateUserProfileName(user.uid, trimmed);
      setSavedNotice(true);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Gagal memperbarui profil.',
      );
    } finally {
      setSaving(false);
    }
  };

  const providerLabel =
    profile?.provider === 'google.com' ||
    user.providerData.some((p) => p.providerId === 'google.com')
      ? 'Akun Google'
      : 'Email & Kata Sandi';

  return (
    <div className="max-w-3xl space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <h2 className="font-display text-lg font-semibold text-slate-900">Informasi Akun</h2>
        <p className="mt-1 text-sm text-slate-500">
          Kelola identitas akun Anda yang tersimpan di basis data ClientVault.
        </p>

        <form onSubmit={handleSave} className="mt-6 space-y-5">
          {errorMessage && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
              {errorMessage}
            </div>
          )}

          {savedNotice && (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              Perubahan profil berhasil disimpan.
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label htmlFor="account-name" className="block text-xs font-medium text-slate-700 mb-1.5">
                Nama Lengkap
              </label>
              <input
                id="account-name"
                type="text"
                required
                maxLength={VAULT_LIMITS.MAX_DISPLAY_NAME_LENGTH}
                value={displayName}
                onChange={(e) => {
                  setDisplayName(e.target.value);
                  setSavedNotice(false);
                }}
                className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0B192C] focus:outline-none focus:ring-2 focus:ring-[#0B192C]/10"
              />
            </div>

            <div>
              <label htmlFor="account-email" className="block text-xs font-medium text-slate-700 mb-1.5">
                Alamat Email
              </label>
              <input
                id="account-email"
                type="email"
                readOnly
                value={profile?.email || user.email || ''}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-600 cursor-not-allowed"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#0B192C] px-4 py-2 text-sm font-medium text-white hover:bg-[#142B4A] disabled:opacity-60 whitespace-nowrap"
            >
              {saving ? 'Menyimpan...' : 'Simpan Profil'}
            </button>
          </div>
        </form>

        <div className="mt-8 pt-6 border-t border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-6">
          <div>
            <p className="text-xs text-slate-500">Metode Masuk</p>
            <p className="mt-1 text-sm font-medium text-slate-900">{providerLabel}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Status Email</p>
            <p className="mt-1 text-sm font-medium text-emerald-700">
              {user.emailVerified ? 'Terverifikasi' : 'Belum Verifikasi'}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Bergabung Sejak</p>
            <p className="mt-1 text-sm font-medium text-slate-900 tabular-nums">
              {formatIndonesianDate(profile?.createdAt)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Total Penyimpanan</p>
            <p className="mt-1 text-sm font-medium text-slate-900 tabular-nums">
              {fileCount} file · {formatBytes(usedBytes)}
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 flex items-start gap-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#0B192C]/6 text-[#0B192C]">
          <ShieldCheck className="h-5 w-5" />
        </div>
        <div>
          <h3 className="font-display text-sm font-semibold text-slate-900">
            Isolasi Data &amp; Keamanan Akun
          </h3>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">
            Setiap file yang Anda unggah beserta metadata dan catatan pribadinya hanya dapat dibaca, dilihat, diubah, atau dihapus oleh akun Anda sendiri melalui verifikasi token sesi dan aturan keamanan basis data.
          </p>
        </div>
      </div>
    </div>
  );
}
