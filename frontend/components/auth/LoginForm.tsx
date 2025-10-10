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

/**
 * Login Form Component
 */
export default function LoginForm() {
  // ========== STATE ==========
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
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
    <div className="min-h-screen flex items-center justify-center bg-white dark:bg-black px-4 transition-colors duration-200">
      <ShineBorder
        className="max-w-md w-full rounded-2xl shadow-2xl"
        color="rgba(59, 130, 246, 0.7)"
        borderWidth={3}
        duration={12}
      >
        <div className="space-y-8 p-10">
          {/* Header */}
          <div className="text-center">
            <div className="w-16 h-16 bg-blue-800 dark:bg-blue-600 rounded-full mx-auto mb-4 flex items-center justify-center">
              <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
              </svg>
            </div>
            <h2 className="text-4xl font-bold text-black dark:text-white mb-2">
              <TextHighlighter text="Welcome Back" words={['Welcome', 'Back']} duration={1500} />
            </h2>
            <p className="text-gray-700 dark:text-gray-300">
              Sign in to manage your tasks
            </p>
          </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
            <p className="text-sm">{error}</p>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Username Field */}
          <div>
            <label htmlFor="username" className="block text-sm font-semibold text-black dark:text-white mb-2">
              Username or Email
            </label>
            <input
              id="username"
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-4 py-3 border-2 border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-blue-800 dark:focus:ring-blue-600 focus:border-blue-800 dark:focus:border-blue-600 text-black dark:text-white bg-white dark:bg-gray-800 transition duration-200"
              placeholder="Enter your username or email"
              disabled={isLoading}
            />
          </div>

          {/* Password Field */}
          <div>
            <label htmlFor="password" className="block text-sm font-semibold text-black dark:text-white mb-2">
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 border-2 border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-blue-800 dark:focus:ring-blue-600 focus:border-blue-800 dark:focus:border-blue-600 text-black dark:text-white bg-white dark:bg-gray-800 transition duration-200"
              placeholder="Enter your password"
              disabled={isLoading}
            />
          </div>

          {/* Submit Button */}
          <RippleButton
            type="submit"
            disabled={isLoading}
            className="w-full bg-blue-800 dark:bg-blue-600 text-white py-3 px-4 rounded-lg font-semibold hover:bg-blue-900 dark:hover:bg-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-800 dark:focus:ring-blue-600 focus:ring-offset-2 transition duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
            rippleColor="rgba(255, 255, 255, 0.5)"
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
          <div className="text-center pt-4 border-t-2 border-gray-200 dark:border-gray-800">
            <p className="text-gray-700 dark:text-gray-300">
              Don't have an account?{' '}
              <Link href="/register" className="text-blue-800 dark:text-blue-400 hover:text-blue-900 dark:hover:text-blue-300 font-semibold">
                Sign up
              </Link>
            </p>
          </div>
        </div>
      </ShineBorder>
    </div>
  );
}

