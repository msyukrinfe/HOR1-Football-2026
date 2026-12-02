# รายงานผลการทดสอบระบบ (TEST_REPORT.md)

รายงานผลการตรวจสอบความถูกต้องของกฎการแข่งขัน ระบบความปลอดภัย และโครงสร้าง PWA สำหรับ **HOR 1 FOOTBALL LIVE SCORE 2026**

---

## 1. ผลการทดสอบอัตโนมัติที่รันผ่านจริงในสภาพแวดล้อมพัฒนา

| รายการทดสอบ | เครื่องมือ / คำสั่ง | ผลลัพธ์ | ขอบเขตที่ครอบคลุม |
|---|---|---|---|
| Unit Tests กฎการแข่งขัน | `npx vitest run` (`tests/competition.test.ts`) | **PASS (16/16 tests)** | ครบถ้วนทั้ง 11 ทีม (ไม่มีรหัส 38), 27 แมตช์จริง + 1 `A-BYE`, เวลาแข่งสาย A/B, จุดโทษอาวุโสก่อนเกม (`\|gap\| >= 4`), จับฉลากสาย A 5 ตำแหน่ง + ล็อกห้ามแก้หลังเริ่มแข่ง, ชนะบาย +3 คะแนนแบบ 0 ประตูสมมติ, การเรียงอันดับด้วยคะแนนและรหัสอาวุโส (ไม่ใช้ GD), แก้ไขคะแนนย้อนหลัง, ตรวจเงื่อนไขปิดฤดูกาล, Zod validation และ Error localization |
| Firestore Security Rules Lint | `npx eslint firestore.rules` (`@firebase/eslint-plugin-security-rules`) | **PASS (0 errors)** | ยืนยันโครงสร้าง Default Deny, ไม่มีสิทธิ์เขียนสาธารณะ, ตรวจสอบ `adminUid()` และ schema validation ของเอกสารทุกคอลเลกชัน |
| TypeScript Static Typecheck | `npm run lint` (`tsc --noEmit`) | **PASS (0 errors)** | ตรวจสอบความถูกต้องของ TypeScript ทั้งหมดรวมถึง `vite-plugin-pwa/client` และ `ImportMetaEnv` |
| Production Build & PWA Precaching | `npm run build` (`vite build`) | **PASS** | คอมไพล์ React + Tailwind v4 + Workbox Service Worker (`sw.js`, `manifest.webmanifest`) พร้อม precache ไอคอน PWA, โลโก้ทีม 11 รุ่น, `apptheme-web.jpg`, และ `offline.html` |

---

## 2. รายการที่รอการตรวจสอบโดยผู้ดูแลโครงการ (Pending Owner Verification)

รายการต่อไปนี้ต้องดำเนินการหลังผู้ดูแลโครงการสร้างบัญชี Admin ใน **Firebase Authentication Console** และแทนที่ค่า `ADMIN_UID` ใน `firestore.rules` (ดูขั้นตอนใน `DEPLOYMENT.md`):

- [ ] **การอัปเดตและ Deploy `firestore.rules` จริง:** แทนที่ `'REPLACE_WITH_ADMIN_UID'` ด้วย User UID ของบัญชี Admin ใน Firebase Console แล้วรัน `firebase deploy --only firestore:rules`
- [ ] **ทดสอบ Firebase Auth & Security Rules กับโปรเจกต์จริง / Emulator:**
  - ยืนยันว่า Public Viewer อ่านข้อมูลได้โดยไม่ต้องล็อกอิน แต่ถูกปฏิเสธ (`permission-denied`) เมื่อพยายามแก้ไขเอกสาร
  - ยืนยันว่าผู้ใช้ Firebase ที่ไม่ตรงกับ `adminUid()` ถูกปฏิเสธสิทธิ์เขียนข้อมูล
  - ยืนยันว่า Admin ที่ตรงกับ `ADMIN_UID` สามารถ Initialize ข้อมูล 2026, บันทึกจับฉลากสาย A, ยืนยันชนะบาย, อัปเดตสกอร์สดพร้อมกันจาก 2 อุปกรณ์ (สนาม 1 และสนาม 2) ด้วย Firestore Transaction และปิดฤดูกาลได้
- [ ] **ทดสอบการติดตั้ง PWA และโหมดออฟไลน์บนอุปกรณ์จริง (HTTPS Production):**
  - ทดสอบติดตั้งแอปบน Android Chrome (`Install App`) และ iOS Safari (`Add to Home Screen`) บนโดเมน Vercel
  - ทดสอบตัดสัญญาณอินเทอร์เน็ตชั่วคราวเพื่อยืนยันการแสดงผลข้อมูลจากแคชล่าสุดและหน้า `/offline.html`
