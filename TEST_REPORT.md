# รายงานผลการทดสอบระบบ (TEST_REPORT.md)

รายงานผลการตรวจสอบความถูกต้องของกฎการแข่งขัน การเชื่อมต่อ Named Cloud Firestore Database ระบบความปลอดภัย และโครงสร้าง PWA สำหรับ **HOR 1 FOOTBALL LIVE SCORE 2026**

---

## 1. ผลการทดสอบอัตโนมัติที่รันผ่านจริงในสภาพแวดล้อมพัฒนา

| รายการทดสอบ | เครื่องมือ / คำสั่ง | ผลลัพธ์ | ขอบเขตที่ครอบคลุม |
|---|---|---|---|
| Unit Tests กฎการแข่งขันและการเชื่อมต่อ Named DB | `npx vitest run` (`tests/competition.test.ts`) | **PASS (18/18 tests)** | ครบถ้วนทั้ง 11 ทีม (ไม่มีรหัส 38), 27 แมตช์จริง + 1 `A-BYE`, เวลาแข่งสาย A/B, จุดโทษอาวุโสก่อนเกม (`\|gap\| >= 4`), จับฉลากสาย A 5 ตำแหน่ง + ล็อกห้ามแก้หลังเริ่มแข่ง, ชนะบาย +3 คะแนนแบบ 0 ประตูสมมติ, การเรียงอันดับด้วยคะแนนและรหัสอาวุโส (ไม่ใช้ GD), แก้ไขคะแนนย้อนหลัง, ตรวจเงื่อนไขปิดฤดูกาล, Zod validation, การบังคับใช้ `NEXT_PUBLIC_FIREBASE_DATABASE_ID` และการปฏิเสธ fallback ไปยัง `(default)` |
| Firestore Security Rules Lint | `npx eslint firestore.rules` (`@firebase/eslint-plugin-security-rules`) | **PASS (0 errors)** | ยืนยันโครงสร้าง Default Deny, แยกขอบเขตข้อมูลฟุตบอลไว้เฉพาะ `/seasons/2026` และ subcollections, ตรวจสอบ `adminUid()` และ schema validation ของเอกสารทุกคอลเลกชัน |
| TypeScript Static Typecheck | `npm run lint` (`tsc --noEmit`) | **PASS (0 errors)** | ตรวจสอบความถูกต้องของ TypeScript ทั้งหมดรวมถึง `vite-plugin-pwa/client` และ `ImportMetaEnv` |
| Production Build & PWA Precaching | `npm run build` (`vite build`) | **PASS** | คอมไพล์ React + Tailwind v4 + Workbox Service Worker (`sw.js`, `manifest.webmanifest`) พร้อม precache ไอคอน PWA, โลโก้ทีม 11 รุ่น, `apptheme-web.jpg`, และ `offline.html` |

---

## 2. รายการที่รอการตรวจสอบโดยผู้ดูแลโครงการ (Pending Owner Verification)

รายการต่อไปนี้ต้องดำเนินการในโปรเจกต์ **`darus-care-eba27`** และฐานข้อมูล **`ai-studio-9378616f-4ef7-4ca7-b464-9d16c275edc2`** (ดูรายละเอียดใน `DEPLOYMENT.md`):

- [ ] **ตั้งค่า `NEXT_PUBLIC_FIREBASE_DATABASE_ID=ai-studio-9378616f-4ef7-4ca7-b464-9d16c275edc2`** และตัวแปรอื่น ๆ บน Vercel จากนั้น Redeploy
- [ ] **ผสานและ Publish `firestore.rules` ไปยังฐานข้อมูล `ai-studio-9378616f-4ef7-4ca7-b464-9d16c275edc2`:**
  - แทนที่ `'REPLACE_WITH_ADMIN_UID'` ด้วย User UID ของบัญชี Admin
  - **รักษา rules เดิมของ `encouragementMessages`, `users` และคอลเลกชันเดิมอื่น ๆ ไว้ในกฎก่อน Publish** (ใช้ `firebase.json` ที่ตั้งค่า `"database": "ai-studio-9378616f-4ef7-4ca7-b464-9d16c275edc2"` หรือแก้ไขผ่าน Firebase Console)
- [ ] **ทดสอบการเชื่อมต่อจริงและสิทธิ์เขียนข้อมูล:**
  - ยืนยันว่าไม่เกิด error `The database (default) does not exist`
  - ยืนยันว่าข้อมูลเดิมใน `encouragementMessages` และ `users` ยังคงใช้งานได้ครบถ้วน
  - ยืนยันว่า Public Viewer อ่านได้เฉพาะข้อมูลฟุตบอลสาธารณะ และ Admin ที่ตรงกับ `ADMIN_UID` สามารถ Initialize ข้อมูลใต้ `seasons/2026` และอัปเดตสกอร์สดพร้อมกันจาก 2 อุปกรณ์ได้
- [ ] **ทดสอบการติดตั้ง PWA และโหมดออฟไลน์บนอุปกรณ์จริง (HTTPS Production):**
  - ทดสอบติดตั้งแอปบน Android Chrome (`Install App`) และ iOS Safari (`Add to Home Screen`) บนโดเมน Vercel
