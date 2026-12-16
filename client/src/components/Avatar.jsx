import { useState } from 'react';
import { getInitials } from '../utils/formatters';

const SIZE_MAP = {
  xs: 'h-7 w-7 text-xs',
  sm: 'h-9 w-9 text-xs',
  md: 'h-11 w-11 text-sm',
  lg: 'h-14 w-14 text-base',
  xl: 'h-20 w-20 text-xl'
};

export default function Avatar({ name, src, size = 'md', className = '' }) {
  const [failedSrc, setFailedSrc] = useState(null);
  const sizeClass = SIZE_MAP[size] || SIZE_MAP.md;

  if (src && failedSrc !== src) {
    return (
      <img
        src={src}
        alt={name || 'Student avatar'}
        onError={() => setFailedSrc(src)}
        className={`${sizeClass} shrink-0 rounded-full border border-[#E2E8F0] object-cover bg-slate-100 ${className}`}
      />
    );
  }

  return (
    <div
      aria-label={name || 'Avatar'}
      className={`${sizeClass} flex shrink-0 items-center justify-center rounded-full border border-indigo-200/80 bg-[#EEF2FF] font-semibold text-[#4F46E5] ${className}`}
    >
      {getInitials(name)}
    </div>
  );
}
