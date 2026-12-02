import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'เกิดข้อผิดพลาดในการแสดงผลข้อมูล',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F2F6F9] p-4">
          <div className="max-w-md w-full bg-white rounded-2xl border border-[#E2E8F0] p-6 text-center shadow-sm">
            <div className="mx-auto w-12 h-12 rounded-full bg-red-50 text-[#DC2626] flex items-center justify-center mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-semibold text-[#20243A] mb-2">
              ไม่สามารถโหลดหน้านี้ได้
            </h2>
            <p className="text-sm text-[#64748B] mb-5 break-words">
              กรุณาลองโหลดหน้าเว็บใหม่อีกครั้ง หากปัญหายังคงอยู่กรุณาติดต่อผู้ดูแลระบบ
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-[#514B9B] text-white text-sm font-medium hover:bg-[#433e85] transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              โหลดหน้าใหม่
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
