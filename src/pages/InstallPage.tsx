import React, { useState } from 'react';
import { Check, Copy, Download, Laptop, Share2, Smartphone } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { ADMIN_CONFIG } from '../lib/firebase/config';

export const InstallPage: React.FC = () => {
  const { isInstallable, isInstalled, isInAppBrowser, install } = usePWAInstall();
  const [copied, setCopied] = useState(false);

  const shareUrl =
    ADMIN_CONFIG.appUrl ||
    (typeof window !== 'undefined' ? window.location.origin : '');

  const handleCopy = async () => {
    if (!shareUrl || !navigator.clipboard) return;
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleShare = async () => {
    if (!shareUrl) return;
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'HOR 1 Football Live Score 2026',
          text: 'ติดตามผลบอลสดและตารางคะแนน ฟุตบอลประเพณีหอ 1 ม.อ.ปัตตานี ครั้งที่ 10',
          url: shareUrl,
        });
        return;
      } catch {
        // User cancelled share
      }
    }
    await handleCopy();
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#20243A]">
          ติดตั้งแอป HOR1 LIVE ลงบนอุปกรณ์
        </h1>
        <p className="text-sm text-[#64748B] mt-1">
          รองรับการติดตั้งเป็น Progressive Web App (PWA) บน Android, iPhone, iPad, Windows และ macOS
        </p>
      </div>

      {/* Primary Action & QR Card */}
      <section className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        <div className="md:col-span-7 space-y-4">
          <div className="flex items-center gap-3">
            <img
              src="/icons/icon-192.png"
              alt="HOR1 LIVE Icon"
              className="w-14 h-14 rounded-2xl border border-[#E2E8F0]"
            />
            <div>
              <h2 className="font-heading text-lg font-bold text-[#20243A]">HOR 1 Football (HOR1 LIVE)</h2>
              <p className="text-xs text-[#64748B]">เปิดใช้งานเต็มหน้าจอ ดูผลสดและโปรแกรมแข่งได้รวดเร็ว</p>
            </div>
          </div>

          {isInstalled ? (
            <p className="text-sm font-semibold text-[#16A34A]">
              คุณกำลังใช้งานในโหมดแอปที่ติดตั้งเรียบร้อยแล้ว
            </p>
          ) : isInAppBrowser ? (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 text-sm text-amber-900">
              ตรวจพบว่าคุณเปิดจากเบราว์เซอร์ภายในแอป (LINE / Facebook) กรุณาแตะเมนู ⋮ หรือ แชร์ แล้วเลือก{' '}
              <strong>เปิดใน Safari / Chrome</strong> ก่อนติดตั้งแอป
            </div>
          ) : null}

          <div className="flex flex-wrap gap-3">
            {isInstallable && !isInstalled && (
              <button
                type="button"
                onClick={install}
                className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-[#514B9B] text-white text-sm font-semibold hover:bg-[#433e85] transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>ติดตั้งแอปทันที</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-[#F2F6F9] text-[#20243A] text-sm font-medium hover:bg-[#E2E8F0] transition-colors"
            >
              <Share2 className="w-4 h-4 text-[#514B9B]" />
              <span>แชร์แอป</span>
            </button>

            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl border border-[#E2E8F0] bg-white text-[#20243A] text-sm font-medium hover:bg-[#F2F6F9] transition-colors"
            >
              {copied ? <Check className="w-4 h-4 text-[#16A34A]" /> : <Copy className="w-4 h-4 text-[#64748B]" />}
              <span>{copied ? 'คัดลอกลิงก์แล้ว' : 'คัดลอกลิงก์'}</span>
            </button>
          </div>

          {shareUrl && (
            <p className="text-xs text-[#64748B] break-all">
              URL ของแอป: <span className="font-mono text-[#20243A]">{shareUrl}</span>
            </p>
          )}
        </div>

        <div className="md:col-span-5 flex flex-col items-center justify-center bg-[#F2F6F9] rounded-2xl p-5">
          {shareUrl ? (
            <div className="bg-white p-3 rounded-xl border border-[#E2E8F0]">
              <QRCodeSVG value={shareUrl} size={168} fgColor="#20243A" bgColor="#FFFFFF" level="M" />
            </div>
          ) : null}
          <p className="text-xs text-[#64748B] mt-3 text-center">
            สแกน QR Code เพื่อเปิดและติดตั้งแอปบนมือถือ
          </p>
        </div>
      </section>

      {/* Platform Instructions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-2">
          <div className="flex items-center gap-2 text-[#514B9B] font-bold">
            <Smartphone className="w-5 h-5" />
            <h2>iPhone และ iPad (iOS / iPadOS)</h2>
          </div>
          <ol className="list-decimal list-inside text-sm text-[#20243A] space-y-1.5 pt-1">
            <li>เปิดด้วย Safari</li>
            <li>กดปุ่มแชร์ (ไอคอนสี่เหลี่ยมมีลูกศรชี้ขึ้น)</li>
            <li>เลือก &ldquo;เพิ่มไปยังหน้าจอโฮม&rdquo; (Add to Home Screen)</li>
            <li>กด &ldquo;เพิ่ม&rdquo; (Add)</li>
          </ol>
        </section>

        <section className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-2">
          <div className="flex items-center gap-2 text-[#16A34A] font-bold">
            <Smartphone className="w-5 h-5" />
            <h2>Android (Chrome / Edge / Samsung Internet)</h2>
          </div>
          <ol className="list-decimal list-inside text-sm text-[#20243A] space-y-1.5 pt-1">
            <li>เปิดเว็บไซต์ด้วย Chrome หรือ Edge</li>
            <li>กดปุ่ม &ldquo;ติดตั้งแอปทันที&rdquo; ด้านบน หรือกดเมนู ⋮ มุมขวาบน</li>
            <li>เลือก &ldquo;ติดตั้งแอป&rdquo; หรือ &ldquo;เพิ่มลงในหน้าจอหลัก&rdquo;</li>
            <li>ยืนยันการติดตั้ง</li>
          </ol>
        </section>

        <section className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-2 md:col-span-2">
          <div className="flex items-center gap-2 text-[#4979B9] font-bold">
            <Laptop className="w-5 h-5" />
            <h2>คอมพิวเตอร์ Windows และ macOS</h2>
          </div>
          <p className="text-sm text-[#20243A] leading-relaxed pt-1">
            เปิดด้วย <strong>Google Chrome</strong> หรือ <strong>Microsoft Edge</strong> แล้วคลิกไอคอนติดตั้ง (รูปหน้าจอที่มีลูกศรลง) ที่ด้านขวาของแถบที่อยู่ URL หรือเลือกจากเมนู ⋮ → บันทึกและแชร์ → ติดตั้ง HOR 1 Football
          </p>
        </section>
      </div>
    </div>
  );
};
