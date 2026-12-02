import React from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, LogOut, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface AdminGuardProps {
  children: React.ReactNode;
}

export const AdminGuard: React.FC<AdminGuardProps> = ({ children }) => {
  const { user, loading, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F2F6F9] flex items-center justify-center p-4">
        <div className="text-sm font-medium text-[#64748B]">กำลังตรวจสอบสิทธิ์ผู้ดูแลระบบ...</div>
      </div>
    );
  }

  if (!user || !isAdmin) {
    return <Navigate to="/admin/login" replace />;
  }

  const handleLogout = async () => {
    await logout();
    navigate('/', { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#F2F6F9] text-[#20243A] flex flex-col">
      <header className="sticky top-0 z-30 bg-[#514B9B] text-white border-b border-white/15">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/admin"
              className="inline-flex items-center gap-2 font-heading font-bold text-base whitespace-nowrap"
            >
              <ShieldCheck className="w-5 h-5 text-[#F9BE13]" />
              <span>ผู้ดูแลระบบ HOR1</span>
            </Link>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl bg-white/10 hover:bg-white/20 text-xs sm:text-sm font-medium whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>หน้าผู้ชม</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl bg-[#F47B20] hover:bg-[#df6b15] text-white text-xs sm:text-sm font-medium whitespace-nowrap"
            >
              <LogOut className="w-4 h-4" />
              <span>ออกจากระบบ</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 py-5 sm:py-7">
        {children}
      </main>
    </div>
  );
};
