import { useMemo, useState, type FormEvent } from 'react';
import { ArrowUpRight, Calendar, CheckCircle2, Plus, Trash2 } from 'lucide-react';
import { formatFullIndonesianDate, formatRupiah } from '../../lib/kasStorage';
import type { KasExpenseItem } from '../../types/kas';

interface DraftExpenseItem {
  id: string;
  itemName: string;
  qty: string;
  unitPrice: string;
}

interface ExpenseFormCardProps {
  activeBalance: number;
  onAddExpense: (payload: {
    title: string;
    vendor: string;
    items: KasExpenseItem[];
    totalAmount: number;
  }) => void;
}

function createEmptyItem(): DraftExpenseItem {
  return {
    id: `draft_${Math.random().toString(36).slice(2, 9)}`,
    itemName: '',
    qty: '1',
    unitPrice: '',
  };
}

export function ExpenseFormCard({ activeBalance, onAddExpense }: ExpenseFormCardProps) {
  const [title, setTitle] = useState('');
  const [vendor, setVendor] = useState('');
  const [items, setItems] = useState<DraftExpenseItem[]>([createEmptyItem()]);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const totalAmount = useMemo(() => {
    return items.reduce((sum, row) => {
      const qty = Math.max(0, Number(row.qty) || 0);
      const price = Math.max(0, Number(row.unitPrice) || 0);
      return sum + qty * price;
    }, 0);
  }, [items]);

  const handleUpdateItem = (id: string, field: keyof DraftExpenseItem, value: string) => {
    setItems((prev) => prev.map((row) => (row.id === id ? { ...row, [field]: value } : row)));
  };

  const handleAddRow = () => {
    setItems((prev) => [...prev, createEmptyItem()]);
  };

  const handleRemoveRow = (id: string) => {
    setItems((prev) => (prev.length > 1 ? prev.filter((row) => row.id !== id) : prev));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError('Judul keperluan belanja wajib diisi.');
      return;
    }

    const validItems: KasExpenseItem[] = [];
    for (const row of items) {
      const name = row.itemName.trim();
      const qty = Number(row.qty);
      const unitPrice = Number(row.unitPrice);
      if (!name) {
        setError('Setiap baris barang harus memiliki Nama Barang yang Dibeli.');
        return;
      }
      if (!Number.isFinite(qty) || qty <= 0) {
        setError(`Jumlah (Qty) untuk "${name}" harus minimal 1.`);
        return;
      }
      if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
        setError(`Harga satuan untuk "${name}" harus lebih dari Rp 0.`);
        return;
      }
      validItems.push({
        id: `it_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        itemName: name,
        qty: Math.round(qty),
        unitPrice: Math.round(unitPrice),
      });
    }

    const finalTotal = validItems.reduce((sum, it) => sum + it.qty * it.unitPrice, 0);
    if (finalTotal > activeBalance) {
      setError(
        `Saldo kas aktif (${formatRupiah(activeBalance)}) tidak mencukupi untuk pengeluaran sebesar ${formatRupiah(finalTotal)}.`,
      );
      return;
    }

    onAddExpense({
      title: cleanTitle,
      vendor: vendor.trim() || 'Pembelian Langsung',
      items: validItems,
      totalAmount: finalTotal,
    });

    setTitle('');
    setVendor('');
    setItems([createEmptyItem()]);
    setSuccessMsg(
      `Pengeluaran "${cleanTitle}" (${validItems.length} item · ${formatRupiah(finalTotal)}) berhasil dicatat.`,
    );
  };

  return (
    <section
      id="form-uang-keluar"
      className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-[0_2px_12px_rgba(11,25,44,0.04)]"
    >
      <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0B192C]/8 text-[#0B192C]">
            <ArrowUpRight className="h-4 w-4" />
          </div>
          <div>
            <h2 className="font-display text-base font-semibold text-[#0B192C]">
              Uang Keluar &amp; Rincian Barang
            </h2>
            <p className="text-xs text-slate-500">
              Tambahkan beberapa barang sekaligus dalam satu nota belanja
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
            {error}
          </div>
        )}

        {successMsg && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>{successMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="expense-title" className="block text-xs font-medium text-slate-700 mb-1.5">
              Keperluan / Judul Belanja
            </label>
            <input
              id="expense-title"
              type="text"
              required
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Perlengkapan Kebersihan"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B192C] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="expense-vendor" className="block text-xs font-medium text-slate-700 mb-1.5">
              Nama Toko / Vendor (Opsional)
            </label>
            <input
              id="expense-vendor"
              type="text"
              maxLength={80}
              value={vendor}
              onChange={(e) => setVendor(e.target.value)}
              placeholder="Contoh: Toko Makmur"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B192C] focus:outline-none"
            />
          </div>
        </div>

        {/* Multi-Item List */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-700">
              Daftar Barang yang Dibeli ({items.length} item)
            </span>
            <button
              type="button"
              onClick={handleAddRow}
              className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-100 whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              Tambah Barang
            </button>
          </div>

          <div className="space-y-2.5 max-h-64 overflow-y-auto pr-0.5">
            {items.map((row, idx) => {
              const subtotal = (Number(row.qty) || 0) * (Number(row.unitPrice) || 0);
              return (
                <div
                  key={row.id}
                  className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-slate-500">
                      Barang #{idx + 1}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-[#0B192C] tabular-nums">
                        {formatRupiah(subtotal)}
                      </span>
                      {items.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveRow(row.id)}
                          aria-label={`Hapus barang ${idx + 1}`}
                          className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-12 gap-2">
                    <input
                      type="text"
                      required
                      maxLength={100}
                      value={row.itemName}
                      onChange={(e) => handleUpdateItem(row.id, 'itemName', e.target.value)}
                      placeholder="Nama barang yang dibeli"
                      aria-label={`Nama barang ${idx + 1}`}
                      className="col-span-12 sm:col-span-6 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#0B192C] focus:outline-none"
                    />
                    <input
                      type="number"
                      min="1"
                      required
                      value={row.qty}
                      onChange={(e) => handleUpdateItem(row.id, 'qty', e.target.value)}
                      placeholder="Qty"
                      aria-label={`Jumlah barang ${idx + 1}`}
                      className="col-span-4 sm:col-span-2 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs tabular-nums text-slate-900 focus:border-[#0B192C] focus:outline-none"
                    />
                    <input
                      type="number"
                      min="100"
                      step="100"
                      required
                      value={row.unitPrice}
                      onChange={(e) => handleUpdateItem(row.id, 'unitPrice', e.target.value)}
                      placeholder="Harga satuan"
                      aria-label={`Harga satuan barang ${idx + 1}`}
                      className="col-span-8 sm:col-span-4 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs tabular-nums text-slate-900 placeholder:text-slate-400 focus:border-[#0B192C] focus:outline-none"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Live Total & Timestamp */}
        <div className="rounded-xl bg-[#0B192C] px-4 py-3 text-white flex items-center justify-between">
          <div>
            <p className="text-[11px] text-slate-300">Total Pengeluaran Nota</p>
            <p className="text-[11px] text-slate-400 inline-flex items-center gap-1 mt-0.5">
              <Calendar className="h-3 w-3" />
              {formatFullIndonesianDate(new Date())}
            </p>
          </div>
          <p className="font-display text-lg font-bold tabular-nums text-emerald-400">
            {formatRupiah(totalAmount)}
          </p>
        </div>

        <button
          type="submit"
          className="w-full rounded-xl bg-[#0B192C] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#142B4A] whitespace-nowrap"
        >
          Catat Uang Keluar
        </button>
      </form>
    </section>
  );
}
