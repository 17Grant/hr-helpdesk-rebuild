import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check } from 'lucide-react';

interface Option {
  value: string;
  label: string;
}

interface CustomSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: Option[];
  placeholder?: string;
  className?: string;
}

export default function CustomSelect({
  value,
  onChange,
  options,
  placeholder = 'Select...',
  className = '',
}: CustomSelectProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Close on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, []);

  const selected = options.find(o => o.value === value);
  const displayLabel = selected ? selected.label : placeholder;

  return (
    <div ref={ref} className={`relative ${className}`}>
      {/* Trigger */}
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between gap-2 px-4 py-2.5 rounded-2xl text-sm
          transition-all duration-150 focus:outline-none"
        style={{
          background: '#151F32',
          color: selected ? '#F8FAFC' : '#94A3B8',
          border: open ? '1px solid #EA580C' : '1px solid rgba(255,255,255,0.06)',
          boxShadow: open ? '0 0 0 3px rgba(234,88,12,0.12)' : 'none',
        }}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <span className="truncate">{displayLabel}</span>
        <ChevronDown
          size={15}
          className="shrink-0 transition-transform duration-200"
          style={{
            color: '#94A3B8',
            transform: open ? 'rotate(180deg)' : 'rotate(0deg)',
          }}
        />
      </button>

      {/* Dropdown panel */}
      <div
        role="listbox"
        style={{
          position: 'absolute',
          top: 'calc(100% + 6px)',
          left: 0,
          right: 0,
          zIndex: 50,
          background: '#151F32',
          border: '1px solid rgba(255,255,255,0.08)',
          borderRadius: '1rem',
          boxShadow: '0 16px 40px -8px rgba(0,0,0,0.6)',
          overflow: 'hidden',
          transformOrigin: 'top center',
          transform: open ? 'scaleY(1) translateY(0)' : 'scaleY(0.92) translateY(-6px)',
          opacity: open ? 1 : 0,
          pointerEvents: open ? 'auto' : 'none',
          transition: 'transform 0.18s cubic-bezier(0.16,1,0.3,1), opacity 0.15s ease',
        }}
      >
        <div style={{ maxHeight: '220px', overflowY: 'auto', padding: '4px' }}>
          {options.map(opt => {
            const isActive = opt.value === value;
            return (
              <button
                key={opt.value}
                role="option"
                aria-selected={isActive}
                type="button"
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl
                  text-sm text-left transition-colors duration-100"
                style={{
                  background: isActive ? 'rgba(234,88,12,0.10)' : 'transparent',
                  color: isActive ? '#EA580C' : '#94A3B8',
                }}
                onMouseEnter={e => {
                  if (!isActive) {
                    (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.04)';
                    (e.currentTarget as HTMLElement).style.color = '#F8FAFC';
                  }
                }}
                onMouseLeave={e => {
                  if (!isActive) {
                    (e.currentTarget as HTMLElement).style.background = 'transparent';
                    (e.currentTarget as HTMLElement).style.color = '#94A3B8';
                  }
                }}
              >
                <span>{opt.label}</span>
                {isActive && <Check size={13} strokeWidth={2.5} style={{ color: '#EA580C', flexShrink: 0 }} />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}