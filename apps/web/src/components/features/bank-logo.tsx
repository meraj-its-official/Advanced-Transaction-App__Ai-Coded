'use client';

import React from 'react';
import { IndianBank, findBankByName } from '@/lib/indian-banks';

interface BankLogoProps {
  bank?: IndianBank;
  bankName?: string;
  size?: 'sm' | 'md' | 'lg';
}

const sizeMap = {
  sm: 'w-8 h-8 rounded-lg',
  md: 'w-10 h-10 rounded-xl',
  lg: 'w-12 h-12 rounded-2xl',
};

export function BankLogo({ bank, bankName, size = 'md' }: BankLogoProps) {
  const resolved = bank || findBankByName(bankName);
  const id = resolved?.id || 'default';
  const primary = resolved?.primaryColor || '#4f46e5';
  const secondary = resolved?.secondaryColor || '#818cf8';
  const label =
    resolved?.shortName?.slice(0, 3) ||
    (bankName ? bankName.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase() : 'BNK');

  return (
    <div
      className={`${sizeMap[size]} shrink-0 flex items-center justify-center relative overflow-hidden shadow-md border border-white/15`}
      style={{
        background: `linear-gradient(135deg, ${primary} 0%, ${secondary} 140%)`,
      }}
    >
      {/* Distinct geometric SVG emblems for Major Indian Banks */}
      {id === 'sbi' ? (
        <svg viewBox="0 0 32 32" className="w-6 h-6">
          <circle cx="16" cy="16" r="10.5" fill="#ffffff" />
          <circle cx="16" cy="14" r="3" fill={primary} />
          <rect x="14.7" y="16" width="2.6" height="10.5" fill={primary} />
        </svg>
      ) : id === 'hdfc' ? (
        <svg viewBox="0 0 32 32" className="w-6 h-6">
          <rect x="5" y="5" width="22" height="22" fill="#ed232a" rx="2" />
          <rect x="9" y="9" width="14" height="14" fill="#ffffff" />
          <rect x="13" y="13" width="6" height="6" fill="#004c8f" />
          <rect x="14.5" y="5" width="3" height="22" fill="#ffffff" opacity="0.9" />
          <rect x="5" y="14.5" width="22" height="3" fill="#ffffff" opacity="0.9" />
        </svg>
      ) : id === 'icici' ? (
        <svg viewBox="0 0 32 32" className="w-6 h-6">
          <circle cx="16" cy="16" r="11" fill="#ffffff" fillOpacity="0.16" />
          <path
            d="M16 6c-3 4-5 7-5 10.5a5 5 0 0010 0C21 13 19 10 16 6zm0 14a2.2 2.2 0 01-2.2-2.2c0-1.6 1.1-3.1 2.2-4.7 1.1 1.6 2.2 3.1 2.2 4.7A2.2 2.2 0 0116 20z"
            fill="#ffffff"
          />
        </svg>
      ) : id === 'axis' ? (
        <svg viewBox="0 0 32 32" className="w-6 h-6">
          <path d="M16 5L6 26h5.5l4.5-9.5L20.5 26H26L16 5z" fill="#ffffff" />
          <path d="M11 20h10l-5-4-5 4z" fill="#f9a8d4" />
        </svg>
      ) : id === 'kotak' ? (
        <svg viewBox="0 0 32 32" className="w-6 h-6">
          <path
            d="M10.5 11.5c-2.5 0-4.5 2-4.5 4.5s2 4.5 4.5 4.5c2 0 3.7-1.4 5.5-4.5 1.8 3.1 3.5 4.5 5.5 4.5 2.5 0 4.5-2 4.5-4.5s-2-4.5-4.5-4.5c-2 0-3.7 1.4-5.5 4.5-1.8-3.1-3.5-4.5-5.5-4.5z"
            fill="none"
            stroke="#ffffff"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      ) : id === 'pnb' ? (
        <svg viewBox="0 0 32 32" className="w-6 h-6">
          <circle cx="16" cy="16" r="10.5" fill="none" stroke="#fde047" strokeWidth="2.2" />
          <path d="M16 8v16M8 16h16M10.3 10.3l11.4 11.4M21.7 10.3L10.3 21.7" stroke="#fde047" strokeWidth="1.6" />
          <circle cx="16" cy="16" r="3" fill="#ffffff" />
        </svg>
      ) : (
        <svg viewBox="0 0 32 32" className="w-7 h-7">
          <rect x="3" y="3" width="26" height="26" rx="6" fill="#000000" fillOpacity="0.22" />
          <text
            x="16"
            y="19.5"
            textAnchor="middle"
            fill="#ffffff"
            fontSize={label.length >= 3 ? '9.5' : '11'}
            fontWeight="800"
            fontFamily="system-ui, sans-serif"
          >
            {label}
          </text>
        </svg>
      )}
    </div>
  );
}

export default BankLogo;
