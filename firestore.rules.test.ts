import assert from 'node:assert/strict';

interface AuthContext {
  uid: string;
  emailVerified: boolean;
}

interface DirtyPayloadCase {
  name: string;
  auth: AuthContext | null;
  path: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  parentExists?: boolean;
  payload?: Record<string, unknown>;
  expectedDecision: 'PERMISSION_DENIED';
}

const VALID_ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;

function isAllowedBySpec(testCase: DirtyPayloadCase): boolean {
  const parts = testCase.path.split('/').filter(Boolean);
  if (!testCase.auth) return false;

  // /users
  if (parts.length === 1 && parts[0] === 'users' && testCase.operation === 'list') {
    return false;
  }

  // /users/{userId}
  if (parts.length === 2 && parts[0] === 'users') {
    const userId = parts[1];
    if (!VALID_ID_REGEX.test(userId) || testCase.auth.uid !== userId) return false;
    if (testCase.operation === 'get') return true;
    if (!testCase.auth.emailVerified) return false;
    if (testCase.operation === 'create' && testCase.payload) {
      const allowed = new Set(['uid', 'displayName', 'email', 'provider', 'createdAt', 'updatedAt']);
      return Object.keys(testCase.payload).every((k) => allowed.has(k));
    }
    return false;
  }

  // /users/{userId}/files or /users/{userId}/files/{fileId}
  if (parts[0] === 'users' && parts[2] === 'files') {
    const userId = parts[1];
    if (testCase.auth.uid !== userId) return false;
    if (testCase.operation === 'list') return testCase.auth.uid === userId;
    const fileId = parts[3];
    if (!fileId || !VALID_ID_REGEX.test(userId) || !VALID_ID_REGEX.test(fileId)) return false;
    if (!testCase.auth.emailVerified) return false;
    if (!testCase.parentExists) return false;
    if (testCase.operation === 'create' && testCase.payload) {
      if (testCase.payload.ownerId !== testCase.auth.uid) return false;
      if (typeof testCase.payload.size !== 'number' || testCase.payload.size > 20971520) return false;
      if (typeof testCase.payload.notes === 'string' && testCase.payload.notes.length > 500) return false;
      if (testCase.payload.createdAt !== 'SERVER_TIME') return false;
      return true;
    }
    if (testCase.operation === 'update' && testCase.payload) {
      const mutable = new Set(['name', 'category', 'notes', 'updatedAt']);
      return Object.keys(testCase.payload).every((k) => mutable.has(k));
    }
  }

  return false;
}

export const dirtyDozenPayloads: DirtyPayloadCase[] = [
  {
    name: '1. Unauthenticated read',
    auth: null,
    path: '/users/u1/files/f1',
    operation: 'get',
    expectedDecision: 'PERMISSION_DENIED',
  },
  {
    name: '2. Cross-user profile read',
    auth: { uid: 'u2', emailVerified: true },
    path: '/users/u1',
    operation: 'get',
    expectedDecision: 'PERMISSION_DENIED',
  },
  {
    name: '3. User enumeration list',
    auth: { uid: 'u1', emailVerified: true },
    path: '/users',
    operation: 'list',
    expectedDecision: 'PERMISSION_DENIED',
  },
  {
    name: '4. Cross-user file list',
    auth: { uid: 'u2', emailVerified: true },
    path: '/users/u1/files',
    operation: 'list',
    expectedDecision: 'PERMISSION_DENIED',
  },
  {
    name: '5. Identity spoofing on create',
    auth: { uid: 'u1', emailVerified: true },
    path: '/users/u1/files/f1',
    operation: 'create',
    parentExists: true,
    payload: { ownerId: 'u2', size: 1024, createdAt: 'SERVER_TIME' },
    expectedDecision: 'PERMISSION_DENIED',
  },
  {
    name: '6. Shadow field injection',
    auth: { uid: 'u1', emailVerified: true },
    path: '/users/u1',
    operation: 'create',
    payload: { uid: 'u1', isAdmin: true },
    expectedDecision: 'PERMISSION_DENIED',
  },
  {
    name: '7. Unverified email write',
    auth: { uid: 'u1', emailVerified: false },
    path: '/users/u1/files/f1',
    operation: 'create',
    parentExists: true,
    payload: { ownerId: 'u1', size: 1024, createdAt: 'SERVER_TIME' },
    expectedDecision: 'PERMISSION_DENIED',
  },
  {
    name: '8. Path variable poisoning',
    auth: { uid: 'u1', emailVerified: true },
    path: '/users/u1/files/..invalid..id',
    operation: 'create',
    parentExists: true,
    payload: { ownerId: 'u1', size: 1024, createdAt: 'SERVER_TIME' },
    expectedDecision: 'PERMISSION_DENIED',
  },
  {
    name: '9. Client timestamp forgery',
    auth: { uid: 'u1', emailVerified: true },
    path: '/users/u1/files/f1',
    operation: 'create',
    parentExists: true,
    payload: { ownerId: 'u1', size: 1024, createdAt: '2020-01-01T00:00:00Z' },
    expectedDecision: 'PERMISSION_DENIED',
  },
  {
    name: '10. Immutable field mutation on update',
    auth: { uid: 'u1', emailVerified: true },
    path: '/users/u1/files/f1',
    operation: 'update',
    parentExists: true,
    payload: { storageKey: 'hijacked_key', updatedAt: 'SERVER_TIME' },
    expectedDecision: 'PERMISSION_DENIED',
  },
  {
    name: '11. Oversized file metadata',
    auth: { uid: 'u1', emailVerified: true },
    path: '/users/u1/files/f1',
    operation: 'create',
    parentExists: true,
    payload: { ownerId: 'u1', size: 999999999, notes: 'x'.repeat(2000), createdAt: 'SERVER_TIME' },
    expectedDecision: 'PERMISSION_DENIED',
  },
  {
    name: '12. Orphaned file write without parent user profile',
    auth: { uid: 'u1', emailVerified: true },
    path: '/users/u1/files/f1',
    operation: 'create',
    parentExists: false,
    payload: { ownerId: 'u1', size: 1024, createdAt: 'SERVER_TIME' },
    expectedDecision: 'PERMISSION_DENIED',
  },
];

export function verifyDirtyDozenDenied(): void {
  for (const testCase of dirtyDozenPayloads) {
    const allowed = isAllowedBySpec(testCase);
    assert.equal(allowed, false, `Expected PERMISSION_DENIED for ${testCase.name}`);
  }
}
