import type { Timestamp } from 'firebase/firestore';
import type { FileCategory } from '../types/vault';

export function formatBytes(bytes: number): string {
  if (bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, index);
  return `${value.toLocaleString('id-ID', {
    minimumFractionDigits: index === 0 ? 0 : 1,
    maximumFractionDigits: index === 0 ? 0 : 1,
  })} ${units[index]}`;
}

export function formatIndonesianDate(timestamp: Timestamp | null | undefined): string {
  if (!timestamp) return 'Baru saja';
  const date = timestamp.toDate();
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatIndonesianDateTime(timestamp: Timestamp | null | undefined): string {
  if (!timestamp) return 'Baru saja';
  const date = timestamp.toDate();
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function inferFileCategory(mimeType: string, fileName: string): FileCategory {
  const lowerMime = mimeType.toLowerCase();
  const lowerName = fileName.toLowerCase();

  if (
    lowerMime.startsWith('image/') ||
    lowerMime.startsWith('video/') ||
    lowerMime.startsWith('audio/')
  ) {
    return 'media';
  }

  if (
    lowerMime.includes('zip') ||
    lowerMime.includes('compressed') ||
    lowerMime.includes('archive') ||
    lowerName.endsWith('.zip') ||
    lowerName.endsWith('.rar') ||
    lowerName.endsWith('.7z') ||
    lowerName.endsWith('.tar') ||
    lowerName.endsWith('.gz')
  ) {
    return 'arsip';
  }

  return 'dokumen';
}

export function getCategoryLabel(category: FileCategory): string {
  switch (category) {
    case 'dokumen':
      return 'Dokumen';
    case 'media':
      return 'Gambar & Media';
    case 'arsip':
      return 'Arsip & Lainnya';
  }
}
