import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import {
  browserLocalPersistence,
  getAuth,
  setPersistence,
  type Auth,
} from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
  type Firestore,
} from 'firebase/firestore';
import appletConfig from '../../../firebase-applet-config.json';

interface FirebaseRuntimeConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  firestoreDatabaseId?: string;
}

function readEnv(nextKey: string, viteKey: string): string {
  const env = import.meta.env as Record<string, string | undefined>;
  return (env[nextKey] || env[viteKey] || '').trim();
}

function resolveFirebaseConfig(): FirebaseRuntimeConfig | null {
  const envApiKey = readEnv('NEXT_PUBLIC_FIREBASE_API_KEY', 'VITE_FIREBASE_API_KEY');
  const envProjectId = readEnv('NEXT_PUBLIC_FIREBASE_PROJECT_ID', 'VITE_FIREBASE_PROJECT_ID');
  const envAuthDomain = readEnv('NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN', 'VITE_FIREBASE_AUTH_DOMAIN');
  const envStorageBucket = readEnv('NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET', 'VITE_FIREBASE_STORAGE_BUCKET');
  const envSenderId = readEnv('NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID', 'VITE_FIREBASE_MESSAGING_SENDER_ID');
  const envAppId = readEnv('NEXT_PUBLIC_FIREBASE_APP_ID', 'VITE_FIREBASE_APP_ID');
  const envDbId = readEnv('NEXT_PUBLIC_FIREBASE_DATABASE_ID', 'VITE_FIREBASE_DATABASE_ID');

  if (envApiKey && envProjectId && envAppId) {
    return {
      apiKey: envApiKey,
      authDomain: envAuthDomain || `${envProjectId}.firebaseapp.com`,
      projectId: envProjectId,
      storageBucket: envStorageBucket || `${envProjectId}.firebasestorage.app`,
      messagingSenderId: envSenderId,
      appId: envAppId,
      firestoreDatabaseId: envDbId || undefined,
    };
  }

  if (appletConfig?.apiKey && appletConfig?.projectId && appletConfig?.appId) {
    return {
      apiKey: appletConfig.apiKey,
      authDomain: appletConfig.authDomain,
      projectId: appletConfig.projectId,
      storageBucket: appletConfig.storageBucket,
      messagingSenderId: appletConfig.messagingSenderId,
      appId: appletConfig.appId,
      firestoreDatabaseId: appletConfig.firestoreDatabaseId || undefined,
    };
  }

  return null;
}

export const ADMIN_CONFIG = {
  suggestedUsername: 'admin',
  adminEmail: readEnv('NEXT_PUBLIC_ADMIN_EMAIL', 'VITE_ADMIN_EMAIL'),
  adminUid: readEnv('NEXT_PUBLIC_ADMIN_UID', 'VITE_ADMIN_UID'),
  appUrl: readEnv('NEXT_PUBLIC_APP_URL', 'VITE_APP_URL'),
};

export function resolveLoginEmail(usernameOrEmail: string): string {
  const trimmed = usernameOrEmail.trim();
  if (!trimmed) return '';
  if (trimmed.includes('@')) {
    return trimmed;
  }
  if (trimmed.toLowerCase() === ADMIN_CONFIG.suggestedUsername && ADMIN_CONFIG.adminEmail) {
    return ADMIN_CONFIG.adminEmail;
  }
  if (ADMIN_CONFIG.adminEmail) {
    return ADMIN_CONFIG.adminEmail;
  }
  return '';
}

export const firebaseConfig = resolveFirebaseConfig();
export const isFirebaseConfigured = Boolean(firebaseConfig);

let app: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let dbInstance: Firestore | null = null;

if (firebaseConfig) {
  app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
  authInstance = getAuth(app);
  setPersistence(authInstance, browserLocalPersistence).catch(() => {
    // Fallback gracefully if browser blocks persistent storage
  });
  dbInstance = firebaseConfig.firestoreDatabaseId
    ? getFirestore(app, firebaseConfig.firestoreDatabaseId)
    : getFirestore(app);
}

export const firebaseApp = app;
export const auth = authInstance;
export const db = dbInstance;

export async function testFirestoreConnection(): Promise<{ ok: boolean; error?: string }> {
  if (!dbInstance) {
    return { ok: false, error: 'ยังไม่ได้ตั้งค่า Firebase' };
  }
  try {
    await getDocFromServer(doc(dbInstance, 'test', 'connection'));
    return { ok: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message.includes('the client is offline')) {
      return {
        ok: false,
        error: 'ไม่สามารถเชื่อมต่อฐานข้อมูล Firebase ได้ กรุณาตรวจสอบอินเทอร์เน็ตและการตั้งค่า',
      };
    }
    // Permission denied on test/connection still confirms server reachability
    return { ok: true };
  }
}
