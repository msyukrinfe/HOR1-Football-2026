import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, Lock, ShieldCheck, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ADMIN_CONFIG } from '../../lib/firebase/config';

export const AdminLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, isAdmin, loginWithUsername } = useAuth();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (user && isAdmin) {
      navigate('/admin', { replace: true });
    }
  }, [user, isAdmin, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!username.trim() || !password) {
      setErrorMsg('กรุณากรอกชื่อผู้ใช้และรหัสผ่าน');
      return;
    }

    setSubmitting(true);
    try {
      await loginWithUsername(username, password);
      navigate('/admin', { replace: true });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'เข้าสู่ระบบไม่สำเร็จ');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F2F6F9] flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl border border-[#E2E8F0] shadow-sm overflow-hidden">
        {/* Branded Low-Poly Top Banner */}
        <div className="low-poly-hero text-white px-6 py-7 text-center relative">
          <div className="relative z-10 flex flex-col items-center">
            <div className="w-16 h-16 rounded-full bg-white p-1 border-2 border-[#F9BE13] shadow-md mb-3 overflow-hidden">
              <img
                src="/icons/icon-192.png"
                alt="HOR 1 Football"
                className="w-full h-full object-cover rounded-full"
              />
            </div>
            <h1 className="font-heading text-xl font-bold">เข้าสู่ระบบผู้ดูแลการแข่งขัน</h1>
            <p className="text-xs text-white/85 mt-1">
              HOR 1 Football Live Score · ครั้งที่ 10 (6 ธันวาคม 2569)
            </p>
          </div>
        </div>

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="p-6 sm:p-7 space-y-5">
          {!ADMIN_CONFIG.adminEmail && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 text-xs text-amber-900">
              คำแนะนำสำหรับผู้จัดงาน: ยังไม่ได้ตั้งค่า <code className="font-mono">NEXT_PUBLIC_ADMIN_EMAIL</code> ในระบบ
              สามารถกรอกอีเมลผู้ดูแลระบบในช่องชื่อผู้ใช้ได้โดยตรง
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="bg-red-50 border border-red-200 rounded-xl p-3.5 text-sm text-[#DC2626] font-medium"
            >
              {errorMsg}
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="admin-username" className="block text-sm font-medium text-[#20243A]">
              ชื่อผู้ใช้ (Username)
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="admin-username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="admin"
                className="w-full pl-10 pr-4 py-3 min-h-[48px] rounded-xl border border-[#E2E8F0] bg-white text-[#20243A] text-sm focus:outline-none focus:border-[#514B9B] focus:ring-2 focus:ring-[#514B9B]/20"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="admin-password" className="block text-sm font-medium text-[#20243A]">
              รหัสผ่าน (Password)
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="admin-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="กรอกรหัสผ่านผู้ดูแลระบบ"
                className="w-full pl-10 pr-12 py-3 min-h-[48px] rounded-xl border border-[#E2E8F0] bg-white text-[#20243A] text-sm focus:outline-none focus:border-[#514B9B] focus:ring-2 focus:ring-[#514B9B]/20"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 w-10 h-10 rounded-lg flex items-center justify-center text-[#64748B] hover:bg-[#F2F6F9]"
                aria-label={showPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[48px] rounded-xl bg-[#514B9B] hover:bg-[#433e85] disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{submitting ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบผู้ดูแล'}</span>
          </button>

          <Link
            to="/"
            className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#F2F6F9] text-[#20243A] font-medium text-sm flex items-center justify-center gap-2 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>กลับหน้าหลัก</span>
          </Link>
        </form>
      </div>
    </div>
  );
};
