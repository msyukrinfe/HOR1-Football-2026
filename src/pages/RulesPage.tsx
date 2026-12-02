import React from 'react';
import { Link } from 'react-router-dom';
import { EVENT_INFO } from '../lib/competition/constants';

export const RulesPage: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#20243A]">
          กติกาการแข่งขันอย่างเป็นทางการ (ปี 2569)
        </h1>
        <p className="text-sm text-[#64748B] mt-1">
          {EVENT_INFO.eventName} · วันที่ {EVENT_INFO.eventDateThai}
        </p>
      </div>

      <div className="space-y-4">
        <section className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6 space-y-2">
          <h2 className="text-lg font-bold text-[#514B9B]">1. โครงสร้างการแข่งขัน (11 ทีม · 2 สาย · 2 สนาม)</h2>
          <p className="text-sm text-[#20243A] leading-relaxed">
            การแข่งขันประจำปี 2569 มีทีมเข้าร่วมทั้งหมด <strong>11 ทีม</strong> แบ่งออกเป็น 2 สาย ได้แก่:
          </p>
          <ul className="list-disc list-inside text-sm text-[#20243A] space-y-1.5 pt-1">
            <li>
              <strong>สาย A (สนาม 1) จำนวน 5 ทีม:</strong> รหัส 37, 39, 40, 41, 42 — แข่งพบกันหมดรอบเช้าทีมละ 4 นัด และรอบบ่ายแข่งเพิ่มตามผลจับฉลาก (4 ทีมแข่ง 1 นัด ส่วน 1 ทีมได้ชนะบาย) รวม 12 นัดจริง + 1 รายการชนะบาย
            </li>
            <li>
              <strong>สาย B (สนาม 2) จำนวน 6 ทีม:</strong> รหัส 43, 44, 45, 46, 47, 48 — แข่งพบกันหมดครบทั้ง 5 นัดตลอดวัน รวม 15 นัดจริง
            </li>
            <li>
              <strong>ทีมรุ่นรหัส 38:</strong> ยังคงเป็นส่วนหนึ่งของครอบครัวพี่น้องชาวหอ 1 ม.อ.ปัตตานี และปรากฏอยู่ในป้ายประชาสัมพันธ์งานประจำปี แต่มิได้ส่งทีมเข้าร่วมการแข่งขันในฤดูกาล 2569
            </li>
          </ul>
        </section>

        <section className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6 space-y-2">
          <h2 className="text-lg font-bold text-[#514B9B]">2. ระบบจับฉลากพิเศษของสาย A (รอบบ่าย)</h2>
          <p className="text-sm text-[#20243A] leading-relaxed">
            ใช้การจับฉลาก 5 ตำแหน่ง (A, B, C, D, E) จาก 5 ทีมในสาย A (37, 39, 40, 41, 42) ก่อนเริ่มแข่งขัน โดยไม่ได้อ้างอิงจากอันดับรอบเช้า:
          </p>
          <ul className="list-disc list-inside text-sm text-[#20243A] space-y-1.5 pt-1">
            <li>คู่ A11 (เวลา 13:30 น.): ตำแหน่ง A พบ ตำแหน่ง C</li>
            <li>คู่ A12 (เวลา 13:50 น.): ตำแหน่ง B พบ ตำแหน่ง D</li>
            <li>รายการ A-BYE: ตำแหน่ง E ได้สิทธิ์ชนะบาย รับ 3 คะแนนเต็ม (นับเป็นผลแข่งนัดที่ 5 ของทีมนั้น)</li>
          </ul>
        </section>

        <section className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6 space-y-2">
          <h2 className="text-lg font-bold text-[#514B9B]">3. การคิดคะแนนและผลชนะบาย</h2>
          <ul className="list-disc list-inside text-sm text-[#20243A] space-y-1.5">
            <li><strong>ชนะ:</strong> 3 คะแนน</li>
            <li><strong>เสมอ:</strong> 1 คะแนน (ทั้งสองทีม)</li>
            <li><strong>แพ้:</strong> 0 คะแนน</li>
            <li><strong>ชนะบาย (สาย A ตำแหน่ง E):</strong> 3 คะแนน และนับเป็นชนะ 1 นัด (ไม่มีการเพิ่มประตูได้หรือประตูเสียสมมติ)</li>
            <li>ทุกทีมจะนับผลรวมทั้งหมด <strong>5 นัด</strong> คะแนนเต็มสูงสุด <strong>15 คะแนน</strong></li>
            <li>คะแนนในตารางอันดับจะอัปเดตเมื่อผู้ดูแลระบบกดยืนยันผลจบแมตช์อย่างเป็นทางการแล้วเท่านั้น</li>
          </ul>
        </section>

        <section className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6 space-y-2">
          <h2 className="text-lg font-bold text-[#514B9B]">4. เกณฑ์การจัดอันดับความอาวุโส (Seniority Ranking)</h2>
          <p className="text-sm text-[#20243A] leading-relaxed">
            การจัดอันดับทั้งในตารางรวม (11 ทีม) และตารางแยกสาย ใช้เกณฑ์เพียง 2 ข้อเท่านั้น:
          </p>
          <ol className="list-decimal list-inside text-sm text-[#20243A] space-y-1.5 pt-1">
            <li><strong>คะแนนรวม</strong> จากมากไปน้อย</li>
            <li>หากคะแนนเท่ากัน ให้ทีมที่มี <strong>รหัสรุ่นน้อยกว่า (รุ่นพี่) ได้อันดับสูงกว่าทันที</strong></li>
          </ol>
          <p className="text-xs text-[#64748B] pt-1">
            หมายเหตุ: ไม่นำผลต่างประตูได้เสีย ประตูที่ยิงได้ หรือสถิติการพบกัน (Head-to-Head) มาใช้ตัดสินอันดับเมื่อคะแนนเท่ากัน (เช่น รหัส 40 มี 10 แต้ม จะอยู่อันดับสูงกว่ารหัส 47 ที่มี 10 แต้มเสมอ)
          </p>
        </section>

        <section className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6 space-y-2">
          <h2 className="text-lg font-bold text-[#514B9B]">5. กติกาพิเศษ: สิทธิ์จุดโทษก่อนเกม (ความต่างรุ่น ≥ 4 ปี)</h2>
          <p className="text-sm text-[#20243A] leading-relaxed">
            หากผลต่างของเลขรหัสรุ่นทั้งสองทีมมากกว่าหรือเท่ากับ 4 (เช่น |42 - 37| = 5) ทีมรุ่นพี่ (รหัสน้อยกว่า) จะได้รับสิทธิ์ยิงจุดโทษก่อนเริ่มเกมจากจุดโทษที่ 2 จำนวน <strong>1 ครั้ง</strong>
          </p>
          <ul className="list-disc list-inside text-sm text-[#20243A] space-y-1 pt-1">
            <li>คู่ที่ได้รับสิทธิ์แน่นอนในรอบปกติ: A03 (37 พบ 42 → รหัส 37), A06 (37 พบ 41 → รหัส 37), B05 (44 พบ 48 → รหัส 44), B08 (43 พบ 47 → รหัส 43), B12 (43 พบ 48 → รหัส 43) และอาจเกิดขึ้นเพิ่มเติมในคู่จับฉลาก A11 / A12</li>
            <li>หากยิงเข้า จะบวกเพิ่ม 1 ประตูเข้าในสกอร์อย่างเป็นทางการของแมตช์นั้น (ไม่เกิน 1 ประตูต่อแมตช์)</li>
            <li>หากยิงไม่เข้า หรือสละสิทธิ์ จะไม่มีการบวกประตูเพิ่ม และไม่ใช้กติกานี้กับรายการชนะบาย</li>
          </ul>
        </section>

        <section className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6 space-y-2">
          <h2 className="text-lg font-bold text-[#514B9B]">6. การตัดสินทีมชนะเลิศประจำปี</h2>
          <p className="text-sm text-[#20243A] leading-relaxed">
            ไม่มีการแข่งขันรอบรองชนะเลิศหรือรอบชิงชนะเลิศ ทีมที่ได้คะแนนอันดับที่ 1 ของ <strong>ตารางคะแนนรวมทั้ง 11 ทีม</strong> หลังจากแข่งขันครบทั้ง 27 นัดจริงและยืนยันผลชนะบายสาย A แล้ว จะได้รับตำแหน่ง <strong>ชนะเลิศ</strong> อย่างเป็นทางการ
          </p>
        </section>
      </div>

      <div className="flex flex-wrap gap-3">
        <Link
          to="/fixtures"
          className="px-4 py-2.5 min-h-[44px] rounded-xl bg-[#514B9B] text-white text-sm font-medium hover:bg-[#433e85] inline-flex items-center"
        >
          ดูโปรแกรมแข่งขัน 27 นัด
        </Link>
        <Link
          to="/standings"
          className="px-4 py-2.5 min-h-[44px] rounded-xl bg-white border border-[#E2E8F0] text-[#20243A] text-sm font-medium hover:bg-[#F2F6F9] inline-flex items-center"
        >
          ดูตารางคะแนนรวม
        </Link>
      </div>
    </div>
  );
};
