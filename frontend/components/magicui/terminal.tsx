/**
 * Terminal Component
 * ==================
 * Styled terminal/code block component
 * From Magic UI
 */

'use client';

import React, { useState } from 'react';
import { cn } from '@/lib/utils';

interface TerminalProps {
  children: React.ReactNode;
  className?: string;
  title?: string;
  showLineNumbers?: boolean;
  collapsible?: boolean;
  defaultCollapsed?: boolean;
}

export default function Terminal({
  children,
  className,
  title = 'Terminal',
  showLineNumbers = false,
  collapsible = false,
  defaultCollapsed = false,
}: TerminalProps) {
  const [copied, setCopied] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(defaultCollapsed);

  const handleCopy = () => {
    if (typeof children === 'string') {
      navigator.clipboard.writeText(children);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  // Split content into lines if showLineNumbers is true
  const lines = showLineNumbers && typeof children === 'string' 
    ? children.split('\n') 
    : null;

  return (
    <div
      className={cn(
        'rounded-lg overflow-hidden border border-gray-300 dark:border-gray-700',
        'bg-white dark:bg-gray-900 shadow-2xl',
        className
      )}
    >
      {/* Terminal Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-gray-100 dark:bg-gray-800 border-b border-gray-300 dark:border-gray-700">
        <div className="flex items-center gap-2">
          {/* Traffic Light Buttons */}
          <div className="flex gap-2">
            <div className="w-3 h-3 rounded-full bg-red-500" />
            <div className="w-3 h-3 rounded-full bg-yellow-500" />
            <div className="w-3 h-3 rounded-full bg-green-500" />
          </div>
          
          {/* Title */}
          <span className="ml-2 text-sm text-gray-600 dark:text-gray-400">{title}</span>
        </div>
        
        <div className="flex items-center gap-2">
          {/* Copy Button */}
          <button
            onClick={handleCopy}
            className="p-1.5 rounded hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
            title="Copy to clipboard"
          >
            {copied ? (
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            ) : (
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
            )}
          </button>
          
          {/* Collapse Toggle Button */}
          {collapsible && (
            <button
              onClick={() => setIsCollapsed(!isCollapsed)}
              className="p-1.5 rounded hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white flex items-center gap-1.5"
              title={isCollapsed ? "Expand" : "Collapse"}
            >
              <span className="text-xs font-medium">{isCollapsed ? 'Show' : 'Hide'}</span>
              {isCollapsed ? (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              ) : (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                </svg>
              )}
            </button>
          )}
        </div>
      </div>
      
      {/* Terminal Content */}
      {!isCollapsed && (
        <div className="p-4 font-mono text-sm overflow-x-auto transition-all duration-300 ease-in-out">
          {showLineNumbers && lines ? (
            <div className="flex">
              {/* Line Numbers */}
              <div className="select-none text-gray-400 dark:text-gray-600 pr-4 text-right">
                {lines.map((_, index) => (
                  <div key={index}>{index + 1}</div>
                ))}
              </div>
              
              {/* Code Content */}
              <div className="flex-1 text-blue-700 dark:text-green-400">
                {lines.map((line, index) => (
                  <div key={index}>{line || '\u00A0'}</div>
                ))}
              </div>
            </div>
          ) : (
            <pre className="text-blue-700 dark:text-green-400 whitespace-pre-wrap">
              {children}
            </pre>
          )}
        </div>
      )}
    </div>
  );
}

