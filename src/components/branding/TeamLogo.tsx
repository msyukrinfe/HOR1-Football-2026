import React, { useState } from 'react';
import { Shield } from 'lucide-react';
import { TEAM_MAP } from '../../lib/competition/constants';

interface TeamLogoProps {
  code: number | null;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<TeamLogoProps['size']>, string> = {
  xs: 'w-7 h-7 p-0.5 rounded-lg',
  sm: 'w-10 h-10 p-1 rounded-xl',
  md: 'w-12 h-12 p-1 rounded-xl',
  lg: 'w-16 h-16 p-1.5 rounded-2xl',
  xl: 'w-24 h-24 p-2 rounded-2xl',
};

export const TeamLogo: React.FC<TeamLogoProps> = ({
  code,
  size = 'md',
  className = '',
}) => {
  const [imgError, setImgError] = useState(false);
  const team = code !== null ? TEAM_MAP[code] : undefined;

  if (!team || imgError) {
    return (
      <div
        className={`aspect-square shrink-0 bg-[#F2F6F9] border border-[#E2E8F0] flex flex-col items-center justify-center text-[#64748B] ${SIZE_CLASSES[size]} ${className}`}
        aria-label={code ? `รหัส ${code}` : 'รอจับฉลาก'}
      >
        <Shield className="w-1/2 h-1/2 opacity-60" />
        {code !== null && (
          <span className="font-score text-[11px] font-bold leading-none text-[#20243A] mt-0.5">
            {code}
          </span>
        )}
      </div>
    );
  }

  return (
    <div
      className={`aspect-square shrink-0 bg-white border border-[#E2E8F0] flex items-center justify-center overflow-hidden ${SIZE_CLASSES[size]} ${className}`}
    >
      <img
        src={team.logoUrl}
        alt={`โลโก้ทีม ${team.name}`}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className="w-full h-full object-contain"
        loading="lazy"
      />
    </div>
  );
};
