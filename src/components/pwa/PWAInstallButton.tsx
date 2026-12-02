import React, { useState } from 'react';
import { Download, ExternalLink, Share2, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { usePWAInstall } from '../../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'hero' | 'compact';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'hero' }) => {
  const { isInstallable, isInstalled, isIOS, isInAppBrowser, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuideModal(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={
          variant === 'hero'
            ? 'inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-[#F9BE13] text-[#20243A] font-semibold text-sm hover:bg-[#eab20c] transition-colors shadow-sm whitespace-nowrap shrink-0'
            : 'inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg bg-[#514B9B] text-white font-medium text-xs hover:bg-[#433e85] transition-colors whitespace-nowrap shrink-0'
        }
      >
        <Download className="w-4 h-4" />
        <span>ติดตั้งแอป</span>
      </button>

      {showGuideModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
        >
          <div className="w-full max-w-md bg-white text-[#20243A] rounded-2xl border border-[#E2E8F0] p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3 mb-3">
              <h3 id="pwa-guide-title" className="text-lg font-bold">
                วิธีติดตั้งแอป HOR1 LIVE
              </h3>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="w-10 h-10 -mr-2 -mt-2 rounded-lg flex items-center justify-center text-[#64748B] hover:bg-[#F2F6F9]"
                aria-label="ปิดหน้าต่าง"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isInAppBrowser ? (
              <div className="space-y-3 text-sm text-[#20243A]">
                <p className="text-[#D97706] font-medium">
                  คุณกำลังเปิดผ่านเบราว์เซอร์ภายในแอป (LINE / Facebook)
                </p>
                <p className="text-[#64748B]">
                  เบราว์เซอร์ในแอปไม่รองรับการติดตั้ง PWA โดยตรง กรุณาแตะปุ่มเมนู (⋮ หรือ แชร์) แล้วเลือก{' '}
                  <strong className="text-[#20243A]">เปิดในเบราว์เซอร์ภายนอก (Safari / Chrome)</strong>
                </p>
              </div>
            ) : isIOS ? (
              <ol className="space-y-2.5 text-sm text-[#20243A] list-decimal list-inside">
                <li>เปิดเว็บไซต์นี้ด้วย <strong>Safari</strong></li>
                <li>
                  กดปุ่ม <strong>แชร์ (Share)</strong>{' '}
                  <Share2 className="inline w-4 h-4 text-[#4979B9]" /> ที่แถบเครื่องมือ
                </li>
                <li>เลื่อนลงแล้วเลือก <strong>เพิ่มไปยังหน้าจอโฮม (Add to Home Screen)</strong></li>
                <li>กด <strong>เพิ่ม (Add)</strong></li>
              </ol>
            ) : (
              <div className="space-y-2.5 text-sm text-[#64748B]">
                <p>
                  บน Android, Windows หรือ macOS สามารถติดตั้งได้จากแถบที่อยู่ของ{' '}
                  <strong className="text-[#20243A]">Chrome / Edge</strong> โดยกดไอคอนติดตั้งแอปหรือเมนูเบราว์เซอร์ →{' '}
                  <strong className="text-[#20243A]">ติดตั้งแอป / เพิ่มไปยังหน้าจอหลัก</strong>
                </p>
              </div>
            )}

            <div className="mt-5 flex items-center justify-between gap-3">
              <Link
                to="/install"
                onClick={() => setShowGuideModal(false)}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#514B9B] hover:underline"
              >
                <ExternalLink className="w-4 h-4" />
                ดูคู่มือทุกอุปกรณ์และ QR Code
              </Link>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="px-4 py-2 min-h-[44px] rounded-xl bg-[#F2F6F9] text-[#20243A] text-sm font-medium hover:bg-[#E2E8F0]"
              >
                ปิด
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
