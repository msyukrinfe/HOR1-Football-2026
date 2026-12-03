# คู่มือการตั้งค่าและ Deploy ระบบ (DEPLOYMENT.md)

เอกสารนี้สรุปขั้นตอนการตั้งค่า **Firebase Authentication**, **Cloud Firestore (Named Database)**, **Firestore Security Rules**, ตัวแปรสภาพแวดล้อม และ **การ Deploy ขึ้น Vercel** สำหรับงานฟุตบอลประเพณีชาวหอ 1 ม.อ.ปัตตานี ครั้งที่ 10 (2026)

---

## ข้อมูลโปรเจกต์และฐานข้อมูลเป้าหมาย (Named Firestore Database)

แอปพลิเคชันนี้เชื่อมต่อกับ **Named Cloud Firestore Database** โดยตรง (ไม่เชื่อมต่อ `(default)` อัตโนมัติ) และแยกเก็บข้อมูลฟุตบอลทั้งหมดไว้ใต้ `/seasons/2026` และ subcollections ของมันเท่านั้น เพื่อไม่กระทบข้อมูลเดิมในฐานข้อมูล (เช่น `encouragementMessages` และ `users`)

- **Firebase Project ID:** `darus-care-eba27`
- **Cloud Firestore Database ID:** `ai-studio-9378616f-4ef7-4ca7-b464-9d16c275edc2`
- **ต้องตั้งค่าตัวแปร `NEXT_PUBLIC_FIREBASE_DATABASE_ID` เสมอ** (หากไม่กำหนด ระบบจะแจ้ง error `Firebase Database ID is not configured` และจะไม่เชื่อมต่อ `(default)`)

---

## 10 ขั้นตอนการตั้งค่า Firebase และ Deploy สำหรับผู้ดูแลโครงการ

1. **เปิด Firebase Console และเลือกโปรเจกต์ `darus-care-eba27`**  
   เข้าสู่ [Firebase Console](https://console.firebase.google.com/) แล้วเลือกโปรเจกต์ `darus-care-eba27` และตรวจสอบฐานข้อมูลชื่อ `ai-studio-9378616f-4ef7-4ca7-b464-9d16c275edc2` ในเมนู **Build → Firestore Database**

2. **เปิดใช้งาน Firebase Authentication แบบ Email/Password**  
   ไปที่เมนู **Build → Authentication → Sign-in method** ตรวจสอบให้แน่ใจว่า **Email/Password** เปิดใช้งานอยู่ (ไม่ต้องเปิดระบบสมัครสมาชิกใหม่)

3. **สร้างบัญชีผู้ดูแลระบบเพียง 1 บัญชี**  
   ไปที่แท็บ **Users → Add user** กรอกอีเมลผู้ดูแล (เช่น `admin@hor1psu.local` หรืออีเมลจริงของผู้จัดงาน) และตั้งรหัสผ่านที่ปลอดภัยบน Firebase Console โดยตรง  
   > ⚠️ **ห้าม** เขียนรหัสผ่านลงในโค้ด, `.env.example`, GitHub หรือ Firestore

4. **คัดลอก User UID ของบัญชีผู้ดูแล**  
   หลังจากสร้างผู้ใช้เสร็จ ให้คัดลอกค่า **User UID** จากหน้ารายชื่อผู้ใช้ใน Firebase Authentication

5. **อัปเดต `ADMIN_UID` และผสาน Rules เดิมใน `firestore.rules` (สำคัญมาก)**  
   เพื่อ **รักษาข้อมูลและกฎเดิมของ `encouragementMessages`, `users` และคอลเลกชันอื่นที่มีอยู่แล้วในฐานข้อมูล `ai-studio-9378616f-4ef7-4ca7-b464-9d16c275edc2`**:
   - เปิด Firebase Console → **Firestore Database** → เลือกฐานข้อมูล **`ai-studio-9378616f-4ef7-4ca7-b464-9d16c275edc2`** → แท็บ **Rules**
   - คัดลอกบล็อก `match /seasons/{seasonId}` (และฟังก์ชัน `adminUid()`, `isAdmin()`, `isFootballSeason()`, `isValidSeason()`, `isValidTeam()`, `isValidMatch()`, `isValidGroupADraw()`, `isValidPublicSummary()` พร้อม helpers จาก `/firestore.rules`) ไปวางต่อท้ายใน Rules เดิมของฐานข้อมูล **โดยห้ามลบ Rules ของ `encouragementMessages`, `users` หรือคอลเลกชันเดิมอื่น ๆ**
   - แทนที่ `'REPLACE_WITH_ADMIN_UID'` ด้วย **User UID** ของผู้ดูแลในข้อ 4

6. **Deploy / Publish Firestore Security Rules และ Indexes ไปยัง Named Database**  
   ไฟล์ `firebase.json` ถูกกำหนดให้ชี้ไปยัง `"database": "ai-studio-9378616f-4ef7-4ca7-b464-9d16c275edc2"` แล้ว  
   หากต้องการ deploy ผ่าน Firebase CLI ให้ผสาน rules เดิมลงใน `firestore.rules` ก่อน แล้วรัน:
   ```bash
   npx eslint firestore.rules
   firebase use darus-care-eba27
   firebase deploy --only firestore:rules,firestore:indexes
   ```
   *(หรือกด Publish ผ่านหน้า Rules ของฐานข้อมูล `ai-studio-9378616f-4ef7-4ca7-b464-9d16c275edc2` ใน Firebase Console โดยตรงหลังผสาน rules เรียบร้อยแล้ว)*

7. **นำโค้ดขึ้น GitHub Repository**  
   Push ซอร์สโค้ดทั้งหมด (รวมโฟลเดอร์ `public/teams/`, `public/branding/`, `public/icons/`) ขึ้น GitHub โดยตรวจสอบให้แน่ใจว่าไม่ได้ commit ไฟล์ `.env` หรือข้อมูลรหัสผ่านใด ๆ

8. **ตั้งค่า Environment Variables บน Vercel (หรือ `.env.local`)**  
   นำเข้าโปรเจกต์บน Vercel แล้วกำหนดตัวแปรสภาพแวดล้อมทั้งหมดตามตารางด้านล่าง (ต้องมี `NEXT_PUBLIC_FIREBASE_DATABASE_ID` ด้วยทุกครั้ง):

| ชื่อตัวแปร | ค่าที่ต้องกำหนดสำหรับโปรเจกต์นี้ | จำเป็น |
|---|---|---|
| `NEXT_PUBLIC_FIREBASE_API_KEY` | Web API Key จาก Project Settings ของ `darus-care-eba27` | ใช่ |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | `darus-care-eba27.firebaseapp.com` | ใช่ |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | `darus-care-eba27` | ใช่ |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` | `darus-care-eba27.firebasestorage.app` | ใช่ |
| `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | Messaging Sender ID ของ `darus-care-eba27` | ใช่ |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | Web App ID ของ `darus-care-eba27` | ใช่ |
| `NEXT_PUBLIC_FIREBASE_DATABASE_ID` | `ai-studio-9378616f-4ef7-4ca7-b464-9d16c275edc2` | **ใช่ (บังคับ)** |
| `NEXT_PUBLIC_ADMIN_EMAIL` | อีเมลของผู้ดูแลระบบในข้อ 3 (ระบบจะ map ชื่อผู้ใช้ `admin` ไปยังอีเมลนี้) | ใช่ |
| `NEXT_PUBLIC_ADMIN_UID` | User UID ของผู้ดูแลระบบจากข้อ 4 (ใช้ตรวจสอบฝั่ง UI เสริมจาก Rules) | ใช่ |
| `NEXT_PUBLIC_APP_URL` | URL หลักของเว็บ เช่น `https://hor1-live.vercel.app` (ใช้สร้าง QR Code) | แนะนำ |

   > หลังเพิ่มหรือแก้ไข Environment Variables บน Vercel ให้กด **Redeploy** เพื่อสร้าง bundle ใหม่ด้วยค่าล่าสุด

9. **เพิ่มโดเมน Production ใน Authorized Domains ของ Firebase Auth**  
   ไปที่ **Firebase Console → Authentication → Settings → Authorized domains** และเพิ่มโดเมนของ Vercel (เช่น `hor1-live.vercel.app`) เพื่อให้ล็อกอินได้บน Production

10. **Initialize ข้อมูลการแข่งขันประจำปี 2026 ครั้งแรก (ไม่กระทบข้อมูลเดิม)**  
    เปิดเว็บที่ URL จริง → กดเมนู **ผู้ดูแลระบบ (Admin)** → เข้าสู่ระบบด้วย Username `admin` (หรืออีเมลผู้ดูแล) และรหัสผ่าน → กดปุ่ม **เริ่มต้นข้อมูลการแข่งขัน 2026** ในหน้า Dashboard เพื่อสร้างเฉพาะเอกสารใต้ `seasons/2026` เท่านั้น (11 ทีม, 28 รายการแข่งขัน, ข้อมูลจับฉลากและสรุปผล) โดยไม่แตะต้องคอลเลกชันอื่นของแอปเดิม

---

## การตรวจสอบหลัง Deploy (Production Checklist)

- [ ] ไม่พบ error `The database (default) does not exist` หรือ `Firebase Database ID is not configured` บนหน้าเว็บและ Console
- [ ] ข้อมูลใน `encouragementMessages` และ `users` ของแอปเดิมยังคงอยู่ครบถ้วนและทำงานได้ตามปกติ
- [ ] เปิดหน้า `/` ในโหมดไม่ระบุตัวตน (Incognito) แล้วสามารถดูตารางแข่งและคะแนนได้โดยไม่ต้องล็อกอิน
- [ ] ล็อกอิน `/admin/login` บนอุปกรณ์สนาม 1 และสนาม 2 พร้อมกันด้วยบัญชี Admin เดียวกันได้สำเร็จ
- [ ] ทดสอบติดตั้ง PWA บน Chrome (Android/Desktop) และ Safari (`Add to Home Screen` บน iOS) ผ่าน HTTPS
