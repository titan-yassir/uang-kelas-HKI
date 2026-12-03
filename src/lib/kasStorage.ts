import {
  DEFAULT_TARGET_PER_MEMBER,
  KAS_STORAGE_KEY,
  type KasAppState,
  type KasExpenseEntry,
  type KasIncomeEntry,
  type KasMember,
} from '../types/kas';

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function formatFullIndonesianDate(date: Date): string {
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function formatIndonesianTime(date: Date): string {
  return new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  })
    .format(date)
    .replace(/\./g, ':');
}

export function createInitialKasState(): KasAppState {
  const initialMembers: KasMember[] = [
    { id: 'm-01', name: 'Aditya Pratama', nimOrClass: 'Anggota 01', paidAmount: 100_000, lastPaidDate: 'Senin, 1 Desember 2026' },
    { id: 'm-02', name: 'Aisyah Putri Rahayu', nimOrClass: 'Anggota 02', paidAmount: 100_000, lastPaidDate: 'Senin, 1 Desember 2026' },
    { id: 'm-03', name: 'Bagas Saputra', nimOrClass: 'Anggota 03', paidAmount: 100_000, lastPaidDate: 'Selasa, 24 November 2026' },
    { id: 'm-04', name: 'Citra Dewi Lestari', nimOrClass: 'Anggota 04', paidAmount: 100_000, lastPaidDate: 'Kamis, 26 November 2026' },
    { id: 'm-05', name: 'Dimas Nugroho', nimOrClass: 'Anggota 05', paidAmount: 50_000, lastPaidDate: 'Jumat, 20 November 2026' },
    { id: 'm-06', name: 'Eka Wulandari', nimOrClass: 'Anggota 06', paidAmount: 100_000, lastPaidDate: 'Senin, 1 Desember 2026' },
    { id: 'm-07', name: 'Fajar Hidayat', nimOrClass: 'Anggota 07', paidAmount: 100_000, lastPaidDate: 'Rabu, 18 November 2026' },
    { id: 'm-08', name: 'Gita Permata Sari', nimOrClass: 'Anggota 08', paidAmount: 100_000, lastPaidDate: 'Selasa, 1 Desember 2026' },
    { id: 'm-09', name: 'Hendra Wijaya', nimOrClass: 'Anggota 09', paidAmount: 0, lastPaidDate: null },
    { id: 'm-10', name: 'Indah Kusuma', nimOrClass: 'Anggota 10', paidAmount: 100_000, lastPaidDate: 'Senin, 30 November 2026' },
    { id: 'm-11', name: 'Kevin Ramadhan', nimOrClass: 'Anggota 11', paidAmount: 50_000, lastPaidDate: 'Kamis, 19 November 2026' },
    { id: 'm-12', name: 'Maya Anggraini', nimOrClass: 'Anggota 12', paidAmount: 100_000, lastPaidDate: 'Selasa, 2 Desember 2026' },
    { id: 'm-13', name: 'Naufal Hakim', nimOrClass: 'Anggota 13', paidAmount: 0, lastPaidDate: null },
    { id: 'm-14', name: 'Rina Marlina', nimOrClass: 'Anggota 14', paidAmount: 100_000, lastPaidDate: 'Rabu, 25 November 2026' },
    { id: 'm-15', name: 'Yoga Mahendra', nimOrClass: 'Anggota 15', paidAmount: 0, lastPaidDate: null },
  ];

  const initialIncomes: KasIncomeEntry[] = [
    {
      id: 'inc-seed-1',
      sourceType: 'iuran',
      memberId: 'm-12',
      title: 'Iuran Kas · Maya Anggraini',
      note: 'Pelunasan kas semester',
      amount: 100_000,
      dateLabel: 'Selasa, 2 Desember 2026',
      isoDate: '2026-12-02T09:15:00.000Z',
    },
    {
      id: 'inc-seed-2',
      sourceType: 'usaha',
      title: 'Usaha Kelas · Penjualan Danus Risoles',
      note: 'Laba bersih bazar kampus',
      amount: 275_000,
      dateLabel: 'Senin, 1 Desember 2026',
      isoDate: '2026-12-01T14:20:00.000Z',
    },
    {
      id: 'inc-seed-3',
      sourceType: 'iuran',
      memberId: 'm-01',
      title: 'Iuran Kas · Aditya Pratama, Aisyah Putri, Eka Wulandari & Gita',
      note: 'Iuran kas periode Desember',
      amount: 400_000,
      dateLabel: 'Senin, 1 Desember 2026',
      isoDate: '2026-12-01T10:00:00.000Z',
    },
    {
      id: 'inc-seed-4',
      sourceType: 'iuran',
      memberId: 'm-03',
      title: 'Iuran Kas · 6 Anggota (Gelombang November)',
      note: 'Setoran iuran bulan November',
      amount: 600_000,
      dateLabel: 'Rabu, 25 November 2026',
      isoDate: '2026-11-25T11:30:00.000Z',
    },
    {
      id: 'inc-seed-5',
      sourceType: 'donasi',
      title: 'Donasi Alumni Angkatan',
      note: 'Dukungan kegiatan kelas',
      amount: 350_000,
      dateLabel: 'Senin, 19 Oktober 2026',
      isoDate: '2026-10-19T13:00:00.000Z',
    },
    {
      id: 'inc-seed-6',
      sourceType: 'usaha',
      title: 'Usaha Kelas · Kaos Panitia',
      note: 'Margin penjualan gelombang 1',
      amount: 420_000,
      dateLabel: 'Kamis, 17 September 2026',
      isoDate: '2026-09-17T15:00:00.000Z',
    },
    {
      id: 'inc-seed-7',
      sourceType: 'lainnya',
      title: 'Saldo Awal Periode Agustus',
      note: 'Pindahan kas semester lalu',
      amount: 300_000,
      dateLabel: 'Senin, 10 Agustus 2026',
      isoDate: '2026-08-10T08:30:00.000Z',
    },
  ];

  const initialExpenses: KasExpenseEntry[] = [
    {
      id: 'exp-seed-1',
      title: 'Perlengkapan Ruang Kelas & Kebersihan',
      vendor: 'Toko Makmur Jaya',
      items: [
        { id: 'it-1', itemName: 'Spidol Whiteboard Snowman', qty: 4, unitPrice: 12_000 },
        { id: 'it-2', itemName: 'Penghapus Papan Tulis', qty: 2, unitPrice: 15_000 },
        { id: 'it-3', itemName: 'Tisu Kotak Paseo 250s', qty: 3, unitPrice: 18_000 },
      ],
      totalAmount: 132_000,
      dateLabel: 'Selasa, 2 Desember 2026',
      isoDate: '2026-12-02T11:40:00.000Z',
    },
    {
      id: 'exp-seed-2',
      title: 'Konsumsi & Cetak Modul Rapat Kelas',
      vendor: 'Copy Center Kampus',
      items: [
        { id: 'it-4', itemName: 'Fotokopi & Jilid Modul', qty: 15, unitPrice: 12_000 },
        { id: 'it-5', itemName: 'Air Mineral Gelas (Dus)', qty: 2, unitPrice: 28_000 },
        { id: 'it-6', itemName: 'Snack Rapat Koordinasi', qty: 15, unitPrice: 8_000 },
      ],
      totalAmount: 356_000,
      dateLabel: 'Kamis, 26 November 2026',
      isoDate: '2026-11-26T16:10:00.000Z',
    },
    {
      id: 'exp-seed-3',
      title: 'Pembelian Perlengkapan Proyektor',
      vendor: 'Mitra Elektronik',
      items: [
        { id: 'it-7', itemName: 'Kabel HDMI 5 Meter', qty: 1, unitPrice: 95_000 },
        { id: 'it-8', itemName: 'Baterai AA Alkaline (Pack)', qty: 2, unitPrice: 32_500 },
      ],
      totalAmount: 160_000,
      dateLabel: 'Selasa, 20 Oktober 2026',
      isoDate: '2026-10-20T13:45:00.000Z',
    },
    {
      id: 'exp-seed-4',
      title: 'Dana Sosial & Kunjungan Sakit',
      vendor: 'Perwakilan Kelas',
      items: [
        { id: 'it-9', itemName: 'Parcel Buah Segar', qty: 1, unitPrice: 125_000 },
        { id: 'it-10', itemName: 'Kartu Ucapan & Transportasi', qty: 1, unitPrice: 45_000 },
      ],
      totalAmount: 170_000,
      dateLabel: 'Jumat, 18 September 2026',
      isoDate: '2026-09-18T10:15:00.000Z',
    },
    {
      id: 'exp-seed-5',
      title: 'Spanduk & Alat Tulis Awal Semester',
      vendor: 'Print Studio',
      items: [
        { id: 'it-11', itemName: 'Cetak Jadwal & Struktur Kelas', qty: 2, unitPrice: 45_000 },
        { id: 'it-12', itemName: 'Map Arsip Bendahara', qty: 4, unitPrice: 10_000 },
      ],
      totalAmount: 130_000,
      dateLabel: 'Rabu, 12 Agustus 2026',
      isoDate: '2026-08-12T15:20:00.000Z',
    },
  ];

  return {
    targetPerMember: DEFAULT_TARGET_PER_MEMBER,
    members: initialMembers,
    incomes: initialIncomes,
    expenses: initialExpenses,
  };
}

export function loadKasState(): KasAppState {
  try {
    const raw = window.localStorage.getItem(KAS_STORAGE_KEY);
    if (!raw) {
      const initial = createInitialKasState();
      saveKasState(initial);
      return initial;
    }
    const parsed = JSON.parse(raw) as Partial<KasAppState>;
    if (
      !parsed ||
      !Array.isArray(parsed.members) ||
      !Array.isArray(parsed.incomes) ||
      !Array.isArray(parsed.expenses)
    ) {
      const initial = createInitialKasState();
      saveKasState(initial);
      return initial;
    }
    return {
      targetPerMember:
        typeof parsed.targetPerMember === 'number' && parsed.targetPerMember > 0
          ? parsed.targetPerMember
          : DEFAULT_TARGET_PER_MEMBER,
      members: parsed.members,
      incomes: parsed.incomes,
      expenses: parsed.expenses,
    };
  } catch {
    return createInitialKasState();
  }
}

export function saveKasState(state: KasAppState): void {
  try {
    window.localStorage.setItem(KAS_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function buildWhatsAppReport(state: KasAppState, currentDate: Date): string {
  const totalIn = state.incomes.reduce((sum, item) => sum + item.amount, 0);
  const totalOut = state.expenses.reduce((sum, item) => sum + item.totalAmount, 0);
  const balance = totalIn - totalOut;
  const memberCollected = state.members.reduce((sum, m) => sum + m.paidAmount, 0);
  const targetTotal = state.members.length * state.targetPerMember;
  const percent = targetTotal > 0 ? Math.min(100, Math.round((memberCollected / targetTotal) * 100)) : 0;

  const paidList = state.members.filter((m) => m.paidAmount >= state.targetPerMember);
  const unpaidList = state.members.filter((m) => m.paidAmount < state.targetPerMember);

  const lines: string[] = [
    '*LAPORAN KAS KELAS DIGITAL*',
    `Tanggal: ${formatFullIndonesianDate(currentDate)}`,
    '',
    '*Ringkasan Keuangan*',
    `• Saldo Kas Aktif: ${formatRupiah(balance)}`,
    `• Total Uang Masuk: ${formatRupiah(totalIn)}`,
    `• Total Uang Keluar: ${formatRupiah(totalOut)}`,
    `• Target Iuran Anggota: ${formatRupiah(memberCollected)} / ${formatRupiah(targetTotal)} (${percent}%)`,
    '',
    `*Daftar Anggota Sudah Lunas (${paidList.length}/${state.members.length})*`,
    ...(paidList.length > 0
      ? paidList.map((m, i) => `${i + 1}. ${m.name} — ${formatRupiah(m.paidAmount)} (Lunas)`)
      : ['Belum ada anggota yang lunas.']),
    '',
    `*Belum Lunas (${unpaidList.length} Anggota)*`,
    ...(unpaidList.length > 0
      ? unpaidList.map((m, i) =>
          m.paidAmount > 0
            ? `${i + 1}. ${m.name} — baru setor ${formatRupiah(m.paidAmount)}`
            : `${i + 1}. ${m.name} — Belum Bayar`,
        )
      : ['Seluruh anggota sudah lunas!']),
  ];

  if (state.expenses.length > 0) {
    lines.push('', '*Pengeluaran Terakhir*');
    for (const exp of state.expenses.slice(0, 3)) {
      const itemsText = exp.items.map((it) => `${it.itemName} (${it.qty}x)`).join(', ');
      lines.push(`• ${exp.title}: ${formatRupiah(exp.totalAmount)} [${itemsText}]`);
    }
  }

  return lines.join('\n');
}
