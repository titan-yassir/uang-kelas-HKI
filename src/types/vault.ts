import type { Timestamp } from 'firebase/firestore';

export type FileCategory = 'dokumen' | 'media' | 'arsip';

export type NavSection = 'dasbor' | 'keuangan' | 'semua' | 'dokumen' | 'media' | 'arsip' | 'akun';

export const VAULT_LIMITS = {
  MAX_DISPLAY_NAME_LENGTH: 100,
  MAX_FILE_NAME_LENGTH: 255,
  MAX_MIME_TYPE_LENGTH: 128,
  MAX_NOTES_LENGTH: 500,
  MAX_FILE_SIZE_BYTES: 20 * 1024 * 1024, // 20 MB
  MAX_USER_QUOTA_BYTES: 100 * 1024 * 1024, // 100 MB
  SAFE_ID_REGEX: /^[a-zA-Z0-9_-]{1,128}$/,
} as const;

export interface UserProfileRecord {
  uid: string;
  displayName: string;
  email: string;
  provider: 'password' | 'google.com';
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface VaultFileRecord {
  id: string;
  ownerId: string;
  name: string;
  mimeType: string;
  size: number;
  category: FileCategory;
  storageKey: string;
  notes: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface DiskSummaryItem {
  storageKey: string;
  originalName: string;
  mimeType: string;
  size: number;
  createdAt: string;
}

export interface DashboardSummary {
  usedBytes: number;
  quotaBytes: number;
  remainingBytes: number;
  usagePercentage: number;
  storedObjectCount: number;
  recentDiskFiles: DiskSummaryItem[];
}

export interface CategoryStorageBreakdown {
  category: FileCategory;
  label: string;
  count: number;
  bytes: number;
  percentageOfQuota: number;
}
