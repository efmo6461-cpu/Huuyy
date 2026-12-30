import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, initializeFirestore } from 'firebase/firestore';
import { getAnalytics, isSupported } from 'firebase/analytics';

// Firebase configuration provided by the store owner
const firebaseConfig = {
  apiKey: 'AIzaSyAodPj5vhC7l9FJM-ozCzsApxTkJXcYGkw',
  authDomain: 'brahim-c1f30.firebaseapp.com',
  projectId: 'brahim-c1f30',
  storageBucket: 'brahim-c1f30.firebasestorage.app',
  messagingSenderId: '523584855267',
  appId: '1:523584855267:web:6f7a1cb60b1ee64bb8b9d6',
  measurementId: 'G-WP72SJNZ56',
};

// Initialize Firebase app (singleton guard)
export const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

// Initialize Cloud Firestore with auto-detected long polling for restricted networks/iframes
function createFirestoreDb(firebaseApp) {
  try {
    return initializeFirestore(firebaseApp, {
      experimentalAutoDetectLongPolling: true,
    });
  } catch {
    return getFirestore(firebaseApp);
  }
}

export const db = createFirestoreDb(app);
export const auth = getAuth(app);

// Initialize Analytics safely (skips environments where Analytics is unsupported)
export let analytics = null;
if (typeof window !== 'undefined') {
  isSupported()
    .then((supported) => {
      if (supported) {
        analytics = getAnalytics(app);
      }
    })
    .catch(() => {
      // Ignore analytics errors (e.g., restricted iframe or content blockers)
    });
}

// Structured Firestore operation types for error diagnostics
export const OperationType = {
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write',
};

/**
 * Formats and logs Firestore errors with operation and path context.
 * @param {unknown} error
 * @param {string} operationType
 * @param {string | null} path
 * @returns {never}
 */
export function handleFirestoreError(error, operationType, path) {
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    code:
      error && typeof error === 'object' && 'code' in error
        ? String(error.code)
        : undefined,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw error instanceof Error ? error : new Error(errInfo.error);
}
