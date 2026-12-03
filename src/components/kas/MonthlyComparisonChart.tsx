import { useMemo, useState } from 'react';
import { BarChart3 } from 'lucide-react';
import { formatRupiah } from '../../lib/kasStorage';
import type { KasExpenseEntry, KasIncomeEntry } from '../../types/kas';

interface MonthlyComparisonChartProps {
  incomes: KasIncomeEntry[];
  expenses: KasExpenseEntry[];
}

interface MonthBucket {
  key: string;
  shortLabel: string;
  fullLabel: string;
  income: number;
  expense: number;
}

export function MonthlyComparisonChart({ incomes, expenses }: MonthlyComparisonChartProps) {
  const [hoveredMonth, setHoveredMonth] = useState<string | null>(null);

  const buckets = useMemo<MonthBucket[]>(() => {
    const map = new Map<string, { income: number; expense: number; date: Date }>();

    const allDates = [
      ...incomes.map((i) => new Date(i.isoDate)),
      ...expenses.map((e) => new Date(e.isoDate)),
    ].filter((d) => !Number.isNaN(d.getTime()));

    const anchor = allDates.length
      ? new Date(Math.max(...allDates.map((d) => d.getTime())))
      : new Date();

    // Build 6-month sliding window ending at anchor month
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(anchor.getFullYear(), anchor.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      map.set(key, { income: 0, expense: 0, date: d });
    }

    for (const inc of incomes) {
      const d = new Date(inc.isoDate);
      if (Number.isNaN(d.getTime())) continue;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const existing = map.get(key);
      if (existing) existing.income += inc.amount;
    }

    for (const exp of expenses) {
      const d = new Date(exp.isoDate);
      if (Number.isNaN(d.getTime())) continue;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const existing = map.get(key);
      if (existing) existing.expense += exp.totalAmount;
    }

    return Array.from(map.entries()).map(([key, val]) => ({
      key,
      shortLabel: new Intl.DateTimeFormat('id-ID', { month: 'short' }).format(val.date),
      fullLabel: new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(val.date),
      income: val.income,
      expense: val.expense,
    }));
  }, [incomes, expenses]);

  const maxValue = useMemo(() => {
    const highest = Math.max(
      ...buckets.flatMap((b) => [b.income, b.expense]),
      100_000,
    );
    return Math.ceil(highest / 100_000) * 100_000;
  }, [buckets]);

  const activeBucket = buckets.find((b) => b.key === hoveredMonth) || buckets[buckets.length - 1];

  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-[0_2px_12px_rgba(11,25,44,0.04)]">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0B192C]/6 text-[#0B192C]">
            <BarChart3 className="h-4 w-4" />
          </div>
          <div>
            <h2 className="font-display text-base font-semibold text-[#0B192C]">
              Perbandingan Uang Masuk vs Uang Keluar
            </h2>
            <p className="text-xs text-slate-500">
              Rekap arus kas bulanan (6 bulan terakhir)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-5 text-xs">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-xs bg-emerald-600" aria-hidden="true" />
            <span className="font-medium text-slate-700">Uang Masuk</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-xs bg-[#0B192C]" aria-hidden="true" />
            <span className="font-medium text-slate-700">Uang Keluar</span>
          </div>
        </div>
      </div>

      {/* Selected / Hovered Month Readout */}
      {activeBucket && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 px-4 py-2.5 text-xs">
          <span className="font-semibold text-[#0B192C]">{activeBucket.fullLabel}</span>
          <div className="flex flex-wrap items-center gap-4 tabular-nums">
            <span className="text-emerald-700 font-medium">
              Masuk: {formatRupiah(activeBucket.income)}
            </span>
            <span className="text-slate-400" aria-hidden="true">·</span>
            <span className="text-[#0B192C] font-medium">
              Keluar: {formatRupiah(activeBucket.expense)}
            </span>
            <span className="text-slate-400" aria-hidden="true">·</span>
            <span className="font-semibold text-slate-700">
              Selisih: {formatRupiah(activeBucket.income - activeBucket.expense)}
            </span>
          </div>
        </div>
      )}

      {/* Bar Chart Area */}
      <div className="mt-6 relative">
        {/* Horizontal guide lines */}
        <div className="grid grid-cols-6 gap-2 sm:gap-5 items-end h-52 pt-4">
          {buckets.map((bucket) => {
            const incomePct = bucket.income > 0 ? Math.max(4, Math.round((bucket.income / maxValue) * 100)) : 0;
            const expensePct = bucket.expense > 0 ? Math.max(4, Math.round((bucket.expense / maxValue) * 100)) : 0;
            const isHovered = hoveredMonth === bucket.key;

            return (
              <div
                key={bucket.key}
                onMouseEnter={() => setHoveredMonth(bucket.key)}
                onMouseLeave={() => setHoveredMonth(null)}
                className={`flex flex-col items-center h-full justify-end rounded-xl px-1.5 py-2 transition-colors ${
                  isHovered ? 'bg-slate-50' : ''
                }`}
              >
                <div className="w-full flex-1 flex items-end justify-center gap-1.5 sm:gap-2 border-b border-slate-200 pb-1">
                  {/* Income Bar */}
                  <div className="w-3.5 sm:w-5 h-full flex items-end">
                    <div
                      title={`Masuk ${bucket.fullLabel}: ${formatRupiah(bucket.income)}`}
                      className="w-full rounded-t-md bg-emerald-600 transition-all duration-300"
                      style={{ height: `${incomePct}%` }}
                    />
                  </div>
                  {/* Expense Bar */}
                  <div className="w-3.5 sm:w-5 h-full flex items-end">
                    <div
                      title={`Keluar ${bucket.fullLabel}: ${formatRupiah(bucket.expense)}`}
                      className="w-full rounded-t-md bg-[#0B192C] transition-all duration-300"
                      style={{ height: `${expensePct}%` }}
                    />
                  </div>
                </div>
                <span className="mt-2 text-xs font-medium text-slate-600">{bucket.shortLabel}</span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
