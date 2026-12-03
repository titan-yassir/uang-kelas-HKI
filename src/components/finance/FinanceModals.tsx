import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { FinanceAccountRecord, FinanceCardType, FinanceCategory } from '../../types/finance';
import { formatCurrency } from '../../lib/financeService';

interface TopUpModalProps {
  accounts: FinanceAccountRecord[];
  defaultAccountId: string;
  onClose: () => void;
  onSubmit: (accountId: string, amount: number, note: string) => Promise<void>;
}

export function TopUpModal({ accounts, defaultAccountId, onClose, onSubmit }: TopUpModalProps) {
  const [accountId, setAccountId] = useState(defaultAccountId);
  const [amount, setAmount] = useState('500');
  const [note, setNote] = useState('Isi saldo instan');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const num = Number(amount);
    if (!Number.isFinite(num) || num <= 0) {
      setError('Masukkan nominal top up yang valid.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSubmit(accountId, num, note);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal melakukan top up.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-[#FAF8F4] p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200/80 pb-4">
          <h3 className="font-display text-base font-semibold text-[#17251E]">Top Up Saldo</h3>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200/60">
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {error && <div className="rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700">{error}</div>}

          <div>
            <label className="block text-xs font-medium text-[#5E6D64] mb-1.5">Akun Tujuan</label>
            <select
              value={accountId}
              onChange={(e) => setAccountId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#17251E] focus:border-[#113826] focus:outline-none"
            >
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.label} (•••• {acc.last4}) · {formatCurrency(acc.balance)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5E6D64] mb-1.5">Nominal (USD)</label>
            <input
              type="number"
              step="0.01"
              min="1"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium tabular-nums text-[#17251E] focus:border-[#113826] focus:outline-none"
            />
            <div className="mt-2 flex gap-2">
              {[100, 250, 500, 1000].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setAmount(String(preset))}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-[#17251E] hover:bg-slate-50 tabular-nums"
                >
                  +${preset}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5E6D64] mb-1.5">Catatan</label>
            <input
              type="text"
              maxLength={240}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#17251E] focus:border-[#113826] focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[#ECC055] px-5 py-2 text-sm font-semibold text-[#17251E] hover:bg-[#e2b444] disabled:opacity-60"
            >
              {saving ? 'Memproses...' : 'Tambah Saldo'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface PayBillModalProps {
  accounts: FinanceAccountRecord[];
  defaultAccountId: string;
  onClose: () => void;
  onSubmit: (
    accountId: string,
    title: string,
    category: FinanceCategory,
    amount: number,
    note: string,
  ) => Promise<void>;
}

export function PayBillModal({ accounts, defaultAccountId, onClose, onSubmit }: PayBillModalProps) {
  const [accountId, setAccountId] = useState(defaultAccountId);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<FinanceCategory>('bills');
  const [amount, setAmount] = useState('45.00');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const num = Number(amount);
    if (!title.trim()) {
      setError('Nama merchant atau tagihan wajib diisi.');
      return;
    }
    if (!Number.isFinite(num) || num <= 0) {
      setError('Nominal pembayaran tidak valid.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSubmit(accountId, title, category, num, note);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memproses pembayaran.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-[#FAF8F4] p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200/80 pb-4">
          <h3 className="font-display text-base font-semibold text-[#17251E]">Bayar Tagihan &amp; Merchant</h3>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200/60">
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {error && <div className="rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700">{error}</div>}

          <div>
            <label className="block text-xs font-medium text-[#5E6D64] mb-1.5">Bayar Dari Kartu</label>
            <select
              value={accountId}
              onChange={(e) => setAccountId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#17251E] focus:border-[#113826] focus:outline-none"
            >
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.label} (•••• {acc.last4}) · {formatCurrency(acc.balance)}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#5E6D64] mb-1.5">Merchant / Penerima</label>
              <input
                type="text"
                required
                maxLength={120}
                placeholder="Contoh: PLN / Verde Market"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#17251E] focus:border-[#113826] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5E6D64] mb-1.5">Kategori</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as FinanceCategory)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#17251E] focus:border-[#113826] focus:outline-none"
              >
                <option value="bills">Tagihan</option>
                <option value="groceries">Belanja Harian</option>
                <option value="shopping">Belanja</option>
                <option value="dining">Kuliner</option>
                <option value="transport">Transportasi</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5E6D64] mb-1.5">Nominal (USD)</label>
            <input
              type="number"
              step="0.01"
              min="0.5"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium tabular-nums text-[#17251E] focus:border-[#113826] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5E6D64] mb-1.5">Catatan (Opsional)</label>
            <input
              type="text"
              maxLength={240}
              placeholder="Nomor pelanggan atau keterangan"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#17251E] focus:border-[#113826] focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[#113826] px-5 py-2 text-sm font-medium text-white hover:bg-[#194c34] disabled:opacity-60"
            >
              {saving ? 'Membayar...' : 'Bayar Sekarang'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface AddCardModalProps {
  defaultHolderName: string;
  onClose: () => void;
  onSubmit: (label: string, cardType: FinanceCardType, monthlyLimit: number) => Promise<void>;
}

export function AddCardModal({ defaultHolderName, onClose, onSubmit }: AddCardModalProps) {
  const [label, setLabel] = useState('');
  const [cardType, setCardType] = useState<FinanceCardType>('virtual');
  const [monthlyLimit, setMonthlyLimit] = useState('2500');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const limitNum = Number(monthlyLimit);
    if (!Number.isFinite(limitNum) || limitNum < 100) {
      setError('Batas bulanan minimal $100.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSubmit(label || (cardType === 'virtual' ? 'Kartu Belanja Virtual' : 'Kartu Fisik Cedar'), cardType, limitNum);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat kartu baru.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-[#FAF8F4] p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200/80 pb-4">
          <h3 className="font-display text-base font-semibold text-[#17251E]">Tambah Kartu Baru</h3>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200/60">
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {error && <div className="rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700">{error}</div>}

          <div>
            <label className="block text-xs font-medium text-[#5E6D64] mb-1.5">Jenis Kartu</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setCardType('virtual')}
                className={`rounded-xl py-2.5 text-xs font-medium border transition-colors ${
                  cardType === 'virtual'
                    ? 'border-[#113826] bg-[#113826] text-white'
                    : 'border-slate-200 bg-white text-slate-700'
                }`}
              >
                Virtual
              </button>
              <button
                type="button"
                onClick={() => setCardType('physical')}
                className={`rounded-xl py-2.5 text-xs font-medium border transition-colors ${
                  cardType === 'physical'
                    ? 'border-[#113826] bg-[#113826] text-white'
                    : 'border-slate-200 bg-white text-slate-700'
                }`}
              >
                Fisik
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5E6D64] mb-1.5">Nama Label Kartu</label>
            <input
              type="text"
              maxLength={80}
              placeholder="Contoh: Kartu Operasional"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#17251E] focus:border-[#113826] focus:outline-none"
            />
            <p className="mt-1 text-xs text-[#5E6D64]">Pemegang kartu: {defaultHolderName}</p>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5E6D64] mb-1.5">Batas Pengeluaran Bulanan (USD)</label>
            <input
              type="number"
              min="100"
              max="1000000"
              required
              value={monthlyLimit}
              onChange={(e) => setMonthlyLimit(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm tabular-nums text-[#17251E] focus:border-[#113826] focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[#ECC055] px-5 py-2 text-sm font-semibold text-[#17251E] hover:bg-[#e2b444] disabled:opacity-60"
            >
              {saving ? 'Menyimpan...' : 'Buat Kartu'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface CardLimitModalProps {
  account: FinanceAccountRecord;
  onClose: () => void;
  onSubmit: (accountId: string, limit: number) => Promise<void>;
}

export function CardLimitModal({ account, onClose, onSubmit }: CardLimitModalProps) {
  const [limit, setLimit] = useState(String(account.monthlyLimit));
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSubmit(account.id, Number(limit) || 1000);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-[#FAF8F4] p-6 shadow-xl">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200/80">
          <h3 className="font-display text-base font-semibold text-[#17251E]">Atur Batas Bulanan</h3>
          <button type="button" onClick={onClose} className="rounded-lg p-1 text-slate-500 hover:bg-slate-200/60">
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <p className="text-xs text-[#5E6D64]">
            Kartu •••• {account.last4} ({account.label})
          </p>
          <input
            type="number"
            min="100"
            max="1000000"
            value={limit}
            onChange={(e) => setLimit(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium tabular-nums text-[#17251E]"
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700">
              Batal
            </button>
            <button type="submit" disabled={saving} className="rounded-xl bg-[#113826] px-4 py-2 text-xs font-medium text-white">
              {saving ? 'Menyimpan...' : 'Simpan Batas'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface AddContactModalProps {
  onClose: () => void;
  onSubmit: (name: string, handle: string) => Promise<void>;
}

export function AddContactModal({ onClose, onSubmit }: AddContactModalProps) {
  const [name, setName] = useState('');
  const [handle, setHandle] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      await onSubmit(name, handle);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-[#FAF8F4] p-6 shadow-xl">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200/80">
          <h3 className="font-display text-base font-semibold text-[#17251E]">Tambah Kontak Penerima</h3>
          <button type="button" onClick={onClose} className="rounded-lg p-1 text-slate-500 hover:bg-slate-200/60">
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#5E6D64] mb-1">Nama Lengkap</label>
            <input
              type="text"
              required
              maxLength={80}
              placeholder="Contoh: Raka Wijaya"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#17251E]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#5E6D64] mb-1">ID / Handle (Opsional)</label>
            <input
              type="text"
              maxLength={80}
              placeholder="@rakawijaya · Cedar"
              value={handle}
              onChange={(e) => setHandle(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#17251E]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700">
              Batal
            </button>
            <button type="submit" disabled={saving} className="rounded-xl bg-[#ECC055] px-4 py-2 text-xs font-semibold text-[#17251E]">
              {saving ? 'Menyimpan...' : 'Simpan Kontak'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
