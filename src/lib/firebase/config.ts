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

export interface FirebaseRuntimeConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  firestoreDatabaseId: string;
}

export type EnvRecord = Record<string, string | undefined>;

function readEnvFromSources(
  nextKey: string,
  viteKey: string,
  overrideEnv?: EnvRecord
): string {
  if (overrideEnv) {
    return (overrideEnv[nextKey] || overrideEnv[viteKey] || '').trim();
  }
  const metaEnv =
    ((import.meta as unknown as { env?: EnvRecord }).env) ?? {};
  const procEnv =
    (globalThis as unknown as { process?: { env?: EnvRecord } }).process?.env ?? {};
  return (
    metaEnv[nextKey] ||
    metaEnv[viteKey] ||
    procEnv[nextKey] ||
    procEnv[viteKey] ||
    ''
  ).trim();
}

export function resolveFirebaseRuntimeConfig(overrideEnv?: EnvRecord): {
  config: FirebaseRuntimeConfig | null;
  error: string | null;
} {
  const envApiKey = readEnvFromSources('NEXT_PUBLIC_FIREBASE_API_KEY', 'VITE_FIREBASE_API_KEY', overrideEnv);
  const envProjectId = readEnvFromSources('NEXT_PUBLIC_FIREBASE_PROJECT_ID', 'VITE_FIREBASE_PROJECT_ID', overrideEnv);
  const envAuthDomain = readEnvFromSources('NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN', 'VITE_FIREBASE_AUTH_DOMAIN', overrideEnv);
  const envStorageBucket = readEnvFromSources('NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET', 'VITE_FIREBASE_STORAGE_BUCKET', overrideEnv);
  const envSenderId = readEnvFromSources('NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID', 'VITE_FIREBASE_MESSAGING_SENDER_ID', overrideEnv);
  const envAppId = readEnvFromSources('NEXT_PUBLIC_FIREBASE_APP_ID', 'VITE_FIREBASE_APP_ID', overrideEnv);
  const envDbId = readEnvFromSources('NEXT_PUBLIC_FIREBASE_DATABASE_ID', 'VITE_FIREBASE_DATABASE_ID', overrideEnv);

  const hasAnyEnvConfig = Boolean(
    envApiKey ||
      envProjectId ||
      envAuthDomain ||
      envStorageBucket ||
      envSenderId ||
      envAppId ||
      envDbId
  );

  // When environment variables are provided (e.g. Vercel / .env.local),
  // require explicit NEXT_PUBLIC_FIREBASE_DATABASE_ID and never fall back to "(default)"
  // or a different project's firebase-applet-config.json.
  if (hasAnyEnvConfig) {
    if (!envDbId) {
      return {
        config: null,
        error: 'Firebase Database ID is not configured (กรุณาตั้งค่า NEXT_PUBLIC_FIREBASE_DATABASE_ID)',
      };
    }
    if (!envApiKey || !envProjectId || !envAppId) {
      return {
        config: null,
        error: 'ตั้งค่า Firebase Environment Variables ไม่ครบถ้วน (ต้องระบุ API Key, Project ID, App ID และ Database ID)',
      };
    }
    return {
      config: {
        apiKey: envApiKey,
        authDomain: envAuthDomain || `${envProjectId}.firebaseapp.com`,
        projectId: envProjectId,
        storageBucket: envStorageBucket || `${envProjectId}.firebasestorage.app`,
        messagingSenderId: envSenderId,
        appId: envAppId,
        firestoreDatabaseId: envDbId,
      },
      error: null,
    };
  }

  // Fallback for local AI Studio preview runtime when no env vars are set
  if (appletConfig?.apiKey && appletConfig?.projectId && appletConfig?.appId) {
    const fallbackDbId = (appletConfig.firestoreDatabaseId || '').trim();
    if (!fallbackDbId) {
      return {
        config: null,
        error: 'Firebase Database ID is not configured',
      };
    }
    return {
      config: {
        apiKey: appletConfig.apiKey,
        authDomain: appletConfig.authDomain,
        projectId: appletConfig.projectId,
        storageBucket: appletConfig.storageBucket,
        messagingSenderId: appletConfig.messagingSenderId,
        appId: appletConfig.appId,
        firestoreDatabaseId: fallbackDbId,
      },
      error: null,
    };
  }

  return {
    config: null,
    error: 'Firebase Database ID is not configured',
  };
}

export const ADMIN_CONFIG = {
  suggestedUsername: 'admin',
  adminEmail: readEnvFromSources('NEXT_PUBLIC_ADMIN_EMAIL', 'VITE_ADMIN_EMAIL'),
  adminUid: readEnvFromSources('NEXT_PUBLIC_ADMIN_UID', 'VITE_ADMIN_UID'),
  appUrl: readEnvFromSources('NEXT_PUBLIC_APP_URL', 'VITE_APP_URL'),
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

const resolved = resolveFirebaseRuntimeConfig();
export const firebaseConfig = resolved.config;
export const firebaseConfigError = resolved.error;
export const configuredDatabaseId = resolved.config?.firestoreDatabaseId ?? null;
export const isFirebaseConfigured = Boolean(resolved.config && !resolved.error);

let app: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let dbInstance: Firestore | null = null;

if (resolved.config && !resolved.error) {
  const databaseId = resolved.config.firestoreDatabaseId;
  if (!databaseId) {
    throw new Error('Firebase Database ID is not configured');
  }
  app = getApps().length > 0 ? getApps()[0] : initializeApp(resolved.config);
  authInstance = getAuth(app);
  setPersistence(authInstance, browserLocalPersistence).catch(() => {
    // Fallback gracefully if browser blocks persistent storage
  });
  // Always target the explicit named Cloud Firestore database — never "(default)".
  dbInstance = getFirestore(app, databaseId);
} else if (resolved.error) {
  console.error('Firebase Configuration Error:', resolved.error);
}

export const firebaseApp = app;
export const auth = authInstance;
export const db = dbInstance;

export function getConfiguredFirestore(): Firestore {
  if (firebaseConfigError) {
    throw new Error(firebaseConfigError);
  }
  if (!dbInstance) {
    throw new Error('Firebase Database ID is not configured');
  }
  return dbInstance;
}

export async function testFirestoreConnection(): Promise<{ ok: boolean; error?: string }> {
  if (firebaseConfigError) {
    return { ok: false, error: firebaseConfigError };
  }
  if (!dbInstance) {
    return { ok: false, error: 'Firebase Database ID is not configured' };
  }
  try {
    // Test connectivity strictly on the isolated football season document
    await getDocFromServer(doc(dbInstance, 'seasons', '2026'));
    return { ok: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (
      message.includes('the client is offline') ||
      message.includes('does not exist') ||
      message.includes('not-found') ||
      message.includes('permission-denied')
    ) {
      return {
        ok: false,
        error: message,
      };
    }
    return { ok: true };
  }
}
