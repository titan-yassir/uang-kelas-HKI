import type { Timestamp } from 'firebase/firestore';

export type FinanceCardType = 'virtual' | 'physical';

export type FinanceCategory =
  | 'groceries'
  | 'shopping'
  | 'dining'
  | 'bills'
  | 'transport'
  | 'topup'
  | 'transfer';

export type FinanceSubView = 'home' | 'cards' | 'insights' | 'send' | 'receipt';

export interface FinanceAccountRecord {
  id: string;
  ownerId: string;
  label: string;
  holderName: string;
  last4: string;
  cardType: FinanceCardType;
  balance: number;
  monthlyLimit: number;
  frozen: boolean;
  expiry: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface FinanceTransactionRecord {
  id: string;
  ownerId: string;
  accountId: string;
  title: string;
  category: FinanceCategory;
  direction: 'debit' | 'credit';
  amount: number;
  status: 'completed' | 'reported';
  reference: string;
  note: string;
  location: string;
  occurredAt: number;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface FinanceContactRecord {
  id: string;
  ownerId: string;
  name: string;
  handle: string;
  initials: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}
