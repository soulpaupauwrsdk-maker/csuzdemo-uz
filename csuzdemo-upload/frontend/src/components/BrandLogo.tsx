import React from 'react';

interface BrandLogoProps {
  compact?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ compact = false }) => {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg width="30" height="30" viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <polygon
          points="16,2 28,9 28,23 16,30 4,23 4,9"
          fill="rgba(0,229,160,0.12)"
          stroke="#00E5A0"
          strokeWidth="1.8"
        />
        <polygon points="16,8 23,16 16,24 9,16" fill="none" stroke="#38BDF8" strokeWidth="1.6" />
        <circle cx="16" cy="16" r="2.8" fill="#00E5A0" />
      </svg>
      {!compact && (
        <span className="inline-flex items-baseline gap-1 font-black tracking-tight text-base sm:text-lg leading-none">
          <span className="text-[#00E5A0]">CSUZ</span>
          <span style={{ color: 'var(--c-label)' }}>DEMO</span>
          <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-[#00E5A0]/15 text-[#00E5A0] border border-[#00E5A0]/30">
            .UZ
          </span>
        </span>
      )}
    </span>
  );
};
