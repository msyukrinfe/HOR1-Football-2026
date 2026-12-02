# คู่มือการตั้งค่าและ Deploy ระบบ (DEPLOYMENT.md)

เอกสารนี้สรุปขั้นตอนการตั้งค่า **Firebase Authentication**, **Cloud Firestore Security Rules**, ตัวแปรสภาพแวดล้อม และ **การ Deploy ขึ้น Vercel** สำหรับงานฟุตบอลประเพณีชาวหอ 1 ม.อ.ปัตตานี ครั้งที่ 10 (2026)

---

## 10 ขั้นตอนการตั้งค่า Firebase และ Deploy สำหรับผู้ดูแลโครงการ

1. **เปิด Firebase Console และเลือกโปรเจกต์ของงาน**  
   เข้าสู่ [Firebase Console](https://console.firebase.google.com/) แล้วเลือกโปรเจกต์ที่ต้องการใช้งาน (หรือโปรเจกต์ที่เชื่อมต่อไว้ใน `firebase-applet-config.json`)

2. **เปิดใช้งาน Firebase Authentication แบบ Email/Password**  
   ไปที่เมนู **Build → Authentication → Sign-in method** กดเปิดใช้งาน **Email/Password** (ไม่ต้องเปิด Google Sign-In หรือสร้างระบบสมัครสมาชิก)

3. **สร้างบัญชีผู้ดูแลระบบเพียง 1 บัญชี**  
   ไปที่แท็บ **Users → Add user** กรอกอีเมลผู้ดูแล (เช่น `admin@hor1psu.local` หรืออีเมลจริงของผู้จัดงาน) และตั้งรหัสผ่านที่ปลอดภัยบน Firebase Console โดยตรง  
   > ⚠️ **ห้าม** เขียนรหัสผ่านลงในโค้ด, `.env.example`, GitHub หรือ Firestore

4. **คัดลอก User UID ของบัญชีผู้ดูแล**  
   หลังจากสร้างผู้ใช้เสร็จ ให้คัดลอกค่า **User UID** จากหน้ารายชื่อผู้ใช้ใน Firebase Authentication

5. **อัปเดต `ADMIN_UID` ในไฟล์ `firestore.rules`**  
   เปิดไฟล์ `/firestore.rules` และแก้ไขฟังก์ชัน `adminUid()` โดยแทนที่ `'REPLACE_WITH_ADMIN_UID'` ด้วย User UID ที่คัดลอกมา:
   ```text
   function adminUid() {
     return 'ใส่_USER_UID_ของ_ADMIN_ที่นี่';
   }
   ```
   > ตรวจสอบกฎก่อน deploy ด้วยคำสั่ง: `npx eslint firestore.rules`

6. **Deploy Firestore Security Rules และ Indexes**  
   ```bash
   firebase deploy --only firestore:rules,firestore:indexes
   ```
   เพื่อยืนยันว่าเฉพาะบัญชีผู้ดูแลที่ระบุ UID เท่านั้นที่แก้ไขข้อมูลผลการแข่งขันและจับฉลากได้

7. **นำโค้ดขึ้น GitHub Repository**  
   Push ซอร์สโค้ดทั้งหมด (รวมโฟลเดอร์ `public/teams/`, `public/branding/`, `public/icons/`) ขึ้น GitHub โดยตรวจสอบให้แน่ใจว่าไม่ได้ commit ไฟล์ `.env` หรือข้อมูลรหัสผ่านใด ๆ

8. **ตั้งค่า Environment Variables บน Vercel (หรือ `.env.local`)**  
   นำเข้าโปรเจกต์บน Vercel แล้วกำหนดตัวแปรสภาพแวดล้อมตามตารางด้านล่าง:

| ชื่อตัวแปร | ตัวอย่าง / คำอธิบาย | จำเป็น |
|---|---|---|
| `NEXT_PUBLIC_FIREBASE_API_KEY` | Web API Key จาก Firebase Project Settings | ใช่ |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | `<project-id>.firebaseapp.com` | ใช่ |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | Firebase Project ID | ใช่ |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` | `<project-id>.firebasestorage.app` | ใช่ |
| `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | Messaging Sender ID | ใช่ |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | Web App ID | ใช่ |
| `NEXT_PUBLIC_FIREBASE_DATABASE_ID` | ID ของ Firestore Database (ถ้าไม่ใช่ `(default)`) | ถ้ามี |
| `NEXT_PUBLIC_ADMIN_EMAIL` | อีเมลของผู้ดูแลระบบในข้อ 3 (ระบบจะ map ชื่อผู้ใช้ `admin` ไปยังอีเมลนี้) | ใช่ |
| `NEXT_PUBLIC_ADMIN_UID` | User UID ของผู้ดูแลระบบจากข้อ 4 (ใช้ตรวจสอบฝั่ง UI เสริมจาก Rules) | ใช่ |
| `NEXT_PUBLIC_APP_URL` | URL หลักของเว็บ เช่น `https://hor1-live.vercel.app` (ใช้สร้าง QR Code) | แนะนำ |

9. **เพิ่มโดเมน Production ใน Authorized Domains ของ Firebase Auth**  
   ไปที่ **Firebase Console → Authentication → Settings → Authorized domains** และเพิ่มโดเมนของ Vercel (เช่น `hor1-live.vercel.app`) เพื่อให้ล็อกอินได้บน Production

10. **Initialize ข้อมูลการแข่งขันประจำปี 2026 ครั้งแรก**  
    เปิดเว็บที่ URL จริง → กดเมนู **ผู้ดูแลระบบ (Admin)** → เข้าสู่ระบบด้วย Username `admin` (หรืออีเมลผู้ดูแล) และรหัสผ่าน → กดปุ่ม **เริ่มต้นข้อมูลฤดูกาล 2026 (Idempotent)** ในหน้า Dashboard เพื่อสร้างเอกสารฤดูกาล 11 ทีม และ 28 รายการแข่งขันลง Cloud Firestore (ฟังก์ชันนี้จะไม่เขียนทับข้อมูลที่มีอยู่แล้ว)

---

## การตรวจสอบหลัง Deploy (Production Checklist)

- [ ] เปิดหน้า `/` ในโหมดไม่ระบุตัวตน (Incognito) แล้วสามารถดูตารางแข่งและคะแนนได้โดยไม่ต้องล็อกอิน
- [ ] ล็อกอิน `/admin/login` บนอุปกรณ์สนาม 1 และสนาม 2 พร้อมกันด้วยบัญชี Admin เดียวกันได้สำเร็จ
- [ ] ทดสอบติดตั้ง PWA บน Chrome (Android/Desktop) และ Safari (`Add to Home Screen` บน iOS) ผ่าน HTTPS
- [ ] ตรวจสอบว่าผู้ใช้ทั่วไปหรือบัญชี Firebase อื่นที่ไม่ใช่ `ADMIN_UID` ถูกปฏิเสธเมื่อพยายามเขียนข้อมูลลง Firestore
