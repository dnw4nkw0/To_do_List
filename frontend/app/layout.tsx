/**
 * Root Layout
 * ===========
 * Main layout wrapper for the entire application.
 * Provides global styles, fonts, and context providers.
 */

import type { Metadata } from 'next';
import { Lexend_Deca, Modak } from 'next/font/google';
import './globals.css';
import { AuthProvider } from '@/contexts/AuthContext';
import { ThemeProvider } from '@/contexts/ThemeContext';
import ErrorBoundary from '@/components/errors/ErrorBoundary';

const lexendDeca = Lexend_Deca({ 
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-lexend',
});
const modak = Modak({ 
  weight: '400',
  subsets: ['latin'],
  variable: '--font-modak',
});

export const metadata: Metadata = {
  title: 'To-Do List App - Organize Your Tasks',
  description: 'A secure, feature-rich to-do list application with calendar view and task management.',
  keywords: ['todo', 'task management', 'productivity', 'calendar'],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={`${lexendDeca.className} ${modak.variable}`}>
        <ErrorBoundary>
          <ThemeProvider>
            <AuthProvider>
              {children}
            </AuthProvider>
          </ThemeProvider>
        </ErrorBoundary>
      </body>
    </html>
  );
}
