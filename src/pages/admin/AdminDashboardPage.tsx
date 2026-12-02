import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  Database,
  Download,
  Flag,
  LayoutDashboard,
  LogOut,
  Settings,
  Shuffle,
  Trophy,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCompetition } from '../../context/CompetitionContext';
import { ADMIN_CONFIG } from '../../lib/firebase/config';
import { toThaiFirebaseError } from '../../lib/firebase/errors';
import { initializeTournamentDataIdempotent } from '../../lib/firebase/service';

export const AdminDashboardPage: React.FC = () => {
  const { user, logout } = useAuth();
  const { progress, isSeeded, draw, completion } = useCompetition();
  const navigate = useNavigate();

  const [seeding, setSeeding] = useState(false);
  const [seedMessage, setSeedMessage] = useState<string | null>(null);
  const [seedError, setSeedError] = useState<string | null>(null);

  const handleInitializeDatabase = async () => {
    if (!user) return;
    setSeeding(true);
    setSeedMessage(null);
    setSeedError(null);
    try {
      const res = await initializeTournamentDataIdempotent(user.uid);
      setSeedMessage(
        `เตรียมข้อมูลสำเร็จ (สร้างใหม่ ${res.createdCount} รายการ · ข้ามรายการที่มีอยู่แล้ว ${res.skippedCount} รายการ)`
      );
    } catch (err) {
      setSeedError(toThaiFirebaseError(err));
    } finally {
      setSeeding(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/', { replace: true });
  };

  const menuItems = [
    {
      title: 'ภาพรวมการแข่งขัน',
      subtitle: `จบแล้ว ${progress.completedPhysicalMatches}/27 นัด · กำลังแข่ง ${progress.liveMatchesCount} คู่`,
      to: '/admin/matches',
      icon: LayoutDashboard,
      accent: 'text-[#514B9B]',
    },
    {
      title: 'จัดการสนาม 1 / สาย A',
      subtitle: 'รหัส 37, 39, 40, 41, 42 (12 นัด + บาย)',
      to: '/admin/matches?field=1',
      icon: Flag,
      accent: 'text-[#514B9B]',
    },
    {
      title: 'จัดการสนาม 2 / สาย B',
      subtitle: 'รหัส 43, 44, 45, 46, 47, 48 (15 นัด)',
      to: '/admin/matches?field=2',
      icon: Flag,
      accent: 'text-[#4979B9]',
    },
    {
      title: 'บันทึกผลจับฉลากสาย A',
      subtitle: draw?.status === 'CONFIRMED' ? `ยืนยันแล้ว (บาย: รหัส ${draw.positionE})` : 'ยังไม่ได้บันทึกผลจับฉลาก',
      to: '/admin/draw',
      icon: Shuffle,
      accent: 'text-[#F47B20]',
    },
    {
      title: 'ยืนยันผลชนะบาย',
      subtitle: progress.byeConfirmed ? 'ยืนยัน +3 คะแนนแล้ว' : 'รอยืนยันผลชนะบายสาย A',
      to: '/admin/bye',
      icon: Award,
      accent: 'text-[#16A34A]',
    },
    {
      title: 'ตารางคะแนนและอันดับรวม',
      subtitle: 'ดูอันดับรวม 11 ทีม, สาย A และสาย B',
      to: '/standings',
      icon: Trophy,
      accent: 'text-[#D97706]',
    },
    {
      title: 'ตั้งค่าการแข่งขัน',
      subtitle: completion.completed ? 'ปิดการแข่งขันแล้ว' : 'ตั้งค่าเวลา/ปิดทัวร์นาเมนต์',
      to: '/admin/settings',
      icon: Settings,
      accent: 'text-[#64748B]',
    },
    {
      title: 'สรุปและส่งออกผลการแข่งขัน',
      subtitle: 'ดาวน์โหลด CSV (ภาษาไทย) และ JSON สำรองข้อมูล',
      to: '/admin/export',
      icon: Download,
      accent: 'text-[#4979B9]',
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#20243A]">แผงควบคุมผู้ดูแลระบบ</h1>
        <p className="text-sm text-[#64748B] mt-1">
          บัญชีเดียวจัดการได้ทั้งสนาม 1 และสนาม 2 พร้อมกันจากหลายอุปกรณ์
        </p>
      </div>

      {/* UID Setup Reminder if ADMIN_UID env is not yet configured */}
      {!ADMIN_CONFIG.adminUid && user && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-xs sm:text-sm text-amber-900 space-y-1">
          <p className="font-semibold">การตั้งค่าความปลอดภัยเพิ่มเติม (สำหรับผู้ดูแล):</p>
          <p>
            UID ของคุณคือ <code className="font-mono bg-white px-1.5 py-0.5 rounded border">{user.uid}</code>
          </p>
          <p>
            กรุณานำ UID นี้ไปใส่ในไฟล์ <code className="font-mono">firestore.rules</code> (แทนที่ <code className="font-mono">REPLACE_WITH_ADMIN_UID</code>)
            และตั้งค่า <code className="font-mono">NEXT_PUBLIC_ADMIN_UID</code> ใน Vercel เพื่อให้สิทธิ์การบันทึกข้อมูลสมบูรณ์
          </p>
        </div>
      )}

      {/* Idempotent Initial Seed Action */}
      <section className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Database className="w-5 h-5 text-[#514B9B] mt-0.5 shrink-0" />
            <div>
              <h2 className="font-bold text-base text-[#20243A]">
                เตรียมข้อมูลการแข่งขันอย่างเป็นทางการ (ฤดูกาล 2026)
              </h2>
              <p className="text-xs sm:text-sm text-[#64748B]">
                {isSeeded
                  ? 'ฐานข้อมูลพร้อมใช้งานแล้ว (กดซ้ำได้อย่างปลอดภัย ระบบจะไม่เขียนทับสกอร์ที่มีอยู่แล้ว)'
                  : 'ฐานข้อมูลยังว่าง กรุณากดปุ่มนี้ 1 ครั้งเพื่อสร้าง 11 ทีม และ 27 นัด + 1 ชนะบาย'}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={seeding}
            onClick={handleInitializeDatabase}
            className="inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[48px] rounded-xl bg-[#514B9B] hover:bg-[#433e85] disabled:opacity-60 text-white text-sm font-semibold whitespace-nowrap shrink-0"
          >
            {isSeeded ? <CheckCircle2 className="w-4 h-4" /> : <Database className="w-4 h-4" />}
            <span>
              {seeding
                ? 'กำลังเตรียมข้อมูล...'
                : isSeeded
                  ? 'ตรวจสอบ/เติมข้อมูลที่ขาด (Idempotent)'
                  : 'เริ่มต้นข้อมูลการแข่งขัน 2026'}
            </span>
          </button>
        </div>

        {seedMessage && (
          <p className="text-xs sm:text-sm text-[#16A34A] font-medium">{seedMessage}</p>
        )}
        {seedError && (
          <p className="text-xs sm:text-sm text-[#DC2626] font-medium">{seedError}</p>
        )}
      </section>

      {/* 8 Main Menu Cards + Logout */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {menuItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.title}
              to={item.to}
              className="bg-white rounded-2xl border border-[#E2E8F0] p-5 min-h-[84px] flex items-center gap-4 hover:border-[#514B9B]/60 active:scale-[0.99] transition-all"
            >
              <div className={`w-12 h-12 rounded-2xl bg-[#F2F6F9] flex items-center justify-center shrink-0 ${item.accent}`}>
                <Icon className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <h3 className="font-heading font-bold text-base text-[#20243A]">{item.title}</h3>
                <p className="text-xs sm:text-sm text-[#64748B] mt-0.5 truncate">{item.subtitle}</p>
              </div>
            </Link>
          );
        })}

        <button
          type="button"
          onClick={handleLogout}
          className="sm:col-span-2 bg-white rounded-2xl border border-red-200 p-4 min-h-[60px] flex items-center justify-center gap-2.5 text-[#DC2626] font-semibold text-base hover:bg-red-50 transition-colors"
        >
          <LogOut className="w-5 h-5" />
          <span>ออกจากระบบ</span>
        </button>
      </div>
    </div>
  );
};
