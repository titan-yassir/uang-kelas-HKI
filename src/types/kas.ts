export type IncomeSourceType = 'iuran' | 'donasi' | 'usaha' | 'lainnya';

export interface KasMember {
  id: string;
  name: string;
  nimOrClass: string;
  paidAmount: number;
  lastPaidDate: string | null; // Formatted Indonesian date: "Senin, 2 Desember 2026"
}

export interface KasIncomeEntry {
  id: string;
  sourceType: IncomeSourceType;
  memberId?: string;
  title: string;
  note: string;
  amount: number;
  dateLabel: string; // "Rabu, 2 Desember 2026"
  isoDate: string; // "2026-12-02T..."
}

export interface KasExpenseItem {
  id: string;
  itemName: string;
  qty: number;
  unitPrice: number;
}

export interface KasExpenseEntry {
  id: string;
  title: string;
  vendor: string;
  items: KasExpenseItem[];
  totalAmount: number;
  dateLabel: string; // "Rabu, 2 Desember 2026"
  isoDate: string; // "2026-12-02T..."
}

export interface KasAppState {
  targetPerMember: number;
  members: KasMember[];
  incomes: KasIncomeEntry[];
  expenses: KasExpenseEntry[];
}

export const KAS_STORAGE_KEY = 'kas_kelas_digital_v1';
export const DEFAULT_TARGET_PER_MEMBER = 100_000;
