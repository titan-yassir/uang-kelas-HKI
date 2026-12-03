import { useState, type FormEvent } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  Pencil,
  Target,
  Wallet,
} from 'lucide-react';
import { formatRupiah } from '../../lib/kasStorage';

interface SummaryCardsProps {
  activeBalance: number;
  totalIncome: number;
  totalExpense: number;
  incomeCount: number;
  expenseCount: number;
  collectedFromMembers: number;
  targetTotal: number;
  targetPerMember: number;
  paidMemberCount: number;
  totalMembers: number;
  onUpdateTargetPerMember: (nextTarget: number) => void;
}

export function SummaryCards({
  activeBalance,
  totalIncome,
  totalExpense,
  incomeCount,
  expenseCount,
  collectedFromMembers,
  targetTotal,
  targetPerMember,
  paidMemberCount,
  totalMembers,
  onUpdateTargetPerMember,
}: SummaryCardsProps) {
  const [editingTarget, setEditingTarget] = useState(false);
  const [targetInput, setTargetInput] = useState(String(targetPerMember));

  const progressPercent =
    targetTotal > 0 ? Math.min(100, Math.round((collectedFromMembers / targetTotal) * 1000) / 10) : 0;

  const handleSaveTarget = (e: FormEvent) => {
    e.preventDefault();
    const parsed = Number(targetInput);
    if (Number.isFinite(parsed) && parsed >= 1000) {
      onUpdateTargetPerMember(Math.round(parsed));
    }
    setEditingTarget(false);
  };

  return (
    <section
      aria-label="Ringkasan Keuangan Kas Kelas"
      className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 lg:gap-5"
    >
      {/* 1. Total Saldo Kas Aktif */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-[0_2px_12px_rgba(11,25,44,0.04)] flex flex-col justify-between">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-slate-500">Total Saldo Kas Aktif</p>
            <p className="mt-2 font-display text-2xl font-bold tracking-tight text-[#0B192C] tabular-nums">
              {formatRupiah(activeBalance)}
            </p>
          </div>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0B192C] text-emerald-400">
            <Wallet className="h-5 w-5" />
          </div>
        </div>
        <p className="mt-4 text-xs text-slate-500 flex items-center gap-1.5">
          <span className="font-medium text-emerald-700">Dana siap pakai</span>
          <span aria-hidden="true">·</span>
          <span>Selisih masuk &amp; keluar</span>
        </p>
      </div>

      {/* 2. Total Uang Masuk */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-[0_2px_12px_rgba(11,25,44,0.04)] flex flex-col justify-between">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-slate-500">Total Uang Masuk</p>
            <p className="mt-2 font-display text-2xl font-bold tracking-tight text-emerald-700 tabular-nums">
              {formatRupiah(totalIncome)}
            </p>
          </div>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <ArrowDownLeft className="h-5 w-5" />
          </div>
        </div>
        <p className="mt-4 text-xs text-slate-500 tabular-nums">
          <span className="font-medium text-emerald-700">{incomeCount} transaksi</span>
          <span className="mx-1.5" aria-hidden="true">·</span>
          <span>Iuran &amp; sumber lainnya</span>
        </p>
      </div>

      {/* 3. Total Uang Keluar */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-[0_2px_12px_rgba(11,25,44,0.04)] flex flex-col justify-between">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-slate-500">Total Uang Keluar</p>
            <p className="mt-2 font-display text-2xl font-bold tracking-tight text-[#0B192C] tabular-nums">
              {formatRupiah(totalExpense)}
            </p>
          </div>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-[#0B192C]">
            <ArrowUpRight className="h-5 w-5" />
          </div>
        </div>
        <p className="mt-4 text-xs text-slate-500 tabular-nums">
          <span className="font-medium text-slate-700">{expenseCount} nota belanja</span>
          <span className="mx-1.5" aria-hidden="true">·</span>
          <span>Tercatat dengan rincian</span>
        </p>
      </div>

      {/* 4. Total Pembayaran Terkumpul & Progress Target Kelas */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-[0_2px_12px_rgba(11,25,44,0.04)] flex flex-col justify-between">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <p className="text-xs font-medium text-slate-500 truncate">Pembayaran Terkumpul</p>
              <button
                type="button"
                onClick={() => {
                  setTargetInput(String(targetPerMember));
                  setEditingTarget((prev) => !prev);
                }}
                title="Ubah target iuran per anggota"
                aria-label="Ubah target iuran per anggota"
                className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-[#0B192C]"
              >
                <Pencil className="h-3 w-3" />
              </button>
            </div>
            <p className="mt-2 font-display text-2xl font-bold tracking-tight text-[#0B192C] tabular-nums">
              {formatRupiah(collectedFromMembers)}
            </p>
          </div>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
            <Target className="h-5 w-5" />
          </div>
        </div>

        {editingTarget ? (
          <form onSubmit={handleSaveTarget} className="mt-3 flex items-center gap-2">
            <input
              type="number"
              min="1000"
              step="1000"
              value={targetInput}
              onChange={(e) => setTargetInput(e.target.value)}
              aria-label="Target per anggota"
              className="w-full rounded-lg border border-slate-200 px-2.5 py-1 text-xs tabular-nums text-slate-900 focus:border-emerald-600 focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Simpan target"
              className="rounded-lg bg-emerald-600 p-1.5 text-white hover:bg-emerald-700"
            >
              <Check className="h-3.5 w-3.5" />
            </button>
          </form>
        ) : (
          <div className="mt-3.5">
            <div className="flex items-center justify-between text-xs mb-1.5 tabular-nums">
              <span className="font-medium text-emerald-700">{progressPercent}% tercapai</span>
              <span className="text-slate-500">
                {paidMemberCount}/{totalMembers} Lunas · Target {formatRupiah(targetTotal)}
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
