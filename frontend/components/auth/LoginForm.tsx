/**
 * Login Form Component
 * ====================
 * User authentication form with validation and error handling.
 */

'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { formatErrorMessage } from '@/lib/api/client';
import RippleButton from '@/components/magicui/ripple-button';
import TextHighlighter from '@/components/magicui/text-highlighter';
import ShineBorder from '@/components/magicui/shine-border';
import ThemeToggle from '@/components/layout/ThemeToggle';
import ForgotPasswordModal from '@/components/auth/ForgotPasswordModal';

/**
 * Login Form Component
 */
export default function LoginForm() {
  // ========== STATE ==========
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  
  const { login } = useAuth();

  // ========== HANDLERS ==========

  /**
   * Handle form submission
   */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      await login({ username, password });
      // Navigation is handled by AuthContext
    } catch (err) {
      setError(formatErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  };

  // ========== RENDER ==========

  return (
    <div className="min-h-screen transition-colors duration-300 relative"
         style={{ 
           background: 'var(--background)',
           color: 'var(--foreground)'
         }}>
      {/* Theme Toggle - Top Center */}
      <div className="flex justify-center pt-8 pb-4">
        <ThemeToggle />
      </div>
      
      <div className="flex items-center justify-center px-4 pb-8">
        <ShineBorder
        className="max-w-md w-full rounded-2xl shadow-2xl relative z-10"
        color="var(--accent)"
        borderWidth={2}
        duration={14}
      >
        <div className="space-y-8 p-10" style={{ background: 'var(--card-bg)' }}>
          {/* Header */}
          <div className="text-center">
            <div className="w-16 h-16 rounded-full mx-auto mb-4 flex items-center justify-center glow-effect"
                 style={{ 
                   background: 'linear-gradient(135deg, var(--primary), var(--accent))',
                 }}>
              <svg className="w-10 h-10" fill="none" stroke="white" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
              </svg>
            </div>
            <h2 className="text-4xl font-bold mb-2" style={{ color: 'var(--foreground)' }}>
              <TextHighlighter 
                text="Welcome Back" 
                words={['Welcome', 'Back']} 
                duration={1500}
                highlightClassName="glow-text"
              />
            </h2>
            <p style={{ color: 'var(--gray-600)' }}>
              Sign in to manage your tasks
            </p>
          </div>

        {/* Error Message */}
        {error && (
          <div className="px-4 py-3 rounded-lg" style={{ 
            background: 'var(--error-light)', 
            border: `1px solid var(--error)`,
            color: 'var(--error)'
          }}>
            <p className="text-sm font-medium">{error}</p>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Username Field */}
          <div>
            <label htmlFor="username" className="block text-sm font-semibold mb-2" style={{ color: 'var(--foreground)' }}>
              Username or Email
            </label>
            <input
              id="username"
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-4 py-3 rounded-lg transition duration-200 focus:outline-none focus:ring-2"
              style={{
                border: `2px solid var(--input-border)`,
                background: 'var(--input-bg)',
                color: 'var(--foreground)'
              }}
              placeholder="Enter your username or email"
              disabled={isLoading}
            />
          </div>

          {/* Password Field */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label htmlFor="password" className="block text-sm font-semibold" style={{ color: 'var(--foreground)' }}>
                Password
              </label>
              <button
                type="button"
                onClick={() => setShowForgotPassword(true)}
                className="text-sm font-medium transition-colors hover:underline"
                style={{ color: 'var(--accent)' }}
              >
                Forgot Password?
              </button>
            </div>
            <input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 rounded-lg transition duration-200 focus:outline-none focus:ring-2"
              style={{
                border: `2px solid var(--input-border)`,
                background: 'var(--input-bg)',
                color: 'var(--foreground)'
              }}
              placeholder="Enter your password"
              disabled={isLoading}
            />
          </div>

          {/* Submit Button */}
          <RippleButton
            type="submit"
            disabled={isLoading}
            className="w-full py-3 px-4 rounded-lg font-semibold focus:outline-none focus:ring-2 transition duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg glow-effect"
            style={{
              background: 'linear-gradient(135deg, var(--primary), var(--accent))',
              color: 'white'
            }}
            rippleColor="rgba(255, 255, 255, 0.6)"
          >
            {isLoading ? (
              <span className="flex items-center justify-center">
                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Signing in...
              </span>
            ) : (
              'Sign In'
            )}
          </RippleButton>
        </form>

          {/* Register Link */}
          <div className="text-center pt-4" style={{ borderTop: `2px solid var(--border)` }}>
            <p style={{ color: 'var(--gray-600)' }}>
              Don't have an account?{' '}
              <Link href="/register" className="font-semibold transition-colors" style={{ color: 'var(--accent)' }}>
                Sign up
              </Link>
            </p>
          </div>
        </div>
      </ShineBorder>
      </div>

      {/* Forgot Password Modal */}
      <ForgotPasswordModal
        isOpen={showForgotPassword}
        onClose={() => setShowForgotPassword(false)}
        onSuccess={() => {
          setShowForgotPassword(false);
          // Optionally clear form or show success message
        }}
      />
    </div>
  );
}

