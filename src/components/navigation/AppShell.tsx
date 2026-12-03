import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Award,
  BookOpen,
  CalendarDays,
  Download,
  Home,
  Menu,
  Monitor,
  Radio,
  Share2,
  ShieldCheck,
  Trophy,
  Users,
  WifiOff,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCompetition } from '../../context/CompetitionContext';
import { formatThaiDateTime } from '../../lib/utils/format';

interface AppShellProps {
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({ children }) => {
  const location = useLocation();
  const { isAdmin } = useAuth();
  const { isOnline, usingCachedData, lastSyncedAt, isSeeded, firebaseReady, error } = useCompetition();
  const [moreOpen, setMoreOpen] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);

  const isActive = (path: string) =>
    path === '/' ? location.pathname === '/' : location.pathname.startsWith(path);

  const handleShareApp = async () => {
    const shareUrl = window.location.origin;
    try {
      if (navigator.share) {
        await navigator.share({
          title: 'HOR 1 Football Live Score 2026',
          text: 'ติดตามผลบอลสดและตารางคะแนน ฟุตบอลประเพณีหอ 1 ม.อ.ปัตตานี ครั้งที่ 10',
          url: shareUrl,
        });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
        setShareFeedback('คัดลอกลิงก์แล้ว');
        setTimeout(() => setShareFeedback(null), 2500);
      }
    } catch {
      // User cancelled share
    }
  };

  const adminTarget = isAdmin ? '/admin' : '/admin/login';

  return (
    <div className="min-h-screen flex flex-col bg-[#F2F6F9] text-[#20243A]">
      {/* Desktop & Tablet Top Navigation Bar (Strict 3-zone contract) */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark */}
          <Link
            to="/"
            className="flex items-center gap-2.5 text-lg font-heading font-bold tracking-tight text-[#514B9B] whitespace-nowrap shrink-0"
          >
            <img
              src="/icons/icon-192.png"
              alt="HOR 1 Football"
              className="w-8 h-8 rounded-full object-cover border border-[#E2E8F0]"
            />
            <span>HOR 1 Football</span>
          </Link>

          {/* Zone 2: Primary Desktop Navigation Links */}
          <nav
            aria-label="เมนูหลัก"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-[#64748B]"
          >
            <Link
              to="/"
              className={`whitespace-nowrap shrink-0 hover:text-[#514B9B] transition-colors ${
                isActive('/') ? 'text-[#514B9B] font-semibold' : ''
              }`}
            >
              หน้าหลัก
            </Link>
            <Link
              to="/live"
              className={`whitespace-nowrap shrink-0 hover:text-[#514B9B] transition-colors ${
                isActive('/live') ? 'text-[#514B9B] font-semibold' : ''
              }`}
            >
              ผลสด
            </Link>
            <Link
              to="/fixtures"
              className={`whitespace-nowrap shrink-0 hover:text-[#514B9B] transition-colors ${
                isActive('/fixtures') ? 'text-[#514B9B] font-semibold' : ''
              }`}
            >
              โปรแกรม
            </Link>
            <Link
              to="/standings"
              className={`whitespace-nowrap shrink-0 hover:text-[#514B9B] transition-colors ${
                isActive('/standings') ? 'text-[#514B9B] font-semibold' : ''
              }`}
            >
              ตารางคะแนน
            </Link>
            <Link
              to="/teams"
              className={`whitespace-nowrap shrink-0 hover:text-[#514B9B] transition-colors ${
                isActive('/teams') ? 'text-[#514B9B] font-semibold' : ''
              }`}
            >
              ข้อมูลทีม
            </Link>
            <Link
              to="/rules"
              className={`whitespace-nowrap shrink-0 hover:text-[#514B9B] transition-colors ${
                isActive('/rules') ? 'text-[#514B9B] font-semibold' : ''
              }`}
            >
              กติกา
            </Link>
          </nav>

          {/* Zone 3: Single Primary Admin Menu Action */}
          <div className="flex items-center gap-3 shrink-0">
            <Link
              to={adminTarget}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl bg-[#514B9B] text-white text-xs sm:text-sm font-medium hover:bg-[#433e85] transition-colors whitespace-nowrap shrink-0"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>ผู้ดูแลระบบ (Admin)</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Offline / Outdated Cache Warning Banner */}
      {(!isOnline || usingCachedData) && (
        <div
          role="status"
          className="bg-[#D97706] text-white px-4 py-2 text-xs sm:text-sm font-medium"
        >
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-center gap-2 text-center">
            <WifiOff className="w-4 h-4 shrink-0" />
            <span>
              โหมดออฟไลน์ — แสดงข้อมูลล่าสุดที่บันทึกไว้
              {lastSyncedAt ? ` (${formatThaiDateTime(lastSyncedAt)})` : ''} ข้อมูลอาจไม่เป็นปัจจุบัน
            </span>
          </div>
        </div>
      )}

      {/* Setup / Connection Error / Seeding Status Notice */}
      {error && (
        <div
          role="alert"
          className="bg-red-50 border-b border-red-200 text-[#B91C1C] px-4 py-2.5 text-xs sm:text-sm font-medium"
        >
          <div className="max-w-7xl mx-auto text-center">{error}</div>
        </div>
      )}

      {!firebaseReady && !error && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2 text-xs sm:text-sm">
          <div className="max-w-7xl mx-auto text-center">
            ยังไม่ได้ตั้งค่าเชื่อมต่อ Firebase — ขณะนี้กำลังแสดงตารางโปรแกรมแข่งขันอย่างเป็นทางการแบบออฟไลน์
          </div>
        </div>
      )}

      {firebaseReady && !error && !isSeeded && (
        <div className="bg-indigo-50 border-b border-indigo-200 text-[#514B9B] px-4 py-2 text-xs sm:text-sm">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-center gap-2 text-center">
            <span>ฐานข้อมูลยังไม่ได้เริ่มต้นข้อมูลฤดูกาล 2026 (แสดงตารางการแข่งขันทางการล่วงหน้า)</span>
            <Link to={adminTarget} className="underline font-semibold">
              ผู้ดูแลระบบเริ่มต้นข้อมูลที่นี่
            </Link>
          </div>
        </div>
      )}

      {/* Main Page Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-5 sm:py-7 pb-24 md:pb-10">
        {children}
      </main>

      {/* Clean Desktop Footer */}
      <footer className="hidden md:block border-t border-[#E2E8F0] bg-white py-6 text-xs text-[#64748B]">
        <div className="max-w-7xl mx-auto px-6 flex flex-wrap items-center justify-between gap-4">
          <p>
            ฟุตบอลประเพณีเชื่อมสัมพันธ์ พี่น้องชาวหอ 1 ม.อ.ปัตตานี ครั้งที่ 10 · 6 ธันวาคม 2569 · WE ARE ALL BROTHERS
          </p>
          <div className="flex items-center gap-5">
            <Link to="/display" className="hover:text-[#514B9B]">
              จอแสดงผล TV
            </Link>
            <Link to="/results" className="hover:text-[#514B9B]">
              สรุปผลการแข่งขัน
            </Link>
            <Link to="/install" className="hover:text-[#514B9B]">
              ติดตั้งแอป (PWA)
            </Link>
          </div>
        </div>
      </footer>

      {/* Mobile Fixed Bottom Navigation Bar (5 destinations + safe area padding) */}
      <nav
        aria-label="แถบนำทางมือถือ"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E2E8F0] pb-safe"
      >
        <div className="grid grid-cols-5 items-center h-14">
          <Link
            to="/"
            className={`flex flex-col items-center justify-center h-full min-h-[44px] ${
              isActive('/') ? 'text-[#514B9B] font-semibold' : 'text-[#64748B]'
            }`}
          >
            <Home className="w-5 h-5" />
            <span className="text-[11px] leading-tight mt-0.5">หน้าหลัก</span>
          </Link>

          <Link
            to="/live"
            className={`flex flex-col items-center justify-center h-full min-h-[44px] ${
              isActive('/live') ? 'text-[#DC2626] font-semibold' : 'text-[#64748B]'
            }`}
          >
            <Radio className="w-5 h-5" />
            <span className="text-[11px] leading-tight mt-0.5">ผลสด</span>
          </Link>

          <Link
            to="/fixtures"
            className={`flex flex-col items-center justify-center h-full min-h-[44px] ${
              isActive('/fixtures') ? 'text-[#514B9B] font-semibold' : 'text-[#64748B]'
            }`}
          >
            <CalendarDays className="w-5 h-5" />
            <span className="text-[11px] leading-tight mt-0.5">โปรแกรม</span>
          </Link>

          <Link
            to="/standings"
            className={`flex flex-col items-center justify-center h-full min-h-[44px] ${
              isActive('/standings') ? 'text-[#514B9B] font-semibold' : 'text-[#64748B]'
            }`}
          >
            <Trophy className="w-5 h-5" />
            <span className="text-[11px] leading-tight mt-0.5">ตารางคะแนน</span>
          </Link>

          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            className={`flex flex-col items-center justify-center h-full min-h-[44px] ${
              moreOpen ? 'text-[#514B9B] font-semibold' : 'text-[#64748B]'
            }`}
          >
            <Menu className="w-5 h-5" />
            <span className="text-[11px] leading-tight mt-0.5">เพิ่มเติม</span>
          </button>
        </div>
      </nav>

      {/* Mobile "More" Bottom Sheet */}
      {moreOpen && (
        <div
          className="md:hidden fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end"
          onClick={() => setMoreOpen(false)}
        >
          <div
            className="w-full bg-white rounded-t-3xl p-5 pb-safe shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1.5 bg-[#E2E8F0] rounded-full mx-auto mb-4" />
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-bold text-[#20243A]">เมนูเพิ่มเติม</h2>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                className="w-10 h-10 rounded-xl flex items-center justify-center text-[#64748B] hover:bg-[#F2F6F9]"
                aria-label="ปิดเมนู"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 divide-y divide-[#E2E8F0] text-sm">
              <Link
                to="/teams"
                onClick={() => setMoreOpen(false)}
                className="flex items-center gap-3 py-3.5 min-h-[48px] text-[#20243A]"
              >
                <Users className="w-5 h-5 text-[#514B9B]" />
                <span>ข้อมูลทีม (11 รุ่น)</span>
              </Link>
              <Link
                to="/rules"
                onClick={() => setMoreOpen(false)}
                className="flex items-center gap-3 py-3.5 min-h-[48px] text-[#20243A]"
              >
                <BookOpen className="w-5 h-5 text-[#514B9B]" />
                <span>กติกาการแข่งขัน</span>
              </Link>
              <Link
                to="/results"
                onClick={() => setMoreOpen(false)}
                className="flex items-center gap-3 py-3.5 min-h-[48px] text-[#20243A]"
              >
                <Award className="w-5 h-5 text-[#F47B20]" />
                <span>ผลสรุปการแข่งขัน</span>
              </Link>
              <Link
                to="/display"
                onClick={() => setMoreOpen(false)}
                className="flex items-center gap-3 py-3.5 min-h-[48px] text-[#20243A]"
              >
                <Monitor className="w-5 h-5 text-[#4979B9]" />
                <span>จอแสดงผล TV / โปรเจกเตอร์</span>
              </Link>
              <Link
                to="/install"
                onClick={() => setMoreOpen(false)}
                className="flex items-center gap-3 py-3.5 min-h-[48px] text-[#20243A]"
              >
                <Download className="w-5 h-5 text-[#16A34A]" />
                <span>ติดตั้งแอป (PWA)</span>
              </Link>
              <button
                type="button"
                onClick={handleShareApp}
                className="flex items-center justify-between w-full py-3.5 min-h-[48px] text-left text-[#20243A]"
              >
                <span className="flex items-center gap-3">
                  <Share2 className="w-5 h-5 text-[#4979B9]" />
                  <span>แชร์แอป</span>
                </span>
                {shareFeedback && (
                  <span className="text-xs text-[#16A34A] font-medium">{shareFeedback}</span>
                )}
              </button>
              <Link
                to={adminTarget}
                onClick={() => setMoreOpen(false)}
                className="flex items-center gap-3 py-3.5 min-h-[48px] font-semibold text-[#514B9B]"
              >
                <ShieldCheck className="w-5 h-5" />
                <span>ผู้ดูแลระบบ (Admin)</span>
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
