import { auth } from './config';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth?.currentUser?.uid ?? null,
      email: auth?.currentUser?.email ?? null,
      emailVerified: auth?.currentUser?.emailVerified ?? null,
      isAnonymous: auth?.currentUser?.isAnonymous ?? null,
      tenantId: auth?.currentUser?.tenantId ?? null,
      providerInfo:
        auth?.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function toThaiFirebaseError(error: unknown): string {
  let raw = error instanceof Error ? error.message : String(error);
  if (raw.startsWith('{') && raw.endsWith('}')) {
    try {
      const parsed = JSON.parse(raw) as { error?: string };
      if (parsed && typeof parsed.error === 'string' && parsed.error.trim()) {
        raw = parsed.error;
      }
    } catch {
      // Keep raw string if not valid JSON
    }
  }
  if (raw.includes('permission-denied') || raw.includes('Missing or insufficient permissions')) {
    return 'ไม่มีสิทธิ์ดำเนินการ กรุณาตรวจสอบบัญชีผู้ดูแลระบบและ UID ใน Firestore Rules';
  }
  if (raw.includes('auth/invalid-credential') || raw.includes('auth/wrong-password') || raw.includes('auth/user-not-found')) {
    return 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง';
  }
  if (raw.includes('auth/too-many-requests')) {
    return 'มีการพยายามเข้าสู่ระบบหลายครั้งเกินไป กรุณารอสักครู่แล้วลองใหม่';
  }
  if (raw.includes('Firebase Database ID is not configured')) {
    return 'ยังไม่ได้ตั้งค่า Firebase Database ID (กรุณาระบุ NEXT_PUBLIC_FIREBASE_DATABASE_ID)';
  }
  if (raw.includes('does not exist') || raw.includes('not-found')) {
    return 'ไม่พบฐานข้อมูล Firestore ที่ระบุ กรุณาตรวจสอบ NEXT_PUBLIC_FIREBASE_PROJECT_ID และ NEXT_PUBLIC_FIREBASE_DATABASE_ID';
  }
  if (raw.includes('auth/network-request-failed') || raw.includes('client is offline')) {
    return 'ไม่สามารถเชื่อมต่อเครือข่ายได้ กรุณาตรวจสอบอินเทอร์เน็ต';
  }
  if (raw.includes('resource-exhausted') || raw.includes('Quota exceeded')) {
    return 'โควตาการใช้งานฐานข้อมูลชั่วคราวเต็ม กรุณารอสักครู่หรือติดต่อผู้ดูแลระบบ';
  }
  if (raw.includes('aborted') || raw.includes('VERSION_CONFLICT')) {
    return 'ข้อมูลมีการอัปเดตจากอุปกรณ์อื่นพร้อมกัน ระบบกำลังโหลดข้อมูลล่าสุด กรุณาลองอีกครั้ง';
  }
  return raw;
}
