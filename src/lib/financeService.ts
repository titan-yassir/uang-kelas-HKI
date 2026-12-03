import type { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import type {
  FinanceAccountRecord,
  FinanceCardType,
  FinanceCategory,
  FinanceContactRecord,
  FinanceTransactionRecord,
} from '../types/finance';
import { db, handleFirestoreError, OperationType } from './firebase';
import { ensureUserProfile } from './vaultService';

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function getFinanceCategoryLabel(category: FinanceCategory): string {
  switch (category) {
    case 'groceries':
      return 'Belanja Harian';
    case 'shopping':
      return 'Belanja';
    case 'dining':
      return 'Kuliner';
    case 'bills':
      return 'Tagihan';
    case 'transport':
      return 'Transportasi';
    case 'topup':
      return 'Isi Saldo';
    case 'transfer':
      return 'Transfer';
  }
}

export function formatRelativeTime(ms: number): string {
  const diffMs = Date.now() - ms;
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const date = new Date(ms);
  const timeStr = new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);

  if (diffHours < 24 && new Date().getDate() === date.getDate()) {
    return `Hari ini, ${timeStr}`;
  }
  if (diffHours < 48) {
    return `Kemarin, ${timeStr}`;
  }
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export async function ensureFinanceSeeded(user: User): Promise<void> {
  if (!user.emailVerified) return;

  await ensureUserProfile(user);

  const accountsPath = `users/${user.uid}/financeAccounts`;
  const accountsQuery = query(
    collection(db, 'users', user.uid, 'financeAccounts'),
    where('ownerId', '==', user.uid),
  );

  let existingSnap;
  try {
    existingSnap = await getDocs(accountsQuery);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, accountsPath);
  }

  if (!existingSnap.empty) return;

  const holderName = (user.displayName?.trim() || user.email?.split('@')[0] || 'Pengguna').slice(
    0,
    100,
  );
  const batch = writeBatch(db);
  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;

  const mainCardId = 'acc_main_4921';
  const physCardId = 'acc_phys_8314';

  batch.set(doc(db, 'users', user.uid, 'financeAccounts', mainCardId), {
    id: mainCardId,
    ownerId: user.uid,
    label: 'Akun Utama · Cedar',
    holderName,
    last4: '4921',
    cardType: 'virtual',
    balance: 12480.75,
    monthlyLimit: 3000,
    frozen: false,
    expiry: '08/29',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'users', user.uid, 'financeAccounts', physCardId), {
    id: physCardId,
    ownerId: user.uid,
    label: 'Kartu Fisik Emerald',
    holderName,
    last4: '8314',
    cardType: 'physical',
    balance: 3250.0,
    monthlyLimit: 5000,
    frozen: false,
    expiry: '11/28',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  const contacts = [
    { id: 'cnt_noah', name: 'Noah Bennett', handle: '@noahbennett · Cedar', initials: 'NB' },
    { id: 'cnt_mia', name: 'Mia Tan', handle: '@miatan · Cedar', initials: 'MT' },
    { id: 'cnt_theo', name: 'Theo Pratama', handle: '@theopratama · Cedar', initials: 'TP' },
    { id: 'cnt_priya', name: 'Priya Nair', handle: '@priyanair · Cedar', initials: 'PN' },
  ];

  for (const c of contacts) {
    batch.set(doc(db, 'users', user.uid, 'contacts', c.id), {
      id: c.id,
      ownerId: user.uid,
      name: c.name,
      handle: c.handle,
      initials: c.initials,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  const starterTx: Omit<FinanceTransactionRecord, 'createdAt' | 'updatedAt'>[] = [
    {
      id: 'tx_seed_1',
      ownerId: user.uid,
      accountId: mainCardId,
      title: 'Verde Market',
      category: 'groceries',
      direction: 'debit',
      amount: 64.2,
      status: 'completed',
      reference: 'CDR-8842190',
      note: 'Belanja kebutuhan mingguan',
      location: '5th & Elm · Portland, OR',
      occurredAt: now - 2 * 60 * 60 * 1000,
    },
    {
      id: 'tx_seed_2',
      ownerId: user.uid,
      accountId: mainCardId,
      title: 'Nimbus Music',
      category: 'bills',
      direction: 'debit',
      amount: 9.99,
      status: 'completed',
      reference: 'CDR-8841024',
      note: 'Langganan bulanan',
      location: 'Penagihan Otomatis',
      occurredAt: now - 1 * day,
    },
    {
      id: 'tx_seed_3',
      ownerId: user.uid,
      accountId: mainCardId,
      title: 'Aureus Fuel',
      category: 'transport',
      direction: 'debit',
      amount: 48.1,
      status: 'completed',
      reference: 'CDR-8839412',
      note: 'Pengisian bahan bakar',
      location: 'Stasiun Pusat',
      occurredAt: now - 2 * day,
    },
    {
      id: 'tx_seed_4',
      ownerId: user.uid,
      accountId: mainCardId,
      title: 'Bistro Botanica',
      category: 'dining',
      direction: 'debit',
      amount: 138.0,
      status: 'completed',
      reference: 'CDR-8837801',
      note: 'Makan malam bersama klien',
      location: 'Downtown District',
      occurredAt: now - 2 * day - 4 * 60 * 60 * 1000,
    },
    {
      id: 'tx_seed_5',
      ownerId: user.uid,
      accountId: mainCardId,
      title: 'Solstice Goods',
      category: 'shopping',
      direction: 'debit',
      amount: 514.1,
      status: 'completed',
      reference: 'CDR-8835119',
      note: 'Perlengkapan kerja',
      location: 'Toko Daring',
      occurredAt: now - 3 * day,
    },
    {
      id: 'tx_seed_6',
      ownerId: user.uid,
      accountId: mainCardId,
      title: 'FreshHarvest Co.',
      category: 'groceries',
      direction: 'debit',
      amount: 748.2,
      status: 'completed',
      reference: 'CDR-8832904',
      note: 'Persediaan bulanan',
      location: 'Market Square',
      occurredAt: now - 4 * day,
    },
    {
      id: 'tx_seed_7',
      ownerId: user.uid,
      accountId: mainCardId,
      title: 'Utilities & Fiber',
      category: 'bills',
      direction: 'debit',
      amount: 350.21,
      status: 'completed',
      reference: 'CDR-8830118',
      note: 'Tagihan listrik & internet',
      location: 'Pembayaran Tagihan',
      occurredAt: now - 5 * day,
    },
    {
      id: 'tx_seed_8',
      ownerId: user.uid,
      accountId: mainCardId,
      title: 'Atelier Cafe',
      category: 'dining',
      direction: 'debit',
      amount: 300.0,
      status: 'completed',
      reference: 'CDR-8828410',
      note: 'Katering rapat tim',
      location: 'Westside Avenue',
      occurredAt: now - 5 * day - 2 * 60 * 60 * 1000,
    },
  ];

  for (const tx of starterTx) {
    batch.set(doc(db, 'users', user.uid, 'transactions', tx.id), {
      ...tx,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, accountsPath);
  }
}

export function subscribeToFinanceAccounts(
  uid: string,
  onData: (accounts: FinanceAccountRecord[]) => void,
): Unsubscribe {
  const path = `users/${uid}/financeAccounts`;
  const q = query(
    collection(db, 'users', uid, 'financeAccounts'),
    where('ownerId', '==', uid),
    orderBy('createdAt', 'asc'),
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => d.data() as FinanceAccountRecord));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    },
  );
}

export function subscribeToFinanceTransactions(
  uid: string,
  onData: (transactions: FinanceTransactionRecord[]) => void,
): Unsubscribe {
  const path = `users/${uid}/transactions`;
  const q = query(
    collection(db, 'users', uid, 'transactions'),
    where('ownerId', '==', uid),
    orderBy('occurredAt', 'desc'),
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => d.data() as FinanceTransactionRecord));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    },
  );
}

export function subscribeToFinanceContacts(
  uid: string,
  onData: (contacts: FinanceContactRecord[]) => void,
): Unsubscribe {
  const path = `users/${uid}/contacts`;
  const q = query(
    collection(db, 'users', uid, 'contacts'),
    where('ownerId', '==', uid),
    orderBy('createdAt', 'asc'),
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => d.data() as FinanceContactRecord));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    },
  );
}

function generateReference(): string {
  const num = Math.floor(1000000 + Math.random() * 9000000);
  return `CDR-${num}`;
}

export async function topUpAccount(
  uid: string,
  accountId: string,
  amount: number,
  note: string,
): Promise<FinanceTransactionRecord> {
  if (!Number.isFinite(amount) || amount <= 0 || amount > 100000000) {
    throw new Error('Jumlah top up tidak valid.');
  }
  const txId = `tx_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
  const accountRef = doc(db, 'users', uid, 'financeAccounts', accountId);
  const txRef = doc(db, 'users', uid, 'transactions', txId);
  const cleanNote = note.trim().slice(0, 240) || 'Isi saldo instan';
  const reference = generateReference();
  const occurredAt = Date.now();

  try {
    await runTransaction(db, async (transaction) => {
      const accSnap = await transaction.get(accountRef);
      if (!accSnap.exists()) {
        throw new Error('Akun tidak ditemukan.');
      }
      const acc = accSnap.data() as FinanceAccountRecord;
      const newBalance = Math.round((acc.balance + amount) * 100) / 100;

      transaction.update(accountRef, {
        balance: newBalance,
        updatedAt: serverTimestamp(),
      });

      transaction.set(txRef, {
        id: txId,
        ownerId: uid,
        accountId,
        title: 'Top Up Saldo',
        category: 'topup',
        direction: 'credit',
        amount: Math.round(amount * 100) / 100,
        status: 'completed',
        reference,
        note: cleanNote,
        location: 'Transfer Masuk Instan',
        occurredAt,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    if (error instanceof Error && error.message.includes('Akun tidak ditemukan')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/transactions/${txId}`);
  }

  return {
    id: txId,
    ownerId: uid,
    accountId,
    title: 'Top Up Saldo',
    category: 'topup',
    direction: 'credit',
    amount: Math.round(amount * 100) / 100,
    status: 'completed',
    reference,
    note: cleanNote,
    location: 'Transfer Masuk Instan',
    occurredAt,
    createdAt: null,
    updatedAt: null,
  };
}

export async function sendOrPayMoney(
  uid: string,
  accountId: string,
  title: string,
  category: FinanceCategory,
  amount: number,
  note: string,
  location: string,
): Promise<FinanceTransactionRecord> {
  if (!Number.isFinite(amount) || amount <= 0 || amount > 100000000) {
    throw new Error('Nominal transaksi harus lebih dari 0.');
  }
  const cleanTitle = title.trim().slice(0, 120);
  if (!cleanTitle) {
    throw new Error('Nama penerima atau merchant wajib diisi.');
  }

  const txId = `tx_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
  const accountRef = doc(db, 'users', uid, 'financeAccounts', accountId);
  const txRef = doc(db, 'users', uid, 'transactions', txId);
  const cleanNote = note.trim().slice(0, 240);
  const cleanLocation = location.trim().slice(0, 120) || 'Transfer Instan Cedar';
  const reference = generateReference();
  const occurredAt = Date.now();
  const roundedAmount = Math.round(amount * 100) / 100;

  try {
    await runTransaction(db, async (transaction) => {
      const accSnap = await transaction.get(accountRef);
      if (!accSnap.exists()) {
        throw new Error('Akun kartu tidak ditemukan.');
      }
      const acc = accSnap.data() as FinanceAccountRecord;
      if (acc.frozen) {
        throw new Error('Kartu sedang dibekukan. Aktifkan kembali kartu untuk bertransaksi.');
      }
      if (acc.balance < roundedAmount) {
        throw new Error('Saldo tidak mencukupi untuk transaksi ini.');
      }
      const newBalance = Math.round((acc.balance - roundedAmount) * 100) / 100;

      transaction.update(accountRef, {
        balance: newBalance,
        updatedAt: serverTimestamp(),
      });

      transaction.set(txRef, {
        id: txId,
        ownerId: uid,
        accountId,
        title: cleanTitle,
        category,
        direction: 'debit',
        amount: roundedAmount,
        status: 'completed',
        reference,
        note: cleanNote,
        location: cleanLocation,
        occurredAt,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message.includes('Saldo tidak mencukupi') ||
        error.message.includes('dibekukan') ||
        error.message.includes('tidak ditemukan'))
    ) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/transactions/${txId}`);
  }

  return {
    id: txId,
    ownerId: uid,
    accountId,
    title: cleanTitle,
    category,
    direction: 'debit',
    amount: roundedAmount,
    status: 'completed',
    reference,
    note: cleanNote,
    location: cleanLocation,
    occurredAt,
    createdAt: null,
    updatedAt: null,
  };
}

export async function createFinanceCard(
  uid: string,
  holderName: string,
  label: string,
  cardType: FinanceCardType,
  monthlyLimit: number,
): Promise<void> {
  const cardId = `acc_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`;
  const last4 = String(Math.floor(1000 + Math.random() * 9000));
  const cleanLabel = label.trim().slice(0, 80) || (cardType === 'virtual' ? 'Kartu Virtual Baru' : 'Kartu Fisik Baru');
  const cleanHolder = holderName.trim().slice(0, 100) || 'Pemilik Akun';
  const safeLimit = Math.max(100, Math.min(1000000, Math.round(monthlyLimit)));

  try {
    await setDoc(doc(db, 'users', uid, 'financeAccounts', cardId), {
      id: cardId,
      ownerId: uid,
      label: cleanLabel,
      holderName: cleanHolder,
      last4,
      cardType,
      balance: 1000,
      monthlyLimit: safeLimit,
      frozen: false,
      expiry: '12/29',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `users/${uid}/financeAccounts/${cardId}`);
  }
}

export async function toggleFreezeCard(
  uid: string,
  accountId: string,
  frozen: boolean,
): Promise<void> {
  const path = `users/${uid}/financeAccounts/${accountId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'financeAccounts', accountId), {
      frozen,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateCardMonthlyLimit(
  uid: string,
  accountId: string,
  monthlyLimit: number,
): Promise<void> {
  const safeLimit = Math.max(100, Math.min(1000000, Math.round(monthlyLimit)));
  const path = `users/${uid}/financeAccounts/${accountId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'financeAccounts', accountId), {
      monthlyLimit: safeLimit,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function reportFinanceTransaction(uid: string, transactionId: string): Promise<void> {
  const path = `users/${uid}/transactions/${transactionId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'transactions', transactionId), {
      status: 'reported',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function addFinanceContact(
  uid: string,
  name: string,
  handle: string,
): Promise<void> {
  const cleanName = name.trim().slice(0, 80);
  if (!cleanName) throw new Error('Nama kontak wajib diisi.');
  const cleanHandle = handle.trim().slice(0, 80) || `@${cleanName.toLowerCase().replace(/\s+/g, '')} · Cedar`;
  const parts = cleanName.split(/\s+/).filter(Boolean);
  const initials =
    parts.length >= 2
      ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
      : cleanName.slice(0, 2).toUpperCase();

  const contactId = `cnt_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`;
  try {
    await setDoc(doc(db, 'users', uid, 'contacts', contactId), {
      id: contactId,
      ownerId: uid,
      name: cleanName,
      handle: cleanHandle,
      initials,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `users/${uid}/contacts/${contactId}`);
  }
}
