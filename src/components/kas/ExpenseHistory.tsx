import { useState } from 'react';
import {
  ArrowDownLeft,
  ChevronDown,
  ChevronUp,
  Receipt,
  Trash2,
} from 'lucide-react';
import { formatRupiah } from '../../lib/kasStorage';
import type { KasExpenseEntry, KasIncomeEntry } from '../../types/kas';

interface ExpenseHistoryProps {
  expenses: KasExpenseEntry[];
  incomes: KasIncomeEntry[];
  onDeleteExpense: (id: string) => void;
}

export function ExpenseHistory({
  expenses,
  incomes,
  onDeleteExpense,
}: ExpenseHistoryProps) {
  const [activeTab, setActiveTab] = useState<'expenses' | 'incomes'>('expenses');
  const [expandedId, setExpandedId] = useState<string | null>(expenses[0]?.id || null);

  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_12px_rgba(11,25,44,0.04)] overflow-hidden">
      <div className="p-5 sm:p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <Receipt className="h-4 w-4" />
          </div>
          <div>
            <h2 className="font-display text-base font-semibold text-[#0B192C]">
              Riwayat Belanja &amp; Arus Kas
            </h2>
            <p className="text-xs text-slate-500">
              Rincian barang yang dibeli beserta tanggal transaksi lengkap
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'expenses'}
            onClick={() => setActiveTab('expenses')}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              activeTab === 'expenses'
                ? 'bg-white text-[#0B192C] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Riwayat Belanja ({expenses.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'incomes'}
            onClick={() => setActiveTab('incomes')}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              activeTab === 'incomes'
                ? 'bg-white text-[#0B192C] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Riwayat Pemasukan ({incomes.length})
          </button>
        </div>
      </div>

      {activeTab === 'expenses' ? (
        expenses.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-slate-500">
            Belum ada catatan pengeluaran belanja.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {expenses.map((exp) => {
              const isExpanded = expandedId === exp.id;
              return (
                <div key={exp.id} className="p-5 sm:px-6 transition-colors hover:bg-slate-50/40">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : exp.id)}
                        className="text-left group"
                      >
                        <h3 className="font-display text-sm font-semibold text-[#0B192C] group-hover:text-emerald-700 transition-colors">
                          {exp.title}
                        </h3>
                        <p className="mt-1 text-xs text-slate-500 flex flex-wrap items-center gap-2">
                          <span>{exp.vendor}</span>
                          <span aria-hidden="true">·</span>
                          <span>{exp.dateLabel}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums font-medium text-slate-700">
                            {exp.items.length} jenis barang
                          </span>
                        </p>
                      </button>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                      <span className="font-display text-base font-bold text-[#0B192C] tabular-nums">
                        -{formatRupiah(exp.totalAmount)}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setExpandedId(isExpanded ? null : exp.id)}
                          aria-label={isExpanded ? 'Tutup rincian barang' : 'Lihat rincian barang'}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                        >
                          Rincian
                          {isExpanded ? (
                            <ChevronUp className="h-3.5 w-3.5" />
                          ) : (
                            <ChevronDown className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteExpense(exp.id)}
                          title="Hapus catatan belanja"
                          aria-label={`Hapus ${exp.title}`}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200/80 bg-slate-50/70">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-slate-200/80 text-slate-500">
                            <th className="py-2.5 pl-4 pr-3 font-medium">Nama Barang yang Dibeli</th>
                            <th className="py-2.5 px-3 text-right font-medium">Qty</th>
                            <th className="py-2.5 px-3 text-right font-medium">Harga Satuan</th>
                            <th className="py-2.5 pl-3 pr-4 text-right font-medium">Subtotal</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200/60">
                          {exp.items.map((item) => (
                            <tr key={item.id}>
                              <td className="py-2.5 pl-4 pr-3 font-medium text-slate-800">
                                {item.itemName}
                              </td>
                              <td className="py-2.5 px-3 text-right tabular-nums text-slate-600">
                                {item.qty}
                              </td>
                              <td className="py-2.5 px-3 text-right tabular-nums text-slate-600">
                                {formatRupiah(item.unitPrice)}
                              </td>
                              <td className="py-2.5 pl-3 pr-4 text-right tabular-nums font-semibold text-[#0B192C]">
                                {formatRupiah(item.qty * item.unitPrice)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )
      ) : incomes.length === 0 ? (
        <div className="px-6 py-12 text-center text-sm text-slate-500">
          Belum ada catatan pemasukan.
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {incomes.map((inc) => (
            <div key={inc.id} className="px-5 sm:px-6 py-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <ArrowDownLeft className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#0B192C] truncate">{inc.title}</p>
                  <p className="text-xs text-slate-500 truncate mt-0.5">
                    {inc.dateLabel} · {inc.note}
                  </p>
                </div>
              </div>
              <span className="font-display text-sm sm:text-base font-bold text-emerald-700 tabular-nums shrink-0">
                +{formatRupiah(inc.amount)}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
