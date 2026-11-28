import React from 'react';

interface BrandLogoProps {
  compact?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ compact = false }) => {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span
        className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
        style={{
          background: 'linear-gradient(145deg, rgba(255,255,255,0.22), rgba(255,255,255,0.05))',
          border: '1px solid rgba(255,255,255,0.28)',
          boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.45), 0 6px 18px rgba(0,0,0,0.3)',
        }}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="7.5" stroke="currentColor" strokeWidth="1.8" opacity="0.9" />
          <circle cx="12" cy="12" r="2.2" fill="#60A5FA" />
          <path d="M12 2.5V6M12 18V21.5M2.5 12H6M18 12H21.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" opacity="0.7" />
        </svg>
      </span>
      {!compact && (
        <span className="font-semibold tracking-tight text-[15px] sm:text-base leading-none" style={{ color: 'var(--c-label)' }}>
          csuzdemo<span className="opacity-45 font-normal">.uz</span>
        </span>
      )}
    </span>
  );
};
