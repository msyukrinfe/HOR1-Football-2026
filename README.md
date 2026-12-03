# HOR 1 FOOTBALL LIVE SCORE 2026

เว็บแอปพลิเคชันแบบ Progressive Web Application (PWA) สำหรับรายงานผลฟุตบอลประเพณีแบบเรียลไทม์  
**ฟุตบอลประเพณีเชื่อมสัมพันธ์ พี่น้องชาวหอ 1 มหาวิทยาลัยสงขลานครินทร์ วิทยาเขตปัตตานี ครั้งที่ 10**

- **สโลแกน:** WE ARE ALL BROTHERS
- **วันที่แข่งขัน:** 6 ธันวาคม 2569 (เริ่มคู่แรก 08:30 น. เวลาประเทศไทย `Asia/Bangkok`)
- **รูปแบบทีม:** 11 ทีมที่เข้าร่วมแข่งขันจริง (รหัส 37, 39, 40, 41, 42 ในสาย A และรหัส 43, 44, 45, 46, 47, 48 ในสาย B; **รหัส 38 ไม่เข้าร่วมการแข่งขันในปี 2569**)
- **จำนวนการแข่งขัน:** 27 แมตช์จริง (สนาม 1 สาย A: เช้า 10 คู่ + บ่ายจับฉลาก 2 คู่ + 1 รายการชนะบาย `A-BYE`, สนาม 2 สาย B: พบกันหมด 15 คู่)

---

## สถาปัตยกรรมและเทคโนโลยีหลัก

- **Frontend & PWA:** React 19 + TypeScript + Vite + Tailwind CSS v4 + `vite-plugin-pwa` (Workbox offline cache)
- **Database & Auth:** Firebase Web SDK v13 (Firebase Authentication แบบ Email/Password + Cloud Firestore Named Database ผ่าน `NEXT_PUBLIC_FIREBASE_DATABASE_ID` + Real-time `onSnapshot` + `runTransaction`)
- **Data Isolation:** ข้อมูลฟุตบอลทั้งหมดจัดเก็บแยกเฉพาะใต้ `seasons/2026` และ subcollections (`teams`, `matches`, `draws`, `publicData`) โดยไม่แตะต้องคอลเลกชันอื่นที่มีอยู่ในฐานข้อมูลเดิม (เช่น `encouragementMessages`, `users`)
- **Authorization Model (Simplified Single-Admin):**
  - **Public Viewer:** เข้าชมทุกหน้าสาธารณะได้ทันทีโดยไม่ต้องล็อกอิน (สกอร์สด, ตารางแข่ง, ตารางคะแนน, รายชื่อทีม, กติกา, จอแสดงผลสนาม, สรุปผล, ติดตั้ง PWA)
  - **Administrator (บัญชีเดียว):** ล็อกอินผ่านหน้า `/admin/login` ด้วย Username (เช่น `admin`) ที่ map ภายในไปยัง `NEXT_PUBLIC_ADMIN_EMAIL` และตรวจสอบสิทธิ์เขียนข้อมูลผ่าน Firestore Security Rules ด้วย `adminUid()` รองรับการล็อกอินพร้อมกันหลายอุปกรณ์สำหรับเจ้าหน้าที่สนาม 1 และสนาม 2

---

## กติกาการแข่งขันที่บังคับใช้ในระบบ

1. **ระบบคะแนน:** ชนะ = 3 คะแนน, เสมอ = 1 คะแนน, แพ้ = 0 คะแนน, ชนะบายสาย A = 3 คะแนน (ไม่บวกประตูได้เสียสมมติ)
2. **จัดอันดับด้วยอาวุโสเมื่อคะแนนเท่ากัน:** เรียงตามคะแนนรวมมากไปน้อย หากเท่ากัน **เรียงตามรหัสทีมจากน้อยไปมาก (รหัสพี่มากกว่าอยู่เหนือกว่า)** โดยไม่ใช้ผลต่างประตูได้เสียตัดสินอันดับ
3. **กติกาจุดโทษก่อนเริ่มเกม:** หากผลต่างรหัสของสองทีมที่พบกัน `>= 4` รุ่นพี่ (รหัสตัวเลขน้อยกว่า) ได้ยิงจุดโทษ 1 ครั้งจากจุดที่สองก่อนเริ่มเกม หากยิงเข้า +1 ประตูรวมทันที
4. **การจับฉลากสาย A รอบบ่าย:** จับฉลาก 5 ตำแหน่ง (A, B, C, D, E) -> `A vs C (13:30)`, `B vs D (13:50)`, `E = ชนะบาย (+3 คะแนน)` ให้ทุกทีมในสาย A มีผลนับคะแนนครบ 5 นัดเท่าสาย B

---

## คำสั่งพัฒนาและตรวจสอบ

```bash
npm install
npm run dev       # รัน dev server ที่พอร์ต 3000
npm test          # รันชุดทดสอบ Vitest สำหรับกฎการแข่งขันทั้งหมด
npm run lint      # ตรวจสอบ TypeScript (tsc --noEmit)
npm run build     # build ไฟล์ production พร้อม PWA service worker
npx eslint firestore.rules  # ตรวจสอบความปลอดภัยของ Firestore Security Rules
```

---

## เอกสารเพิ่มเติมในโปรเจกต์

- [DEPLOYMENT.md](./DEPLOYMENT.md) — ขั้นตอนตั้งค่า Firebase Authentication, Firestore Rules (`ADMIN_UID`), และ Deploy ขึ้น Vercel
- [ADMIN_GUIDE.md](./ADMIN_GUIDE.md) — คู่มือการใช้งานสำหรับเจ้าหน้าที่ผู้ดูแลระบบในวันแข่งขันจริง
- [ASSET_SETUP.md](./ASSET_SETUP.md) — รายละเอียดไฟล์โลโก้ทีม 11 รุ่น ธีมงาน และ PWA Icons
- [TEST_REPORT.md](./TEST_REPORT.md) — รายงานผลการทดสอบระบบจริงและรายการที่รอตรวจสอบในสภาพแวดล้อม Production
