import React from 'react';

export const GoldDivider: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`flex items-center justify-center gap-3 select-none ${className}`} aria-hidden="true">
    <span className="h-px flex-1 max-w-[96px] bg-gradient-to-l from-[#C5A059]/65 to-transparent" />
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="text-[#C5A059] shrink-0">
      <path d="M12 3l2.2 4.8L19 10l-4.8 2.2L12 17l-2.2-4.8L5 10l4.8-2.2L12 3z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
      <circle cx="12" cy="10" r="1.4" fill="currentColor" />
    </svg>
    <span className="h-px flex-1 max-w-[96px] bg-gradient-to-r from-[#C5A059]/65 to-transparent" />
  </div>
);

export const MufrehLogoMark: React.FC<{ size?: number; className?: string }> = ({ size = 34, className = '' }) => (
  <img
    src="/src/assets/images/mufreh_icon_green_1798404047649.jpg"
    alt="مُفرح"
    width={size}
    height={size}
    referrerPolicy="no-referrer"
    className={`rounded-xl object-cover border border-[#C5A059]/40 shadow-xs shrink-0 ${className}`}
    style={{ width: size, height: size }}
  />
);

export const SurahBannerFrame: React.FC<{ title: string }> = ({ title }) => (
  <div className="relative my-4 py-2.5 px-6 flex items-center justify-center rounded-xl border border-[#C5A059]/45 bg-[var(--primary-soft)]">
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      className="absolute right-3 text-[#C5A059]/75 shrink-0"
      aria-hidden="true"
    >
      <rect x="6" y="6" width="12" height="12" stroke="currentColor" strokeWidth="1.4" />
      <rect x="6" y="6" width="12" height="12" stroke="currentColor" strokeWidth="1.4" transform="rotate(45 12 12)" />
    </svg>
    <span className="font-quran text-xl sm:text-2xl text-[var(--primary)] font-normal tracking-normal">
      {title}
    </span>
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      className="absolute left-3 text-[#C5A059]/75 shrink-0"
      aria-hidden="true"
    >
      <rect x="6" y="6" width="12" height="12" stroke="currentColor" strokeWidth="1.4" />
      <rect x="6" y="6" width="12" height="12" stroke="currentColor" strokeWidth="1.4" transform="rotate(45 12 12)" />
    </svg>
  </div>
);
