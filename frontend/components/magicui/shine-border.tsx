/**
 * Shine Border Component
 * ======================
 * Animated border with shine effect
 * From Magic UI
 */

'use client';

import React from 'react';
import { cn } from '@/lib/utils';

interface ShineBorderProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
  color?: string;
  borderRadius?: number;
  borderWidth?: number;
  duration?: number;
}

export default function ShineBorder({
  children,
  className,
  color = 'rgba(59, 130, 246, 0.5)',
  borderRadius = 8,
  borderWidth = 2,
  duration = 14,
  onClick,
  ...props
}: ShineBorderProps) {
  return (
    <div
      className={cn('relative overflow-hidden', className)}
      style={{
        borderRadius: `${borderRadius}px`,
        padding: `${borderWidth}px`,
      }}
      onClick={onClick}
      {...props}
    >
      {/* Shine Effect */}
      <div
        className="absolute inset-0 z-0"
        style={{
          background: `linear-gradient(90deg, transparent, ${color}, transparent)`,
          animation: `shine ${duration}s linear infinite`,
        }}
      />
      
      {/* Content */}
      <div
        className="relative z-10 h-full w-full"
        style={{
          borderRadius: `${borderRadius - borderWidth}px`,
        }}
      >
        {children}
      </div>
      
      <style jsx>{`
        @keyframes shine {
          0% {
            transform: translateX(-100%) translateY(-100%) rotate(30deg);
          }
          100% {
            transform: translateX(100%) translateY(100%) rotate(30deg);
          }
        }
      `}</style>
    </div>
  );
}

