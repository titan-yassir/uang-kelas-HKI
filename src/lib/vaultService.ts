import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  VAULT_LIMITS,
  type CategoryStorageBreakdown,
  type DashboardSummary,
  type FileCategory,
  type UserProfileRecord,
  type VaultFileRecord,
} from '../types/vault';
import { db, handleFirestoreError, OperationType } from './firebase';

function sanitizeDisplayName(user: User): string {
  const raw = user.displayName?.trim() || user.email?.split('@')[0] || 'Pengguna';
  return raw.slice(0, VAULT_LIMITS.MAX_DISPLAY_NAME_LENGTH);
}

function resolveProvider(user: User): 'password' | 'google.com' {
  const hasGoogle = user.providerData.some((p) => p.providerId === 'google.com');
  return hasGoogle ? 'google.com' : 'password';
}

export async function ensureUserProfile(user: User): Promise<void> {
  if (!user.emailVerified) return;

  const userPath = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);
  const displayName = sanitizeDisplayName(user);
  const email = (user.email || '').slice(0, 254);
  const provider = resolveProvider(user);

  try {
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      await setDoc(userRef, {
        uid: user.uid,
        displayName,
        email,
        provider,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const existing = snap.data() as Partial<UserProfileRecord>;
      if (user.displayName && existing.displayName !== displayName) {
        await updateDoc(userRef, {
          displayName,
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export function subscribeToUserProfile(
  uid: string,
  onData: (profile: UserProfileRecord | null) => void,
): Unsubscribe {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);

  return onSnapshot(
    ref,
    (snapshot) => {
      if (snapshot.exists()) {
        onData(snapshot.data() as UserProfileRecord);
      } else {
        onData(null);
      }
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    },
  );
}

export async function updateUserProfileName(uid: string, displayName: string): Promise<void> {
  const cleanName = displayName.trim().slice(0, VAULT_LIMITS.MAX_DISPLAY_NAME_LENGTH);
  if (!cleanName) {
    throw new Error('Nama lengkap tidak boleh kosong.');
  }
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);

  try {
    await updateDoc(ref, {
      displayName: cleanName,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeToUserFiles(
  uid: string,
  onData: (files: VaultFileRecord[]) => void,
): Unsubscribe {
  const path = `users/${uid}/files`;
  const q = query(
    collection(db, 'users', uid, 'files'),
    where('ownerId', '==', uid),
    orderBy('createdAt', 'desc'),
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => d.data() as VaultFileRecord);
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    },
  );
}

function uploadFileBinary(
  token: string,
  file: File,
  onProgress?: (percent: number) => void,
): Promise<{ storageKey: string; originalName: string; mimeType: string; size: number }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/files/upload');
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      try {
        const parsed = JSON.parse(xhr.responseText || '{}') as {
          error?: string;
          storageKey?: string;
          originalName?: string;
          mimeType?: string;
          size?: number;
        };
        if (xhr.status >= 200 && xhr.status < 300 && parsed.storageKey) {
          resolve({
            storageKey: parsed.storageKey,
            originalName: parsed.originalName || file.name,
            mimeType: parsed.mimeType || file.type || 'application/octet-stream',
            size: typeof parsed.size === 'number' ? parsed.size : file.size,
          });
        } else {
          reject(new Error(parsed.error || 'Gagal mengunggah file ke server.'));
        }
      } catch {
        reject(new Error('Respons server tidak valid saat mengunggah file.'));
      }
    };

    xhr.onerror = () => {
      reject(new Error('Koneksi terputus saat mengunggah file.'));
    };

    const formData = new FormData();
    formData.append('file', file);
    xhr.send(formData);
  });
}

export async function uploadVaultFile(
  user: User,
  file: File,
  customName: string,
  category: FileCategory,
  notes: string,
  onProgress?: (percent: number) => void,
): Promise<void> {
  if (file.size > VAULT_LIMITS.MAX_FILE_SIZE_BYTES) {
    throw new Error('Ukuran file melebihi batas maksimal 20 MB.');
  }

  await ensureUserProfile(user);
  const token = await user.getIdToken();
  const uploaded = await uploadFileBinary(token, file, onProgress);

  const fileId = crypto.randomUUID();
  const filePath = `users/${user.uid}/files/${fileId}`;
  const cleanName = (customName.trim() || uploaded.originalName || 'dokumen').slice(
    0,
    VAULT_LIMITS.MAX_FILE_NAME_LENGTH,
  );
  const cleanMime = (uploaded.mimeType || 'application/octet-stream').slice(
    0,
    VAULT_LIMITS.MAX_MIME_TYPE_LENGTH,
  );
  const cleanNotes = notes.trim().slice(0, VAULT_LIMITS.MAX_NOTES_LENGTH);

  try {
    await setDoc(doc(db, 'users', user.uid, 'files', fileId), {
      id: fileId,
      ownerId: user.uid,
      name: cleanName,
      mimeType: cleanMime,
      size: uploaded.size,
      category,
      storageKey: uploaded.storageKey,
      notes: cleanNotes,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    // Clean up orphaned server file if Firestore write failed
    await fetch(`/api/files/${encodeURIComponent(uploaded.storageKey)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    }).catch(() => undefined);
    handleFirestoreError(error, OperationType.CREATE, filePath);
  }
}

export async function updateVaultFileMetadata(
  uid: string,
  fileId: string,
  updates: { name: string; category: FileCategory; notes: string },
): Promise<void> {
  const cleanName = updates.name.trim().slice(0, VAULT_LIMITS.MAX_FILE_NAME_LENGTH);
  if (!cleanName) {
    throw new Error('Nama file tidak boleh kosong.');
  }
  const cleanNotes = updates.notes.trim().slice(0, VAULT_LIMITS.MAX_NOTES_LENGTH);
  const filePath = `users/${uid}/files/${fileId}`;

  try {
    await updateDoc(doc(db, 'users', uid, 'files', fileId), {
      name: cleanName,
      category: updates.category,
      notes: cleanNotes,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, filePath);
  }
}

export async function deleteVaultFile(user: User, file: VaultFileRecord): Promise<void> {
  const filePath = `users/${user.uid}/files/${file.id}`;
  const token = await user.getIdToken();

  try {
    await deleteDoc(doc(db, 'users', user.uid, 'files', file.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, filePath);
  }

  const res = await fetch(`/api/files/${encodeURIComponent(file.storageKey)}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok && res.status !== 404) {
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error || 'Gagal menghapus berkas dari penyimpanan.');
  }
}

export async function fetchVaultFileBlob(user: User, storageKey: string): Promise<Blob> {
  const token = await user.getIdToken();
  const res = await fetch(`/api/files/${encodeURIComponent(storageKey)}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error || 'Gagal mengambil file dari brankas.');
  }

  return res.blob();
}

export async function fetchDashboardSummary(user: User): Promise<DashboardSummary> {
  const token = await user.getIdToken();
  const res = await fetch('/api/dashboard/summary', {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error || 'Gagal memuat ringkasan dasbor.');
  }

  return (await res.json()) as DashboardSummary;
}

export function computeCategoryBreakdown(files: VaultFileRecord[]): CategoryStorageBreakdown[] {
  const configs: { category: FileCategory; label: string }[] = [
    { category: 'dokumen', label: 'Dokumen' },
    { category: 'media', label: 'Gambar & Media' },
    { category: 'arsip', label: 'Arsip & Lainnya' },
  ];

  return configs.map(({ category, label }) => {
    const matching = files.filter((f) => f.category === category);
    const bytes = matching.reduce((sum, f) => sum + (f.size || 0), 0);
    const percentageOfQuota = Math.min(
      100,
      Math.round((bytes / VAULT_LIMITS.MAX_USER_QUOTA_BYTES) * 1000) / 10,
    );
    return {
      category,
      label,
      count: matching.length,
      bytes,
      percentageOfQuota,
    };
  });
}

