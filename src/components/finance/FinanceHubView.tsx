import { useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Bell,
  Car,
  Check,
  ChevronLeft,
  Coffee,
  Delete,
  Download,
  Eye,
  EyeOff,
  Flag,
  Lock,
  Plus,
  Receipt,
  Send,
  ShoppingBag,
  ShoppingCart,
  SlidersHorizontal,
  Snowflake,
  Split,
  TrendingDown,
  TrendingUp,
  Unlock,
  Wifi,
  Zap,
} from 'lucide-react';
import {
  addFinanceContact,
  createFinanceCard,
  formatCurrency,
  formatRelativeTime,
  getFinanceCategoryLabel,
  reportFinanceTransaction,
  sendOrPayMoney,
  toggleFreezeCard,
  topUpAccount,
  updateCardMonthlyLimit,
} from '../../lib/financeService';
import type {
  FinanceAccountRecord,
  FinanceCategory,
  FinanceContactRecord,
  FinanceSubView,
  FinanceTransactionRecord,
} from '../../types/finance';
import {
  AddCardModal,
  AddContactModal,
  CardLimitModal,
  PayBillModal,
  TopUpModal,
} from './FinanceModals';

interface FinanceHubViewProps {
  user: User;
  userName: string;
  accounts: FinanceAccountRecord[];
  transactions: FinanceTransactionRecord[];
  contacts: FinanceContactRecord[];
  loading: boolean;
}

function TransactionIcon({ category }: { category: FinanceCategory }) {
  switch (category) {
    case 'groceries':
      return <ShoppingCart className="h-4 w-4 text-[#113826]" />;
    case 'shopping':
      return <ShoppingBag className="h-4 w-4 text-[#113826]" />;
    case 'dining':
      return <Coffee className="h-4 w-4 text-[#113826]" />;
    case 'bills':
      return <Receipt className="h-4 w-4 text-[#113826]" />;
    case 'transport':
      return <Car className="h-4 w-4 text-[#113826]" />;
    case 'topup':
      return <ArrowDownLeft className="h-4 w-4 text-emerald-700" />;
    case 'transfer':
      return <ArrowUpRight className="h-4 w-4 text-[#113826]" />;
  }
}

const INSIGHT_COLORS: Record<string, string> = {
  groceries: '#113826',
  shopping: '#ECC055',
  dining: '#C97B59',
  bills: '#7CA588',
  transport: '#4E7A5D',
};

export function FinanceHubView({
  user,
  userName,
  accounts,
  transactions,
  contacts,
  loading,
}: FinanceHubViewProps) {
  const [subView, setSubView] = useState<FinanceSubView>('home');
  const [selectedTransaction, setSelectedTransaction] = useState<FinanceTransactionRecord | null>(
    null,
  );
  const [showAllActivity, setShowAllActivity] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  // Cards view state
  const [cardTab, setCardTab] = useState<'virtual' | 'physical'>('virtual');
  const [selectedCardId, setSelectedCardId] = useState<string>('');
  const [revealCardDetails, setRevealCardDetails] = useState(false);
  const [showPinDialog, setShowPinDialog] = useState(false);

  // Insights view state
  const [insightPeriod, setInsightPeriod] = useState<'month' | 'all'>('month');

  // Send Money view state
  const [selectedContactId, setSelectedContactId] = useState<string>('');
  const [sendAccountId, setSendAccountId] = useState<string>('');
  const [sendAmountStr, setSendAmountStr] = useState('240');
  const [sendNote, setSendNote] = useState('');
  const [sendStep, setSendStep] = useState<'input' | 'review'>('input');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);

  // Receipt split state
  const [splitWays, setSplitWays] = useState<number | null>(null);

  // Modals
  const [showTopUpModal, setShowTopUpModal] = useState(false);
  const [showPayModal, setShowPayModal] = useState(false);
  const [showRequestBanner, setShowRequestBanner] = useState(false);
  const [showAddCardModal, setShowAddCardModal] = useState(false);
  const [showLimitModal, setShowLimitModal] = useState(false);
  const [showAddContactModal, setShowAddContactModal] = useState(false);

  const primaryAccount = accounts[0] || null;
  const totalBalance = useMemo(
    () => accounts.reduce((sum, acc) => sum + (acc.balance || 0), 0),
    [accounts],
  );

  // Cards matching selected tab
  const filteredCards = useMemo(
    () => accounts.filter((a) => a.cardType === cardTab),
    [accounts, cardTab],
  );
  const activeCard =
    filteredCards.find((a) => a.id === selectedCardId) || filteredCards[0] || primaryAccount;

  const activeCardTransactions = useMemo(() => {
    if (!activeCard) return [];
    return transactions.filter((t) => t.accountId === activeCard.id);
  }, [transactions, activeCard]);

  const activeCardMonthlySpend = useMemo(
    () =>
      activeCardTransactions
        .filter((t) => t.direction === 'debit')
        .reduce((sum, t) => sum + t.amount, 0),
    [activeCardTransactions],
  );

  // Weekly Spending Chart (Mon–Sun)
  const weeklyBars = useMemo(() => {
    const labels = ['S', 'S', 'R', 'K', 'J', 'S', 'M'];
    const fullNames = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
    const totals = [0, 0, 0, 0, 0, 0, 0];

    for (const tx of transactions) {
      if (tx.direction !== 'debit') continue;
      const dayIdx = (new Date(tx.occurredAt).getDay() + 6) % 7; // Mon=0 .. Sun=6
      totals[dayIdx] += tx.amount;
    }

    const max = Math.max(...totals, 1);
    const peakIndex = totals.indexOf(Math.max(...totals));

    return labels.map((label, idx) => ({
      label,
      fullName: fullNames[idx],
      amount: Math.round(totals[idx] * 100) / 100,
      heightPercent: Math.max(14, Math.round((totals[idx] / max) * 100)),
      isPeak: totals[idx] > 0 && idx === peakIndex,
    }));
  }, [transactions]);

  const totalMonthlySpend = useMemo(
    () =>
      transactions
        .filter((t) => t.direction === 'debit')
        .reduce((sum, t) => sum + t.amount, 0),
    [transactions],
  );

  const peakDayName = weeklyBars.find((b) => b.isPeak)?.fullName || 'Jumat';

  // Insights category breakdown
  const categoryInsights = useMemo(() => {
    const categories: FinanceCategory[] = ['groceries', 'shopping', 'dining', 'bills', 'transport'];
    const now = Date.now();
    const cutoff = insightPeriod === 'month' ? now - 30 * 24 * 60 * 60 * 1000 : 0;

    const relevant = transactions.filter(
      (t) =>
        t.direction === 'debit' &&
        t.occurredAt >= cutoff &&
        categories.includes(t.category),
    );

    const total = relevant.reduce((sum, t) => sum + t.amount, 0);

    const rows = categories
      .map((cat) => {
        const list = relevant.filter((t) => t.category === cat);
        const amount = list.reduce((sum, t) => sum + t.amount, 0);
        const percent = total > 0 ? Math.round((amount / total) * 100) : 0;
        return {
          category: cat,
          label: getFinanceCategoryLabel(cat),
          count: list.length,
          amount,
          percent,
          color: INSIGHT_COLORS[cat],
        };
      })
      .filter((r) => r.count > 0 || total === 0)
      .sort((a, b) => b.amount - a.amount);

    // Build SVG stroke-dasharray offsets
    const radius = 44;
    const circumference = 2 * Math.PI * radius;
    let cumulative = 0;
    const segments = rows.map((row) => {
      const length = total > 0 ? (row.amount / total) * circumference : 0;
      const offset = cumulative;
      cumulative += length;
      return { ...row, length, offset, circumference, radius };
    });

    return { total, rows, segments };
  }, [transactions, insightPeriod]);

  // Send money recipient & account
  const activeContact =
    contacts.find((c) => c.id === selectedContactId) || contacts[0] || null;
  const activeSendAccount =
    accounts.find((a) => a.id === sendAccountId) || primaryAccount;

  const parsedSendAmount = Number(sendAmountStr) || 0;

  const handleKeypadPress = (key: string) => {
    setSendError(null);
    if (key === 'back') {
      setSendAmountStr((prev) => (prev.length <= 1 ? '0' : prev.slice(0, -1)));
      return;
    }
    if (key === '.') {
      setSendAmountStr((prev) => (prev.includes('.') ? prev : `${prev}.`));
      return;
    }
    setSendAmountStr((prev) => {
      if (prev === '0') return key;
      const parts = prev.split('.');
      if (parts[1] && parts[1].length >= 2) return prev;
      if (prev.length >= 9) return prev;
      return `${prev}${key}`;
    });
  };

  const handleExecuteTransfer = async () => {
    if (!activeSendAccount || !activeContact) return;
    setSending(true);
    setSendError(null);
    try {
      const tx = await sendOrPayMoney(
        user.uid,
        activeSendAccount.id,
        activeContact.name,
        'transfer',
        parsedSendAmount,
        sendNote || 'Transfer instan',
        activeContact.handle,
      );
      setSendStep('input');
      setSendNote('');
      setSelectedTransaction(tx);
      setSubView('receipt');
    } catch (err) {
      setSendError(err instanceof Error ? err.message : 'Transfer gagal diproses.');
      setSendStep('input');
    } finally {
      setSending(false);
    }
  };

  const openReceipt = (tx: FinanceTransactionRecord) => {
    setSelectedTransaction(tx);
    setSplitWays(null);
    setSubView('receipt');
  };

  const handleDownloadReceipt = (tx: FinanceTransactionRecord) => {
    const lines = [
      'FINORA FINANCE · BUKTI TRANSAKSI RESMI',
      '========================================',
      `Merchant / Penerima : ${tx.title}`,
      `Kategori            : ${getFinanceCategoryLabel(tx.category)}`,
      `Nominal             : ${tx.direction === 'debit' ? '-' : '+'}${formatCurrency(tx.amount)}`,
      `Status              : ${tx.status === 'completed' ? 'Selesai' : 'Dilaporkan'}`,
      `Referensi           : ${tx.reference}`,
      `Waktu               : ${new Date(tx.occurredAt).toLocaleString('id-ID')}`,
      `Catatan             : ${tx.note || '-'}`,
      `Lokasi              : ${tx.location || '-'}`,
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Struk-${tx.reference}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  if (loading && accounts.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-[#FAF8F4] p-8 text-center">
        <p className="text-sm text-[#5E6D64]">Menyiapkan modul Finora Finance Anda...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Finora Sub-Navigation Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#113826]/10 bg-[#FAF8F4] px-5 py-3.5">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#113826] text-[#ECC055] font-display font-bold text-sm">
            F
          </div>
          <div>
            <p className="font-display text-sm font-semibold text-[#17251E]">Finora Finance</p>
            <p className="text-xs text-[#5E6D64]">Ringkasan saldo, kartu, wawasan &amp; transfer instan</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-xl bg-[#EFECE3] p-1" role="tablist">
          {(
            [
              { id: 'home', label: 'Beranda' },
              { id: 'cards', label: 'Kartu Saya' },
              { id: 'insights', label: 'Wawasan' },
              { id: 'send', label: 'Kirim Uang' },
            ] as const
          ).map((tab) => {
            const active = subView === tab.id || (subView === 'receipt' && tab.id === 'home');
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setSubView(tab.id);
                  setSendStep('input');
                }}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#113826] text-white'
                    : 'text-[#5E6D64] hover:text-[#17251E]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* VIEW 1: BERANDA KEUANGAN (HOME) */}
      {subView === 'home' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Main Finora Column */}
          <div className="lg:col-span-7 space-y-5 rounded-2xl border border-[#113826]/10 bg-[#FAF8F4] p-5 sm:p-6">
            {/* Greeting Header */}
            <div className="flex items-center justify-between gap-4 relative">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#113826] text-xs font-semibold text-white">
                  {userName.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <p className="text-[11px] font-medium tracking-wider text-[#5E6D64]">
                    SELAMAT DATANG KEMBALI
                  </p>
                  <p className="font-display text-base font-semibold text-[#17251E]">{userName}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowNotifications((p) => !p)}
                aria-label="Notifikasi Keuangan"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200/80 bg-white text-[#17251E] hover:bg-slate-50"
              >
                <Bell className="h-4 w-4" />
              </button>

              {showNotifications && (
                <div className="absolute right-0 top-12 z-20 w-72 rounded-xl border border-slate-200 bg-white p-4 shadow-lg">
                  <p className="text-xs font-semibold text-[#17251E] mb-2">Aktivitas Terkini</p>
                  <div className="space-y-2 text-xs text-[#5E6D64]">
                    {transactions.slice(0, 3).map((tx) => (
                      <div key={tx.id} className="flex items-center justify-between gap-2 border-b border-slate-100 pb-1.5 last:border-0">
                        <span className="truncate text-[#17251E]">{tx.title}</span>
                        <span className="tabular-nums font-medium">
                          {tx.direction === 'debit' ? '-' : '+'}
                          {formatCurrency(tx.amount)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Total Balance Card (Deep Emerald & Gold) */}
            <div className="rounded-2xl bg-gradient-to-br from-[#113826] via-[#15422D] to-[#1D563B] p-6 text-white">
              <div className="flex items-center justify-between gap-3">
                <span className="text-[11px] font-medium tracking-wider text-emerald-100/80">
                  TOTAL SALDO
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#245A40] px-2.5 py-1 text-[11px] font-medium text-[#ECC055]">
                  <TrendingUp className="h-3 w-3" />
                  +2.4% minggu ini
                </span>
              </div>

              <p className="mt-3 font-display text-3xl sm:text-4xl font-semibold tracking-tight tabular-nums">
                {formatCurrency(totalBalance)}
              </p>

              <div className="mt-2 flex items-center justify-between text-xs text-emerald-100/80">
                <span className="tabular-nums">
                  •••• {primaryAccount?.last4 || '4921'} · Akun Utama
                </span>
                <span className="rounded-md bg-white/10 px-2 py-0.5 text-[11px] font-medium text-white">
                  USD
                </span>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setShowTopUpModal(true)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#ECC055] px-4 py-2.5 text-sm font-semibold text-[#17251E] transition-colors hover:bg-[#e2b444] whitespace-nowrap"
                >
                  <Plus className="h-4 w-4" />
                  Top up
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSendStep('input');
                    setSubView('send');
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#245A40] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#2c6b4d] whitespace-nowrap"
                >
                  <ArrowUpRight className="h-4 w-4" />
                  Kirim
                </button>
              </div>
            </div>

            {/* 4 Quick Actions */}
            <div className="grid grid-cols-4 gap-3">
              <button
                type="button"
                onClick={() => {
                  setSendStep('input');
                  setSubView('send');
                }}
                className="flex flex-col items-center gap-2 group"
              >
                <span className="flex h-12 w-full items-center justify-center rounded-2xl border border-slate-200/80 bg-white text-[#17251E] transition-colors group-hover:bg-slate-50">
                  <ArrowUpRight className="h-4 w-4" />
                </span>
                <span className="text-xs font-medium text-[#17251E]">Kirim</span>
              </button>

              <button
                type="button"
                onClick={() => setShowRequestBanner((p) => !p)}
                className="flex flex-col items-center gap-2 group"
              >
                <span className="flex h-12 w-full items-center justify-center rounded-2xl border border-slate-200/80 bg-white text-[#17251E] transition-colors group-hover:bg-slate-50">
                  <ArrowDownLeft className="h-4 w-4" />
                </span>
                <span className="text-xs font-medium text-[#17251E]">Minta</span>
              </button>

              <button
                type="button"
                onClick={() => setShowPayModal(true)}
                className="flex flex-col items-center gap-2 group"
              >
                <span className="flex h-12 w-full items-center justify-center rounded-2xl bg-[#ECC055] text-[#17251E] transition-colors group-hover:bg-[#e2b444]">
                  <Zap className="h-4 w-4" />
                </span>
                <span className="text-xs font-medium text-[#17251E]">Bayar</span>
              </button>

              <button
                type="button"
                onClick={() => setShowTopUpModal(true)}
                className="flex flex-col items-center gap-2 group"
              >
                <span className="flex h-12 w-full items-center justify-center rounded-2xl border border-slate-200/80 bg-white text-[#17251E] transition-colors group-hover:bg-slate-50">
                  <Plus className="h-4 w-4" />
                </span>
                <span className="text-xs font-medium text-[#17251E]">Top Up</span>
              </button>
            </div>

            {showRequestBanner && (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-[#113826]/15 bg-[#E7F0E9] px-4 py-3 text-xs text-[#113826]">
                <span>
                  Tautan permintaan dana pribadi Anda siap dibagikan: <strong className="font-mono">finora.pay/{user.uid.slice(0, 8)}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard?.writeText(`https://finora.pay/${user.uid.slice(0, 8)}`);
                    setShowRequestBanner(false);
                  }}
                  className="rounded-lg bg-[#113826] px-2.5 py-1 text-[11px] font-medium text-white shrink-0"
                >
                  Salin Tautan
                </button>
              </div>
            )}

            {/* This Month Spending Weekly Bar Chart */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-medium tracking-wider text-[#5E6D64]">
                    PENGELUARAN BULAN INI
                  </p>
                  <p className="mt-1 font-display text-2xl font-semibold text-[#17251E] tabular-nums">
                    {formatCurrency(totalMonthlySpend)}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#E7F0E9] px-2.5 py-1 text-[11px] font-medium text-[#113826]">
                  <TrendingDown className="h-3 w-3" />
                  16% lebih hemat
                </span>
              </div>

              <div className="mt-6 grid grid-cols-7 gap-3 items-end h-28">
                {weeklyBars.map((bar, index) => (
                  <div key={index} className="flex flex-col items-center gap-2 h-full justify-end">
                    <div className="w-full flex-1 flex items-end justify-center">
                      <div
                        title={`${bar.fullName}: ${formatCurrency(bar.amount)}`}
                        className={`w-full max-w-[30px] rounded-t-lg transition-all duration-300 ${
                          bar.isPeak ? 'bg-[#ECC055]' : 'bg-[#BDD6C2]'
                        }`}
                        style={{ height: `${bar.heightPercent}%` }}
                      />
                    </div>
                    <span
                      className={`text-[11px] font-medium ${
                        bar.isPeak ? 'text-[#17251E] font-semibold' : 'text-[#5E6D64]'
                      }`}
                    >
                      {bar.label}
                    </span>
                  </div>
                ))}
              </div>

              <p className="mt-4 text-xs text-[#5E6D64]">
                <span className="inline-block h-2 w-2 rounded-full bg-[#ECC055] mr-2 align-middle" />
                {peakDayName} adalah hari pengeluaran tertinggi Anda minggu ini
              </p>
            </div>
          </div>

          {/* Right Recent Activity Column */}
          <div className="lg:col-span-5 rounded-2xl border border-[#113826]/10 bg-[#FAF8F4] p-5 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-base font-semibold text-[#17251E]">
                Aktivitas Terbaru
              </h3>
              <button
                type="button"
                onClick={() => setShowAllActivity((p) => !p)}
                className="text-xs font-medium text-[#113826] hover:underline"
              >
                {showAllActivity ? 'Tampilkan ringkas' : 'Lihat semua >'}
              </button>
            </div>

            {transactions.length === 0 ? (
              <p className="py-10 text-center text-xs text-[#5E6D64]">
                Belum ada transaksi tercatat.
              </p>
            ) : (
              <div className="space-y-2.5">
                {(showAllActivity ? transactions : transactions.slice(0, 6)).map((tx) => (
                  <button
                    key={tx.id}
                    type="button"
                    onClick={() => openReceipt(tx)}
                    className="w-full flex items-center justify-between gap-3 rounded-2xl border border-slate-200/70 bg-white px-4 py-3.5 text-left transition-colors hover:border-[#113826]/30"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E7F0E9]">
                        <TransactionIcon category={tx.category} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#17251E] truncate">{tx.title}</p>
                        <p className="text-xs text-[#5E6D64] truncate">
                          {getFinanceCategoryLabel(tx.category)} · {formatRelativeTime(tx.occurredAt)}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <p
                        className={`text-sm font-semibold tabular-nums ${
                          tx.direction === 'credit' ? 'text-emerald-700' : 'text-[#17251E]'
                        }`}
                      >
                        {tx.direction === 'debit' ? '-' : '+'}
                        {formatCurrency(tx.amount)}
                      </p>
                      {tx.status === 'reported' && (
                        <span className="text-[10px] font-medium text-amber-700">Dilaporkan</span>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* VIEW 2: KARTU SAYA (MY CARDS) */}
      {subView === 'cards' && (
        <div className="rounded-2xl bg-[#0F2A1D] text-white p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSubView('home')}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/15"
                aria-label="Kembali ke Beranda"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <h2 className="font-display text-lg font-semibold">Kartu Saya</h2>
            </div>

            <button
              type="button"
              onClick={() => setShowAddCardModal(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#ECC055] px-4 py-2 text-xs font-semibold text-[#17251E] hover:bg-[#e2b444]"
            >
              <Plus className="h-3.5 w-3.5" />
              Tambah kartu
            </button>
          </div>

          {/* Segmented Virtual | Fisik */}
          <div className="mt-5 grid grid-cols-2 max-w-sm rounded-full bg-white/10 p-1">
            <button
              type="button"
              onClick={() => {
                setCardTab('virtual');
                setSelectedCardId('');
              }}
              className={`rounded-full py-2 text-xs font-medium transition-colors ${
                cardTab === 'virtual' ? 'bg-white text-[#17251E]' : 'text-emerald-100/80'
              }`}
            >
              Virtual
            </button>
            <button
              type="button"
              onClick={() => {
                setCardTab('physical');
                setSelectedCardId('');
              }}
              className={`rounded-full py-2 text-xs font-medium transition-colors ${
                cardTab === 'physical' ? 'bg-white text-[#17251E]' : 'text-emerald-100/80'
              }`}
            >
              Fisik
            </button>
          </div>

          <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Card Display & Controls */}
            <div className="lg:col-span-6 space-y-5">
              {filteredCards.length > 1 && (
                <div className="flex flex-wrap gap-2">
                  {filteredCards.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setSelectedCardId(c.id)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium border ${
                        activeCard?.id === c.id
                          ? 'border-[#ECC055] bg-[#ECC055]/15 text-[#ECC055]'
                          : 'border-white/15 text-emerald-100/80'
                      }`}
                    >
                      {c.label} (•••• {c.last4})
                    </button>
                  ))}
                </div>
              )}

              {activeCard ? (
                <>
                  {/* Emerald Credit/Debit Card */}
                  <div
                    className={`relative rounded-2xl border border-white/15 bg-gradient-to-br from-[#194A33] via-[#133A27] to-[#0E281B] p-6 shadow-lg ${
                      activeCard.frozen ? 'opacity-75' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-display text-sm font-semibold tracking-widest text-emerald-100">
                        CEDAR
                      </span>
                      <div className="flex items-center gap-2">
                        {activeCard.frozen && (
                          <span className="rounded-md bg-sky-400/20 px-2 py-0.5 text-[10px] font-medium text-sky-200">
                            DIBEKUKAN
                          </span>
                        )}
                        <Wifi className="h-4 w-4 rotate-90 text-emerald-200/70" />
                      </div>
                    </div>

                    <div className="mt-6 flex items-center justify-between">
                      <div className="h-8 w-11 rounded-md bg-gradient-to-br from-[#ECC055] to-[#C89B32] opacity-90" />
                      <span className="text-xs text-emerald-100/70">{activeCard.label}</span>
                    </div>

                    <p className="mt-6 font-mono text-lg sm:text-xl tracking-widest tabular-nums text-white">
                      {revealCardDetails
                        ? `4532  8910  2241  ${activeCard.last4}`
                        : `••••  ••••  ••••  ${activeCard.last4}`}
                    </p>

                    <div className="mt-6 flex items-end justify-between text-xs">
                      <div>
                        <p className="text-[10px] uppercase tracking-wider text-emerald-200/60">
                          Pemegang Kartu
                        </p>
                        <p className="mt-0.5 font-medium uppercase tracking-wide text-white">
                          {activeCard.holderName}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] uppercase tracking-wider text-emerald-200/60">
                          Berlaku Hingga
                        </p>
                        <p className="mt-0.5 font-mono font-medium tabular-nums text-white">
                          {activeCard.expiry}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* 4 Card Action Controls */}
                  <div className="grid grid-cols-4 gap-3">
                    <button
                      type="button"
                      onClick={() => void toggleFreezeCard(user.uid, activeCard.id, !activeCard.frozen)}
                      className="flex flex-col items-center gap-1.5 rounded-xl bg-white/8 p-3 hover:bg-white/12 transition-colors"
                    >
                      {activeCard.frozen ? (
                        <Unlock className="h-4 w-4 text-[#ECC055]" />
                      ) : (
                        <Snowflake className="h-4 w-4 text-emerald-200" />
                      )}
                      <span className="text-xs text-emerald-100">
                        {activeCard.frozen ? 'Aktifkan' : 'Bekukan'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowLimitModal(true)}
                      className="flex flex-col items-center gap-1.5 rounded-xl bg-white/8 p-3 hover:bg-white/12 transition-colors"
                    >
                      <SlidersHorizontal className="h-4 w-4 text-emerald-200" />
                      <span className="text-xs text-emerald-100">Batas</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowPinDialog((p) => !p)}
                      className="flex flex-col items-center gap-1.5 rounded-xl bg-white/8 p-3 hover:bg-white/12 transition-colors"
                    >
                      <Lock className="h-4 w-4 text-emerald-200" />
                      <span className="text-xs text-emerald-100">PIN</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setRevealCardDetails((p) => !p)}
                      className="flex flex-col items-center gap-1.5 rounded-xl bg-white/8 p-3 hover:bg-white/12 transition-colors"
                    >
                      {revealCardDetails ? (
                        <EyeOff className="h-4 w-4 text-[#ECC055]" />
                      ) : (
                        <Eye className="h-4 w-4 text-emerald-200" />
                      )}
                      <span className="text-xs text-emerald-100">Detail</span>
                    </button>
                  </div>

                  {showPinDialog && (
                    <div className="rounded-xl border border-white/15 bg-white/10 px-4 py-3 text-xs flex items-center justify-between">
                      <span>PIN Kartu •••• {activeCard.last4}: <strong className="font-mono tracking-widest text-[#ECC055]">4829</strong></span>
                      <button type="button" onClick={() => setShowPinDialog(false)} className="text-emerald-200 underline">
                        Tutup
                      </button>
                    </div>
                  )}

                  {/* Monthly Spend Limit Progress */}
                  <div className="rounded-2xl border border-white/10 bg-white/6 p-5">
                    <div className="flex items-center justify-between text-xs text-emerald-100/80">
                      <span>BULAN INI DI KARTU INI</span>
                      <span className="tabular-nums">•••• {activeCard.last4}</span>
                    </div>
                    <p className="mt-2 font-display text-xl font-semibold tabular-nums">
                      {formatCurrency(activeCardMonthlySpend)}{' '}
                      <span className="text-xs font-normal text-emerald-200/70">
                        dari batas {formatCurrency(activeCard.monthlyLimit)}
                      </span>
                    </p>
                    <div className="mt-3 h-2 w-full rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full bg-[#ECC055] transition-all duration-300"
                        style={{
                          width: `${Math.min(
                            100,
                            Math.round((activeCardMonthlySpend / activeCard.monthlyLimit) * 100),
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                </>
              ) : (
                <p className="text-sm text-emerald-100/70">
                  Belum ada kartu di kategori ini. Klik Tambah kartu untuk membuat.
                </p>
              )}
            </div>

            {/* Recent on This Card */}
            <div className="lg:col-span-6 rounded-2xl border border-white/10 bg-white/6 p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display text-sm font-semibold">Terbaru di Kartu Ini</h3>
                <span className="text-xs text-emerald-200/70 tabular-nums">
                  Saldo: {formatCurrency(activeCard?.balance || 0)}
                </span>
              </div>

              {activeCardTransactions.length === 0 ? (
                <p className="py-10 text-center text-xs text-emerald-100/60">
                  Belum ada transaksi pada kartu ini.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {activeCardTransactions.slice(0, 6).map((tx) => (
                    <button
                      key={tx.id}
                      type="button"
                      onClick={() => openReceipt(tx)}
                      className="w-full flex items-center justify-between gap-3 rounded-xl bg-white/8 px-4 py-3 text-left hover:bg-white/12 transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-white truncate">{tx.title}</p>
                        <p className="text-xs text-emerald-200/70 truncate">
                          {getFinanceCategoryLabel(tx.category)} · {formatRelativeTime(tx.occurredAt)}
                        </p>
                      </div>
                      <span
                        className={`text-sm font-semibold tabular-nums shrink-0 ${
                          tx.direction === 'credit' ? 'text-emerald-300' : 'text-white'
                        }`}
                      >
                        {tx.direction === 'debit' ? '-' : '+'}
                        {formatCurrency(tx.amount)}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* VIEW 3: WAWASAN (INSIGHTS) */}
      {subView === 'insights' && (
        <div className="rounded-2xl border border-[#113826]/10 bg-[#FAF8F4] p-5 sm:p-7 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#17251E]">Wawasan Keuangan</h2>
              <p className="text-xs text-[#5E6D64]">
                Analisis pengeluaran berdasarkan kategori dan perbandingan periode
              </p>
            </div>
            <div className="flex items-center gap-1 rounded-xl bg-[#EFECE3] p-1">
              <button
                type="button"
                onClick={() => setInsightPeriod('month')}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                  insightPeriod === 'month' ? 'bg-white text-[#17251E] shadow-xs' : 'text-[#5E6D64]'
                }`}
              >
                30 Hari Terakhir
              </button>
              <button
                type="button"
                onClick={() => setInsightPeriod('all')}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                  insightPeriod === 'all' ? 'bg-white text-[#17251E] shadow-xs' : 'text-[#5E6D64]'
                }`}
              >
                Semua Waktu
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Donut Chart + Smart Tip */}
            <div className="lg:col-span-5 space-y-5">
              <div className="rounded-2xl border border-slate-200/80 bg-white p-6 flex flex-col sm:flex-row items-center gap-6">
                <div className="relative h-36 w-36 shrink-0">
                  <svg viewBox="0 0 112 112" className="h-full w-full -rotate-90">
                    <circle
                      cx="56"
                      cy="56"
                      r="44"
                      fill="none"
                      stroke="#EFECE3"
                      strokeWidth="14"
                    />
                    {categoryInsights.segments.map((seg) => (
                      <circle
                        key={seg.category}
                        cx="56"
                        cy="56"
                        r={seg.radius}
                        fill="none"
                        stroke={seg.color}
                        strokeWidth="14"
                        strokeDasharray={`${seg.length} ${seg.circumference - seg.length}`}
                        strokeDashoffset={-seg.offset}
                      />
                    ))}
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="font-display text-base font-semibold text-[#17251E] tabular-nums">
                      {formatCurrency(categoryInsights.total)}
                    </span>
                    <span className="text-[11px] text-[#5E6D64]">terpakai</span>
                  </div>
                </div>

                <div>
                  <p className="text-[11px] font-medium tracking-wider text-[#5E6D64]">
                    TOTAL PENGELUARAN
                  </p>
                  <p className="mt-1 font-display text-2xl font-semibold text-[#17251E] tabular-nums">
                    {formatCurrency(categoryInsights.total)}
                  </p>
                  <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-[#E7F0E9] px-2.5 py-1 text-[11px] font-medium text-[#113826]">
                    <TrendingDown className="h-3 w-3" />
                    16% lebih hemat vs bulan lalu
                  </span>
                </div>
              </div>

              {/* Smart Tip Card */}
              <div className="rounded-2xl bg-gradient-to-br from-[#113826] to-[#1D5139] p-6 text-white">
                <span className="inline-block rounded-full bg-[#245A40] px-2.5 py-1 text-[10px] font-semibold tracking-wider text-[#ECC055]">
                  TIPS CERDAS
                </span>
                <p className="mt-3 font-display text-base font-semibold leading-snug">
                  Pengeluaran kategori Kuliner Anda 16% lebih rendah bulan ini — pencapaian terbaik dalam 3 bulan terakhir.
                </p>
                <p className="mt-2 text-xs text-emerald-100/75">
                  Dihitung otomatis dari riwayat transaksi terverifikasi di akun Anda.
                </p>
              </div>
            </div>

            {/* By Category Breakdown */}
            <div className="lg:col-span-7 rounded-2xl border border-slate-200/80 bg-white p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display text-base font-semibold text-[#17251E]">
                  Berdasarkan Kategori
                </h3>
                <span className="text-xs text-[#5E6D64] tabular-nums">
                  {categoryInsights.rows.length} kategori
                </span>
              </div>

              {/* Horizontal Segmented Bar */}
              <div className="h-2.5 w-full rounded-full bg-[#EFECE3] overflow-hidden flex mb-6">
                {categoryInsights.rows.map((row) => (
                  <div
                    key={row.category}
                    style={{
                      width: `${Math.max(2, row.percent)}%`,
                      backgroundColor: row.color,
                    }}
                    className="h-full"
                    title={`${row.label}: ${row.percent}%`}
                  />
                ))}
              </div>

              <div className="divide-y divide-slate-100">
                {categoryInsights.rows.map((row) => (
                  <div key={row.category} className="py-3.5 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <span
                        className="h-3 w-3 rounded-full shrink-0"
                        style={{ backgroundColor: row.color }}
                      />
                      <div>
                        <p className="text-sm font-medium text-[#17251E]">{row.label}</p>
                        <p className="text-xs text-[#5E6D64] tabular-nums">{row.count} transaksi</p>
                      </div>
                    </div>

                    <div className="text-right">
                      <p className="text-sm font-semibold text-[#17251E] tabular-nums">
                        {formatCurrency(row.amount)}
                      </p>
                      <p className="text-xs text-[#5E6D64] tabular-nums">{row.percent}%</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VIEW 4: KIRIM UANG (SEND MONEY) */}
      {subView === 'send' && (
        <div className="rounded-2xl border border-[#113826]/10 bg-[#FAF8F4] p-5 sm:p-7 max-w-2xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => (sendStep === 'review' ? setSendStep('input') : setSubView('home'))}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-[#17251E] hover:bg-slate-50"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <h2 className="font-display text-lg font-semibold text-[#17251E]">Kirim Uang</h2>
            </div>
            <span className="text-xs font-medium text-[#5E6D64] tabular-nums">
              {sendStep === 'input' ? 'Langkah 1 dari 2' : 'Langkah 2 dari 2'}
            </span>
          </div>

          {sendError && (
            <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
              {sendError}
            </div>
          )}

          {sendStep === 'input' ? (
            <div className="space-y-6">
              {/* Recipient Selector */}
              <div className="rounded-2xl border border-slate-200/80 bg-white p-4">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <p className="text-sm font-semibold text-[#17251E]">
                      {activeContact?.name || 'Pilih Penerima'}
                    </p>
                    <p className="text-xs text-[#5E6D64]">
                      {activeContact?.handle || 'Tambahkan kontak baru'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAddContactModal(true)}
                    className="rounded-lg bg-[#E7F0E9] px-3 py-1.5 text-xs font-medium text-[#113826] hover:bg-[#d7e8db]"
                  >
                    + Tambah Kontak
                  </button>
                </div>

                <div className="flex items-center gap-3 overflow-x-auto pt-1 pb-1">
                  {contacts.map((c) => {
                    const selected = activeContact?.id === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setSelectedContactId(c.id)}
                        className="flex flex-col items-center gap-1.5 shrink-0"
                      >
                        <span
                          className={`flex h-11 w-11 items-center justify-center rounded-full text-xs font-semibold transition-all ${
                            selected
                              ? 'bg-[#113826] text-white ring-2 ring-[#ECC055] ring-offset-2'
                              : 'bg-[#E7F0E9] text-[#113826]'
                          }`}
                        >
                          {c.initials}
                        </span>
                        <span className="text-[11px] font-medium text-[#17251E] max-w-[64px] truncate">
                          {c.name.split(' ')[0]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Amount Display & Quick Presets */}
              <div className="text-center space-y-3">
                <p className="text-[11px] font-medium tracking-wider text-[#5E6D64]">
                  JUMLAH DIKIRIM
                </p>
                <p className="font-display text-4xl font-semibold text-[#17251E] tabular-nums">
                  ${sendAmountStr}
                </p>

                <div className="flex items-center justify-center gap-2 text-xs text-[#5E6D64]">
                  <span>Dari:</span>
                  <select
                    value={activeSendAccount?.id || ''}
                    onChange={(e) => setSendAccountId(e.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-[#17251E]"
                  >
                    {accounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.label} · {formatCurrency(acc.balance)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                  {[50, 100, 200].map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setSendAmountStr(String(val))}
                      className={`rounded-full px-4 py-1.5 text-xs font-medium tabular-nums border ${
                        Number(sendAmountStr) === val
                          ? 'border-[#113826] bg-[#113826] text-white'
                          : 'border-slate-200 bg-white text-[#17251E]'
                      }`}
                    >
                      ${val}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() =>
                      setSendAmountStr(String(Math.floor(activeSendAccount?.balance || 0)))
                    }
                    className="rounded-full border border-slate-200 bg-white px-4 py-1.5 text-xs font-medium text-[#17251E]"
                  >
                    Max
                  </button>
                </div>

                <div className="max-w-xs mx-auto pt-2">
                  <input
                    type="text"
                    maxLength={240}
                    value={sendNote}
                    onChange={(e) => setSendNote(e.target.value)}
                    placeholder="+ Tambah catatan (mis. Sewa, Juni)"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-center text-xs text-[#17251E] placeholder:text-[#5E6D64] focus:border-[#113826] focus:outline-none"
                  />
                </div>
              </div>

              {/* Numeric Keypad */}
              <div className="grid grid-cols-3 gap-2.5 max-w-xs mx-auto">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'back'].map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => handleKeypadPress(k)}
                    className="h-12 rounded-xl border border-slate-200/80 bg-white text-base font-medium text-[#17251E] hover:bg-slate-50 flex items-center justify-center tabular-nums"
                  >
                    {k === 'back' ? <Delete className="h-4 w-4" /> : k}
                  </button>
                ))}
              </div>

              <button
                type="button"
                disabled={parsedSendAmount <= 0 || !activeContact || !activeSendAccount}
                onClick={() => setSendStep('review')}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#ECC055] py-3.5 text-sm font-semibold text-[#17251E] hover:bg-[#e2b444] disabled:opacity-50"
              >
                Tinjau transfer
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          ) : (
            /* Step 2: Review & Confirm */
            <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
              <div className="text-center pb-4 border-b border-slate-100">
                <p className="text-xs text-[#5E6D64]">Anda akan mengirim</p>
                <p className="mt-1 font-display text-3xl font-semibold text-[#17251E] tabular-nums">
                  {formatCurrency(parsedSendAmount)}
                </p>
                <p className="mt-1 text-sm font-medium text-[#113826]">
                  kepada {activeContact?.name}
                </p>
              </div>

              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#5E6D64]">Sumber Dana</span>
                  <span className="font-medium text-[#17251E]">
                    {activeSendAccount?.label} (•••• {activeSendAccount?.last4})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5E6D64]">Biaya Jaringan</span>
                  <span className="font-medium text-emerald-700">GRATIS</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5E6D64]">Catatan</span>
                  <span className="font-medium text-[#17251E]">{sendNote || 'Transfer instan'}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <button
                  type="button"
                  disabled={sending}
                  onClick={() => setSendStep('input')}
                  className="rounded-full border border-slate-200 bg-white py-3 text-sm font-medium text-[#17251E] hover:bg-slate-50"
                >
                  Ubah Nominal
                </button>
                <button
                  type="button"
                  disabled={sending}
                  onClick={handleExecuteTransfer}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-[#113826] py-3 text-sm font-semibold text-white hover:bg-[#194c34] disabled:opacity-60"
                >
                  <Send className="h-4 w-4" />
                  {sending ? 'Mengirim...' : 'Konfirmasi & Kirim'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* VIEW 5: DETAIL TRANSAKSI (RECEIPT) */}
      {subView === 'receipt' && selectedTransaction && (
        <div className="rounded-2xl bg-[#0F2A1D] text-white p-6 sm:p-8 max-w-xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <button
              type="button"
              onClick={() => setSubView('home')}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/15"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <h2 className="font-display text-base font-semibold">Detail Transaksi</h2>
            <button
              type="button"
              onClick={() => handleDownloadReceipt(selectedTransaction)}
              aria-label="Unduh struk"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/15"
            >
              <Download className="h-4 w-4" />
            </button>
          </div>

          <div className="text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#245A40] font-display text-lg font-bold text-[#ECC055]">
              {selectedTransaction.title.slice(0, 1).toUpperCase()}
            </div>
            <h3 className="font-display text-lg font-semibold">{selectedTransaction.title}</h3>
            <p className="mt-0.5 text-xs text-emerald-200/70">
              {getFinanceCategoryLabel(selectedTransaction.category)}
            </p>

            <p className="mt-4 font-display text-3xl sm:text-4xl font-semibold tabular-nums">
              {selectedTransaction.direction === 'debit' ? '-' : '+'}
              {formatCurrency(selectedTransaction.amount)}
            </p>

            <div className="mt-2.5 flex items-center justify-center gap-2 text-xs text-emerald-200/80">
              <span
                className={`rounded-full px-2.5 py-0.5 font-medium ${
                  selectedTransaction.status === 'reported'
                    ? 'bg-amber-500/20 text-amber-200'
                    : 'bg-emerald-500/20 text-emerald-300'
                }`}
              >
                {selectedTransaction.status === 'reported' ? 'Dilaporkan' : 'Selesai'}
              </span>
              <span className="tabular-nums">
                {new Date(selectedTransaction.occurredAt).toLocaleString('id-ID', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </div>
          </div>

          {/* 3-Step Timeline */}
          <div className="mt-7 rounded-2xl border border-white/10 bg-white/5 p-4">
            <div className="grid grid-cols-3 text-center text-xs gap-2">
              {['Diotorisasi', 'Diproses', 'Selesai'].map((step) => (
                <div key={step} className="flex flex-col items-center gap-1.5">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500/25 text-emerald-300">
                    <Check className="h-3.5 w-3.5" />
                  </span>
                  <span className="font-medium text-white">{step}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Actions: Bagi Tagihan, Struk, Laporkan */}
          <div className="mt-4 grid grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => setSplitWays((prev) => (prev === 2 ? 3 : prev === 3 ? null : 2))}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-white/10 py-2.5 text-xs font-medium hover:bg-white/15"
            >
              <Split className="h-3.5 w-3.5" />
              Bagi Tagihan
            </button>
            <button
              type="button"
              onClick={() => handleDownloadReceipt(selectedTransaction)}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-white/10 py-2.5 text-xs font-medium hover:bg-white/15"
            >
              <Receipt className="h-3.5 w-3.5" />
              Unduh Struk
            </button>
            <button
              type="button"
              disabled={selectedTransaction.status === 'reported'}
              onClick={async () => {
                await reportFinanceTransaction(user.uid, selectedTransaction.id);
                setSelectedTransaction({ ...selectedTransaction, status: 'reported' });
              }}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-white/10 py-2.5 text-xs font-medium hover:bg-white/15 disabled:opacity-50"
            >
              <Flag className="h-3.5 w-3.5" />
              {selectedTransaction.status === 'reported' ? 'Dilaporkan' : 'Laporkan'}
            </button>
          </div>

          {splitWays && (
            <div className="mt-4 rounded-xl border border-[#ECC055]/30 bg-[#ECC055]/10 px-4 py-3 text-xs text-[#ECC055] flex items-center justify-between">
              <span>
                Patungan {splitWays} orang: <strong>{formatCurrency(selectedTransaction.amount / splitWays)}</strong> / orang
              </span>
              <button type="button" onClick={() => setSplitWays(null)} className="underline">
                Tutup
              </button>
            </div>
          )}

          {/* Receipt Breakdown */}
          <div className="mt-5 rounded-2xl border border-white/10 bg-white/5 p-5 space-y-3 text-xs">
            <p className="text-[11px] font-medium tracking-wider text-emerald-200/70">STRUK</p>
            <div className="flex justify-between">
              <span className="text-emerald-100/70">Jumlah</span>
              <span className="font-medium tabular-nums">{formatCurrency(selectedTransaction.amount)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-emerald-100/70">Biaya Jaringan</span>
              <span className="font-medium text-emerald-300">GRATIS $0.00</span>
            </div>
            <div className="flex justify-between">
              <span className="text-emerald-100/70">Dibayar dengan</span>
              <span className="font-medium tabular-nums">
                ••••{' '}
                {accounts.find((a) => a.id === selectedTransaction.accountId)?.last4 || '4921'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-emerald-100/70">Referensi</span>
              <span className="font-mono font-medium">{selectedTransaction.reference}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-emerald-100/70">Lokasi / Catatan</span>
              <span className="font-medium text-right">
                {selectedTransaction.location || selectedTransaction.note || '-'}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      {showTopUpModal && primaryAccount && (
        <TopUpModal
          accounts={accounts}
          defaultAccountId={primaryAccount.id}
          onClose={() => setShowTopUpModal(false)}
          onSubmit={async (accId, amount, note) => {
            await topUpAccount(user.uid, accId, amount, note);
          }}
        />
      )}

      {showPayModal && primaryAccount && (
        <PayBillModal
          accounts={accounts}
          defaultAccountId={primaryAccount.id}
          onClose={() => setShowPayModal(false)}
          onSubmit={async (accId, title, cat, amount, note) => {
            const tx = await sendOrPayMoney(
              user.uid,
              accId,
              title,
              cat,
              amount,
              note,
              'Pembayaran Merchant',
            );
            setSelectedTransaction(tx);
            setSubView('receipt');
          }}
        />
      )}

      {showAddCardModal && (
        <AddCardModal
          defaultHolderName={userName}
          onClose={() => setShowAddCardModal(false)}
          onSubmit={async (label, type, limit) => {
            await createFinanceCard(user.uid, userName, label, type, limit);
          }}
        />
      )}

      {showLimitModal && activeCard && (
        <CardLimitModal
          account={activeCard}
          onClose={() => setShowLimitModal(false)}
          onSubmit={async (accId, limit) => {
            await updateCardMonthlyLimit(user.uid, accId, limit);
          }}
        />
      )}

      {showAddContactModal && (
        <AddContactModal
          onClose={() => setShowAddContactModal(false)}
          onSubmit={async (name, handle) => {
            await addFinanceContact(user.uid, name, handle);
          }}
        />
      )}
    </div>
  );
}
