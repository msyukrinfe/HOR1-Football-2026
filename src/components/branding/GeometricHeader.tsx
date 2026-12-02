import React from 'react';
import { Calendar, MapPin } from 'lucide-react';
import { EVENT_INFO } from '../../lib/competition/constants';
import { PWAInstallButton } from '../pwa/PWAInstallButton';

interface GeometricHeaderProps {
  compact?: boolean;
  rightSlot?: React.ReactNode;
}

export const GeometricHeader: React.FC<GeometricHeaderProps> = ({ compact = false, rightSlot }) => {
  return (
    <section className="low-poly-hero text-white overflow-hidden rounded-2xl border border-[#514B9B]/30 shadow-sm">
      {/* Low-poly SVG geometric pattern inspired by apptheme.jpg */}
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none select-none"
        viewBox="0 0 1200 420"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <polygon points="0,0 380,0 240,220 0,160" fill="#7053A0" fillOpacity="0.45" />
        <polygon points="380,0 720,0 520,180 240,220" fill="#514B9B" fillOpacity="0.55" />
        <polygon points="720,0 1200,0 1200,190 880,140" fill="#4979B9" fillOpacity="0.55" />
        <polygon points="0,160 240,220 140,420 0,420" fill="#433E85" fillOpacity="0.6" />
        <polygon points="240,220 520,180 420,420 140,420" fill="#4979B9" fillOpacity="0.35" />
        <polygon points="880,140 1200,190 1200,420 790,420" fill="#3B649E" fillOpacity="0.45" />
        {/* Orange & gold angular accent facets from apptheme.jpg */}
        <polygon points="940,0 1050,0 980,115" fill="#F47B20" fillOpacity="0.88" />
        <polygon points="1050,0 1130,0 1010,165 980,115" fill="#F9BE13" fillOpacity="0.9" />
        <polygon points="0,360 110,420 0,420" fill="#F47B20" fillOpacity="0.85" />
        <polygon points="860,360 990,420 790,420" fill="#F9BE13" fillOpacity="0.85" />
      </svg>

      <div className={`relative z-10 ${compact ? 'px-5 py-5 md:px-7 md:py-6' : 'px-5 py-6 md:px-8 md:py-8'}`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-start sm:items-center gap-4">
            {/* Circular Event Logo matching apptheme.jpg badge */}
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-white p-1 shrink-0 shadow-md overflow-hidden border-2 border-[#F9BE13]">
              <img
                src="/icons/icon-512.png"
                alt="โลโก้งานฟุตบอลประเพณีหอ 1 ม.อ.ปัตตานี ครั้งที่ 10"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover rounded-full"
              />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-[#F9BE13]">
                <span className="font-score tracking-wide uppercase text-sm font-bold">
                  {EVENT_INFO.englishName}
                </span>
                <span aria-hidden="true" className="text-white/50">·</span>
                <span className="font-score text-sm font-bold text-white bg-[#F47B20] px-2 py-0.5 rounded">
                  10th Anniversary
                </span>
              </div>

              <h1 className="text-xl sm:text-2xl md:text-3xl font-bold leading-snug mt-1 text-white">
                {EVENT_INFO.eventName}
              </h1>

              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-white/90">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#F9BE13]" />
                  {EVENT_INFO.eventDateThai}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#F9BE13]" />
                  {EVENT_INFO.location}
                </span>
                <span className="font-score tracking-wider font-bold text-[#F9BE13]">
                  {EVENT_INFO.slogan}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <PWAInstallButton variant="hero" />
            {rightSlot}
          </div>
        </div>
      </div>
    </section>
  );
};
