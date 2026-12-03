# รายงานผลการทดสอบระบบ (TEST_REPORT.md)

รายงานผลการตรวจสอบความถูกต้องของกฎการแข่งขัน การเชื่อมต่อ Named Cloud Firestore Database ฟีเจอร์รีเซ็ตข้อมูลการแข่งขัน ระบบความปลอดภัย และโครงสร้าง PWA สำหรับ **HOR 1 FOOTBALL LIVE SCORE 2026**

---

## 1. ผลการทดสอบอัตโนมัติที่รันผ่านจริงในสภาพแวดล้อมพัฒนา

| รายการทดสอบ | เครื่องมือ / คำสั่ง | ผลลัพธ์ | ขอบเขตที่ครอบคลุม |
|---|---|---|---|
| Unit Tests กฎการแข่งขัน, Named DB และ Reset Lifecycle | `npx vitest run` (`tests/competition.test.ts`) | **PASS (19/19 tests)** | ครบถ้วนทั้ง 11 ทีม (ไม่มีรหัส 38), 27 แมตช์จริง + 1 `A-BYE`, เวลาแข่งสาย A/B, จุดโทษอาวุโสก่อนเกม (`\|gap\| >= 4`), จับฉลากสาย A 5 ตำแหน่ง + ล็อกห้ามแก้หลังเริ่มแข่ง, ชนะบาย +3 คะแนนแบบ 0 ประตูสมมติ, การเรียงอันดับด้วยคะแนนและรหัสอาวุโส (ไม่ใช้ GD), แก้ไขคะแนนย้อนหลัง, ตรวจเงื่อนไขปิดฤดูกาล, Zod validation, การบังคับใช้ `NEXT_PUBLIC_FIREBASE_DATABASE_ID` โดยไม่ fallback ไป `(default)` และ **Reset Competition Data Lifecycle** (รีเซ็ต 27 นัด + `A-BYE` จากสถานะจบฤดูกาลกลับเป็น 0 คะแนนทั้ง 11 ทีม, ล้าง `A11`/`A12`/`A-BYE` กลับเป็น `WAITING_DRAW` โดยรักษาเวลา 13:30/13:50, รีคำนวณสิทธิ์จุดโทษอาวุโสเป็น `PENDING`, ยกเลิกสถานะแชมป์, เพิ่ม `version` ป้องกันการเขียนทับจากแท็บค้าง, ทดสอบรีเซ็ตซ้ำไม่เกิดข้อมูลซ้ำ และบันทึกแมตช์ใหม่ต่อได้) |
| Firestore Security Rules Lint | `npx eslint firestore.rules` (`@firebase/eslint-plugin-security-rules`) | **PASS (0 errors)** | ยืนยันโครงสร้าง Default Deny, แยกขอบเขตข้อมูลฟุตบอลไว้เฉพาะ `/seasons/2026` และ subcollections, ตรวจสอบ `adminUid()` และ schema validation ของเอกสารทุกคอลเลกชัน (ไม่ต้องเพิ่มสิทธิ์ลบเอกสารสำหรับการรีเซ็ต) |
| TypeScript Static Typecheck | `npm run lint` (`tsc --noEmit`) | **PASS (0 errors)** | ตรวจสอบความถูกต้องของ TypeScript ทั้งหมดรวมถึง `vite-plugin-pwa/client` และ `ImportMetaEnv` |
| Production Build & PWA Precaching | `npm run build` (`vite build`) | **PASS** | คอมไพล์ React + Tailwind v4 + Workbox Service Worker (`sw.js`, `manifest.webmanifest`) พร้อม precache ไอคอน PWA, โลโก้ทีม 11 รุ่น, `apptheme-web.jpg`, และ `offline.html` |

---

## 2. รายการที่รอการตรวจสอบโดยผู้ดูแลโครงการ (Pending Owner Verification)

รายการต่อไปนี้ต้องดำเนินการและตรวจสอบจริงในโปรเจกต์ **`darus-care-eba27`** และฐานข้อมูล **`ai-studio-9378616f-4ef7-4ca7-b464-9d16c275edc2`** (ไม่รันคำสั่งรีเซ็ตบนฐานข้อมูล Production ระหว่างพัฒนา):

- [ ] **ตั้งค่า `NEXT_PUBLIC_FIREBASE_DATABASE_ID=ai-studio-9378616f-4ef7-4ca7-b464-9d16c275edc2`** และตัวแปรอื่น ๆ บน Vercel จากนั้น Redeploy
- [ ] **ผสานและ Publish `firestore.rules` ไปยังฐานข้อมูล `ai-studio-9378616f-4ef7-4ca7-b464-9d16c275edc2`:**
  - แทนที่ `'REPLACE_WITH_ADMIN_UID'` ด้วย User UID ของบัญชี Admin
  - **รักษา rules เดิมของ `encouragementMessages`, `users` และคอลเลกชันเดิมอื่น ๆ ของ Darus Care ไว้ในกฎก่อน Publish**
- [ ] **ทดสอบ End-to-End การทดลองแข่งและ Reset Competition Data บนระบบจริง:**
  - บันทึกสกอร์ทดสอบ, จุดโทษก่อนเกม, จับฉลากสาย A และยืนยันชนะบายจนตารางคะแนนมีคะแนนสะสม
  - เข้าเมนู **ตั้งค่าการแข่งขัน (`/admin/settings`) → รีเซ็ตข้อมูลการแข่งขัน 2026** ยืนยันด้วย checkbox และพิมพ์ `RESET 2026`
  - ยืนยันว่าหน้าสาธารณะทุกอุปกรณ์ (`/`, `/live`, `/fixtures`, `/standings`, `/display`, `/results`) อัปเดตเป็น 0 คะแนนทันทีผ่าน `onSnapshot` โดยไม่มีค้างแคชเก่า
  - ยืนยันว่าข้อมูลของ Darus Care (`users`, `encouragementMessages` ฯลฯ) ยังคงอยู่ครบถ้วนและไม่ได้รับผลกระทบ
  - ยืนยันว่าบัญชีทั่วไปที่ไม่ได้ล็อกอิน Admin ไม่สามารถเข้า `/admin/settings` หรือสั่งรีเซ็ตข้อมูลใน Firestore ได้
- [ ] **ทดสอบการติดตั้ง PWA และโหมดออฟไลน์บนอุปกรณ์จริง (HTTPS Production):**
  - ทดสอบติดตั้งแอปบน Android Chrome (`Install App`) และ iOS Safari (`Add to Home Screen`) บนโดเมน Vercel
