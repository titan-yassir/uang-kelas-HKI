import { useMemo, useState } from 'react';
import { CheckCircle2, Clock, PlusCircle, Search, Users } from 'lucide-react';
import { formatRupiah } from '../../lib/kasStorage';
import type { KasMember } from '../../types/kas';

interface MemberTrackerProps {
  members: KasMember[];
  targetPerMember: number;
  onQuickPayMember: (memberId: string) => void;
}

type StatusFilter = 'all' | 'lunas' | 'belum';

export function MemberTracker({
  members,
  targetPerMember,
  onQuickPayMember,
}: MemberTrackerProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const lunasCount = useMemo(
    () => members.filter((m) => m.paidAmount >= targetPerMember).length,
    [members, targetPerMember],
  );
  const belumCount = members.length - lunasCount;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members.filter((m) => {
      const isLunas = m.paidAmount >= targetPerMember;
      if (statusFilter === 'lunas' && !isLunas) return false;
      if (statusFilter === 'belum' && isLunas) return false;
      if (!q) return true;
      return m.name.toLowerCase().includes(q);
    });
  }, [members, targetPerMember, search, statusFilter]);

  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_12px_rgba(11,25,44,0.04)] overflow-hidden">
      <div className="p-5 sm:p-6 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0B192C]/6 text-[#0B192C]">
            <Users className="h-4 w-4" />
          </div>
          <div>
            <h2 className="font-display text-base font-semibold text-[#0B192C]">
              Daftar Nama Pembayar ({members.length} Anggota)
            </h2>
            <p className="text-xs text-slate-500 tabular-nums">
              Target per anggota: {formatRupiah(targetPerMember)} · {lunasCount} Lunas · {belumCount} Belum Bayar
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative sm:w-56">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama anggota..."
              aria-label="Cari nama anggota"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#0B192C] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1" role="tablist">
            {(
              [
                { id: 'all', label: `Semua (${members.length})` },
                { id: 'lunas', label: `Lunas (${lunasCount})` },
                { id: 'belum', label: `Belum Bayar (${belumCount})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={statusFilter === tab.id}
                onClick={() => setStatusFilter(tab.id)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  statusFilter === tab.id
                    ? 'bg-white text-[#0B192C] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="px-6 py-12 text-center text-sm text-slate-500">
          Tidak ada anggota yang sesuai dengan pencarian atau filter.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200/80 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="py-3 pl-6 pr-3 w-12">No</th>
                <th className="py-3 px-4">Nama Anggota</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Nominal Dibayar</th>
                <th className="py-3 px-4 hidden md:table-cell">Tanggal Terakhir Bayar</th>
                <th className="py-3 pl-4 pr-6 text-right">Tindakan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.map((member, idx) => {
                const isLunas = member.paidAmount >= targetPerMember;
                const remaining = Math.max(0, targetPerMember - member.paidAmount);

                return (
                  <tr key={member.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 pl-6 pr-3 text-xs text-slate-400 tabular-nums">
                      {idx + 1}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-[#0B192C]">{member.name}</p>
                      <p className="text-xs text-slate-500 md:hidden mt-0.5">
                        {member.lastPaidDate || 'Belum ada setoran'}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {isLunas ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                          Lunas
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700">
                          <Clock className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                          Belum Bayar
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right tabular-nums whitespace-nowrap">
                      <p className="font-semibold text-[#0B192C]">
                        {formatRupiah(member.paidAmount)}
                      </p>
                      {!isLunas && member.paidAmount > 0 && (
                        <p className="text-[11px] text-slate-500">
                          Kurang {formatRupiah(remaining)}
                        </p>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600 hidden md:table-cell whitespace-nowrap">
                      {member.lastPaidDate || '—'}
                    </td>
                    <td className="py-3.5 pl-4 pr-6 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onQuickPayMember(member.id)}
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                          isLunas
                            ? 'text-slate-600 hover:bg-slate-100'
                            : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                        }`}
                      >
                        <PlusCircle className="h-3.5 w-3.5" />
                        {isLunas ? 'Tambah' : 'Catat Bayar'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
