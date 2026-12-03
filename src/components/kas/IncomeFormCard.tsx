import { useEffect, useState, type FormEvent } from 'react';
import { ArrowDownLeft, Calendar, CheckCircle2 } from 'lucide-react';
import { formatFullIndonesianDate, formatRupiah } from '../../lib/kasStorage';
import type { IncomeSourceType, KasMember } from '../../types/kas';

interface IncomeFormCardProps {
  members: KasMember[];
  targetPerMember: number;
  selectedMemberId: string | null;
  onClearSelectedMember: () => void;
  onAddIncome: (payload: {
    sourceType: IncomeSourceType;
    memberId?: string;
    title: string;
    note: string;
    amount: number;
  }) => void;
}

export function IncomeFormCard({
  members,
  targetPerMember,
  selectedMemberId,
  onClearSelectedMember,
  onAddIncome,
}: IncomeFormCardProps) {
  const [mode, setMode] = useState<'member' | 'other'>('member');
  const [memberId, setMemberId] = useState<string>(members[0]?.id || '');
  const [otherType, setOtherType] = useState<Exclude<IncomeSourceType, 'iuran'>>('donasi');
  const [otherTitle, setOtherTitle] = useState('');
  const [amount, setAmount] = useState('50000');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (selectedMemberId) {
      setMode('member');
      setMemberId(selectedMemberId);
      const found = members.find((m) => m.id === selectedMemberId);
      if (found) {
        const remaining = Math.max(0, targetPerMember - found.paidAmount);
        setAmount(String(remaining > 0 ? remaining : targetPerMember));
      }
      setError(null);
      setSuccessMsg(null);
    }
  }, [selectedMemberId, members, targetPerMember]);

  const currentMember = members.find((m) => m.id === memberId) || members[0];
  const remainingForMember = currentMember
    ? Math.max(0, targetPerMember - currentMember.paidAmount)
    : targetPerMember;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError('Nominal uang masuk harus lebih dari Rp 0.');
      return;
    }

    if (mode === 'member') {
      if (!currentMember) {
        setError('Pilih anggota kelas terlebih dahulu.');
        return;
      }
      onAddIncome({
        sourceType: 'iuran',
        memberId: currentMember.id,
        title: `Iuran Kas · ${currentMember.name}`,
        note: note.trim() || 'Pembayaran iuran kas kelas',
        amount: Math.round(parsedAmount),
      });
      setSuccessMsg(
        `Setoran ${formatRupiah(parsedAmount)} dari ${currentMember.name} berhasil dicatat.`,
      );
      onClearSelectedMember();
    } else {
      const cleanTitle = otherTitle.trim();
      if (!cleanTitle) {
        setError('Masukkan keterangan sumber dana (mis. Donasi atau Usaha Kelas).');
        return;
      }
      const prefix =
        otherType === 'donasi'
          ? 'Donasi'
          : otherType === 'usaha'
            ? 'Usaha Kelas'
            : 'Dana Lainnya';
      onAddIncome({
        sourceType: otherType,
        title: `${prefix} · ${cleanTitle}`,
        note: note.trim() || 'Pemasukan kas kelas',
        amount: Math.round(parsedAmount),
      });
      setSuccessMsg(`Pemasukan ${formatRupiah(parsedAmount)} (${cleanTitle}) berhasil dicatat.`);
      setOtherTitle('');
    }

    setNote('');
  };

  return (
    <section
      id="form-uang-masuk"
      className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-[0_2px_12px_rgba(11,25,44,0.04)]"
    >
      <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <ArrowDownLeft className="h-4 w-4" />
          </div>
          <div>
            <h2 className="font-display text-base font-semibold text-[#0B192C]">
              Isi Ulang / Uang Masuk
            </h2>
            <p className="text-xs text-slate-500">
              Catat iuran anggota atau sumber dana kelas lainnya
            </p>
          </div>
        </div>
      </div>

      {/* Mode Switch */}
      <div className="mt-4 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'member'}
          onClick={() => {
            setMode('member');
            setError(null);
          }}
          className={`rounded-lg py-2 px-3 text-xs font-medium transition-colors whitespace-nowrap ${
            mode === 'member'
              ? 'bg-white text-[#0B192C] shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Iuran Anggota
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'other'}
          onClick={() => {
            setMode('other');
            setError(null);
          }}
          className={`rounded-lg py-2 px-3 text-xs font-medium transition-colors whitespace-nowrap ${
            mode === 'other'
              ? 'bg-white text-[#0B192C] shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Sumber Dana Lain
        </button>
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

        {mode === 'member' ? (
          <div>
            <label htmlFor="income-member" className="block text-xs font-medium text-slate-700 mb-1.5">
              Pilih Nama Anggota
            </label>
            <select
              id="income-member"
              value={memberId}
              onChange={(e) => {
                setMemberId(e.target.value);
                onClearSelectedMember();
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/10"
            >
              {members.map((m) => {
                const isLunas = m.paidAmount >= targetPerMember;
                return (
                  <option key={m.id} value={m.id}>
                    {m.name} ({isLunas ? 'Lunas' : `Terkumpul ${formatRupiah(m.paidAmount)}`})
                  </option>
                );
              })}
            </select>
            {currentMember && (
              <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
                Status saat ini:{' '}
                <span
                  className={
                    remainingForMember === 0
                      ? 'font-medium text-emerald-700'
                      : 'font-medium text-amber-700'
                  }
                >
                  {remainingForMember === 0
                    ? 'Sudah Lunas'
                    : `Kurang ${formatRupiah(remainingForMember)} untuk Lunas`}
                </span>
              </p>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="other-source-type" className="block text-xs font-medium text-slate-700 mb-1.5">
                Jenis Pemasukan
              </label>
              <select
                id="other-source-type"
                value={otherType}
                onChange={(e) => setOtherType(e.target.value as Exclude<IncomeSourceType, 'iuran'>)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
              >
                <option value="donasi">Donasi / Sumbangan</option>
                <option value="usaha">Usaha Kelas / Danus</option>
                <option value="lainnya">Sumber Lainnya</option>
              </select>
            </div>
            <div>
              <label htmlFor="other-source-title" className="block text-xs font-medium text-slate-700 mb-1.5">
                Nama Sumber Dana
              </label>
              <input
                id="other-source-title"
                type="text"
                maxLength={100}
                value={otherTitle}
                onChange={(e) => setOtherTitle(e.target.value)}
                placeholder="Contoh: Penjualan Danus"
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none"
              />
            </div>
          </div>
        )}

        <div>
          <label htmlFor="income-amount" className="block text-xs font-medium text-slate-700 mb-1.5">
            Nominal Uang Masuk (Rp)
          </label>
          <input
            id="income-amount"
            type="number"
            min="1000"
            step="500"
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold tabular-nums text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/10"
          />
          <div className="mt-2 flex flex-wrap gap-2">
            {[25_000, 50_000, 100_000].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setAmount(String(preset))}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 tabular-nums whitespace-nowrap"
              >
                {formatRupiah(preset)}
              </button>
            ))}
            {mode === 'member' && remainingForMember > 0 && (
              <button
                type="button"
                onClick={() => setAmount(String(remainingForMember))}
                className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-100 tabular-nums whitespace-nowrap"
              >
                Lunaskan ({formatRupiah(remainingForMember)})
              </button>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="income-note" className="block text-xs font-medium text-slate-700 mb-1.5">
            Catatan (Opsional)
          </label>
          <input
            id="income-note"
            type="text"
            maxLength={140}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Contoh: Transfer via QRIS / Tunai"
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-slate-400" />
            Stempel waktu otomatis
          </span>
          <span className="font-medium text-slate-700">{formatFullIndonesianDate(new Date())}</span>
        </div>

        <button
          type="submit"
          className="w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 whitespace-nowrap"
        >
          Simpan Uang Masuk
        </button>
      </form>
    </section>
  );
}
