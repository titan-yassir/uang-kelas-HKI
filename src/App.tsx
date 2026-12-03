import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Calendar,
  Check,
  Clock,
  Copy,
  Eye,
  Landmark,
  RotateCcw,
  X,
} from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ExpenseFormCard } from './components/kas/ExpenseFormCard';
import { ExpenseHistory } from './components/kas/ExpenseHistory';
import { IncomeFormCard } from './components/kas/IncomeFormCard';
import { MemberTracker } from './components/kas/MemberTracker';
import { MonthlyComparisonChart } from './components/kas/MonthlyComparisonChart';
import { SummaryCards } from './components/kas/SummaryCards';
import { WaReportModal } from './components/kas/WaReportModal';
import {
  buildWhatsAppReport,
  createInitialKasState,
  formatFullIndonesianDate,
  formatIndonesianTime,
  loadKasState,
  saveKasState,
} from './lib/kasStorage';
import type {
  IncomeSourceType,
  KasAppState,
  KasExpenseEntry,
  KasExpenseItem,
  KasIncomeEntry,
} from './types/kas';

function KasKelasWorkspace() {
  const [kasState, setKasState] = useState<KasAppState>(() => loadKasState());
  const [now, setNow] = useState<Date>(() => new Date());
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const [waCopied, setWaCopied] = useState(false);
  const [showWaModal, setShowWaModal] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);

  // Live real-time clock (updated every second)
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Persist every state change to LocalStorage
  useEffect(() => {
    saveKasState(kasState);
  }, [kasState]);

  const {
    totalIncome,
    totalExpense,
    activeBalance,
    collectedFromMembers,
    targetTotal,
    paidMemberCount,
  } = useMemo(() => {
    const incomeSum = kasState.incomes.reduce((sum, item) => sum + item.amount, 0);
    const expenseSum = kasState.expenses.reduce((sum, item) => sum + item.totalAmount, 0);
    const memberSum = kasState.members.reduce((sum, m) => sum + m.paidAmount, 0);
    const paidCount = kasState.members.filter(
      (m) => m.paidAmount >= kasState.targetPerMember,
    ).length;

    return {
      totalIncome: incomeSum,
      totalExpense: expenseSum,
      activeBalance: incomeSum - expenseSum,
      collectedFromMembers: memberSum,
      targetTotal: kasState.members.length * kasState.targetPerMember,
      paidMemberCount: paidCount,
    };
  }, [kasState]);

  const waReportText = useMemo(
    () => buildWhatsAppReport(kasState, now),
    [kasState, now],
  );

  const handleUpdateTargetPerMember = (nextTarget: number) => {
    setKasState((prev) => ({
      ...prev,
      targetPerMember: nextTarget,
    }));
  };

  const handleAddIncome = (payload: {
    sourceType: IncomeSourceType;
    memberId?: string;
    title: string;
    note: string;
    amount: number;
  }) => {
    const txDate = new Date();
    const dateLabel = formatFullIndonesianDate(txDate);
    const newEntry: KasIncomeEntry = {
      id: `inc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      sourceType: payload.sourceType,
      memberId: payload.memberId,
      title: payload.title,
      note: payload.note,
      amount: payload.amount,
      dateLabel,
      isoDate: txDate.toISOString(),
    };

    setKasState((prev) => ({
      ...prev,
      incomes: [newEntry, ...prev.incomes],
      members:
        payload.sourceType === 'iuran' && payload.memberId
          ? prev.members.map((m) =>
              m.id === payload.memberId
                ? {
                    ...m,
                    paidAmount: m.paidAmount + payload.amount,
                    lastPaidDate: dateLabel,
                  }
                : m,
            )
          : prev.members,
    }));
  };

  const handleAddExpense = (payload: {
    title: string;
    vendor: string;
    items: KasExpenseItem[];
    totalAmount: number;
  }) => {
    const txDate = new Date();
    const newExpense: KasExpenseEntry = {
      id: `exp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      title: payload.title,
      vendor: payload.vendor,
      items: payload.items,
      totalAmount: payload.totalAmount,
      dateLabel: formatFullIndonesianDate(txDate),
      isoDate: txDate.toISOString(),
    };

    setKasState((prev) => ({
      ...prev,
      expenses: [newExpense, ...prev.expenses],
    }));
  };

  const handleDeleteExpense = (id: string) => {
    setKasState((prev) => ({
      ...prev,
      expenses: prev.expenses.filter((exp) => exp.id !== id),
    }));
  };

  const handleQuickPayMember = (memberId: string) => {
    setSelectedMemberId(memberId);
    const el = document.getElementById('form-uang-masuk');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleScrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleCopyWaReport = async () => {
    try {
      await navigator.clipboard.writeText(waReportText);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = waReportText;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      textarea.remove();
    }
    setWaCopied(true);
    window.setTimeout(() => setWaCopied(false), 2500);
  };

  const handleConfirmReset = () => {
    const fresh = createInitialKasState();
    setKasState(fresh);
    setSelectedMemberId(null);
    setShowResetModal(false);
  };

  const formattedDate = formatFullIndonesianDate(now);
  const formattedTime = formatIndonesianTime(now);

  return (
    <div className="min-h-screen bg-[#F5F7FA] text-slate-900 flex flex-col">
      {/* Modern Fintech Top Navigation & Live Indonesian Calendar Header */}
      <header className="sticky top-0 z-30 bg-[#0B192C] text-white border-b border-white/10 shadow-[0_4px_20px_rgba(11,25,44,0.12)]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            {/* Brand & Live Date/Time */}
            <div className="flex items-start sm:items-center gap-3.5 min-w-0">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-emerald-400">
                <Landmark className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h1 className="font-display text-lg sm:text-xl font-bold tracking-tight text-white truncate">
                  Kas Kelas Digital
                </h1>
                <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-300 tabular-nums">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                    <span>{formattedDate}</span>
                  </span>
                  <span className="text-slate-500 hidden sm:inline" aria-hidden="true">
                    ·
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono text-emerald-300">
                    <Clock className="h-3.5 w-3.5 shrink-0" />
                    <span>{formattedTime}</span>
                  </span>
                </div>
              </div>
            </div>

            {/* Quick Action Bar */}
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleScrollToSection('form-uang-masuk')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-xs font-medium text-white hover:bg-white/15 transition-colors whitespace-nowrap shrink-0"
              >
                <ArrowDownLeft className="h-3.5 w-3.5 text-emerald-400" />
                Uang Masuk
              </button>
              <button
                type="button"
                onClick={() => handleScrollToSection('form-uang-keluar')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-xs font-medium text-white hover:bg-white/15 transition-colors whitespace-nowrap shrink-0"
              >
                <ArrowUpRight className="h-3.5 w-3.5 text-slate-300" />
                Uang Keluar
              </button>

              <div className="inline-flex items-center rounded-xl bg-emerald-600 p-0.5 shadow-sm">
                <button
                  type="button"
                  onClick={handleCopyWaReport}
                  className="inline-flex items-center gap-1.5 rounded-[10px] px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 transition-colors whitespace-nowrap shrink-0"
                >
                  {waCopied ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {waCopied ? 'Tersalin!' : 'Salin Laporan WA'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowWaModal(true)}
                  title="Pratinjau Laporan WA"
                  aria-label="Pratinjau Laporan WhatsApp"
                  className="rounded-[10px] px-2 py-1.5 text-emerald-100 hover:bg-emerald-500 hover:text-white transition-colors shrink-0"
                >
                  <Eye className="h-3.5 w-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => setShowResetModal(true)}
                title="Kembalikan data contoh awal"
                aria-label="Reset data kas kelas"
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 px-2.5 py-2 text-xs font-medium text-slate-300 hover:bg-white/10 hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Reset</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Dashboard Content */}
      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {/* 4 Summary Cards */}
        <SummaryCards
          activeBalance={activeBalance}
          totalIncome={totalIncome}
          totalExpense={totalExpense}
          incomeCount={kasState.incomes.length}
          expenseCount={kasState.expenses.length}
          collectedFromMembers={collectedFromMembers}
          targetTotal={targetTotal}
          targetPerMember={kasState.targetPerMember}
          paidMemberCount={paidMemberCount}
          totalMembers={kasState.members.length}
          onUpdateTargetPerMember={handleUpdateTargetPerMember}
        />

        {/* Input Forms: Pemasukan & Pengeluaran Multi-Barang */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5">
            <IncomeFormCard
              members={kasState.members}
              targetPerMember={kasState.targetPerMember}
              selectedMemberId={selectedMemberId}
              onClearSelectedMember={() => setSelectedMemberId(null)}
              onAddIncome={handleAddIncome}
            />
          </div>
          <div className="lg:col-span-7">
            <ExpenseFormCard
              activeBalance={activeBalance}
              onAddExpense={handleAddExpense}
            />
          </div>
        </div>

        {/* Monthly Income vs Expense Bar Chart */}
        <MonthlyComparisonChart
          incomes={kasState.incomes}
          expenses={kasState.expenses}
        />

        {/* 15-Member Payer Tracker */}
        <MemberTracker
          members={kasState.members}
          targetPerMember={kasState.targetPerMember}
          onQuickPayMember={handleQuickPayMember}
        />

        {/* Itemized Expense & Income History */}
        <ExpenseHistory
          expenses={kasState.expenses}
          incomes={kasState.incomes}
          onDeleteExpense={handleDeleteExpense}
        />
      </main>

      <footer className="border-t border-slate-200/80 bg-white/80 py-4 px-4 sm:px-6 lg:px-8 text-center text-xs text-slate-500">
        Kas Kelas Digital · Data tersimpan otomatis di perangkat Anda.
      </footer>

      {/* WhatsApp Report Preview Modal */}
      {showWaModal && (
        <WaReportModal
          reportText={waReportText}
          onClose={() => setShowWaModal(false)}
        />
      )}

      {/* Custom Reset Confirmation Modal */}
      {showResetModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-modal-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <h2 id="reset-modal-title" className="font-display text-base font-semibold text-[#0B192C]">
                Reset Data Kas Kelas?
              </h2>
              <button
                type="button"
                onClick={() => setShowResetModal(false)}
                aria-label="Tutup konfirmasi reset"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-6 space-y-5">
              <p className="text-sm text-slate-600 leading-relaxed">
                Tindakan ini akan mengembalikan seluruh catatan pemasukan, pengeluaran barang, dan status pembayaran 15 anggota ke data contoh awal.
              </p>
              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowResetModal(false)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleConfirmReset}
                  className="rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 whitespace-nowrap"
                >
                  Ya, Reset Data
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <KasKelasWorkspace />
    </ErrorBoundary>
  );
}
