import React from 'react';
import { ArrowRight } from 'lucide-react';

export function PrimaryButton({ children = 'Continue', onClick, className = '', showArrow = true, type = 'button' }) {
  return (
    <button
      type={type}
      onClick={onClick}
      className={`group inline-flex items-center gap-2 rounded-full bg-primary
        px-6 py-3 text-sm font-semibold text-white shadow-card
        transition-all duration-200 ease-out
        hover:bg-primary-hover hover:-translate-y-0.5 hover:shadow-floating
        active:translate-y-0 active:scale-[0.97]
        focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background
        ${className}`}
    >
      {children}
      {showArrow && (
        <ArrowRight
          size={16}
          strokeWidth={2.5}
          className="transition-transform duration-200 ease-out group-hover:translate-x-1"
        />
      )}
    </button>
  );
}

export function SecondaryButton({ children = 'Cancel', onClick, className = '', type = 'button' }) {
  return (
    <button
      type={type}
      onClick={onClick}
      className={`inline-flex items-center gap-2 rounded-full bg-transparent
        border border-white/10 px-6 py-3 text-sm font-medium text-textPrimary
        transition-all duration-200 ease-out
        hover:border-white/25 hover:bg-surface hover:-translate-y-0.5
        active:translate-y-0 active:scale-[0.97]
        focus:outline-none focus-visible:ring-2 focus-visible:ring-textMuted focus-visible:ring-offset-2 focus-visible:ring-offset-background
        ${className}`}
    >
      {children}
    </button>
  );
}

export default PrimaryButton;
