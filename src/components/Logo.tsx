import React from 'react';

export const InklineLogoMark: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg
    viewBox="0 0 40 40"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <rect width="40" height="40" rx="11" fill="#13294B" />
    {/* Bold twin quotation glyph representing highlighted words */}
    <path
      d="M11 21.5C11 16.4 13.8 12.6 18.2 11L19.6 13.4C16.9 14.7 15.6 16.5 15.5 18.7H18.8V24.8H11V21.5Z"
      fill="#FFFFFF"
    />
    <path
      d="M21.8 21.5C21.8 16.4 24.6 12.6 29 11L30.4 13.4C27.7 14.7 26.4 16.5 26.3 18.7H29.6V24.8H21.8V21.5Z"
      fill="#E2EBF6"
    />
    {/* Iconic golden highlighter underline stroke */}
    <rect x="9.5" y="28.2" width="21" height="3.2" rx="1.6" fill="#FACC15" />
  </svg>
);
