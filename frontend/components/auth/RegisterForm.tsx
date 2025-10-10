/**
 * Register Form Component
 * ========================
 * User registration form with validation and password strength indicator.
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

/**
 * Register Form Component
 */
export default function RegisterForm() {
  // ========== STATE ==========
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    full_name: ''
  });
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  const { register } = useAuth();

  // ========== HANDLERS ==========

  /**
   * Handle input change
   */
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  /**
   * Validate form data
   */
  const validateForm = (): string | null => {
    // Check all required fields
    if (!formData.username || !formData.email || !formData.password) {
      return 'Please fill in all required fields';
    }

    // Validate username length
    if (formData.username.length < 3) {
      return 'Username must be at least 3 characters';
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      return 'Please enter a valid email address';
    }

    // Validate password length (updated requirement: 12 characters)
    if (formData.password.length < 12) {
      return 'Password must be at least 12 characters';
    }

    // Check password complexity
    if (!/[A-Z]/.test(formData.password)) {
      return 'Password must contain at least one uppercase letter';
    }
    if (!/[a-z]/.test(formData.password)) {
      return 'Password must contain at least one lowercase letter';
    }
    if (!/[0-9]/.test(formData.password)) {
      return 'Password must contain at least one number';
    }

    // Confirm passwords match
    if (formData.password !== formData.confirmPassword) {
      return 'Passwords do not match';
    }

    return null;
  };

  /**
   * Handle form submission
   */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Validate form
    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsLoading(true);

    try {
      await register({
        username: formData.username,
        email: formData.email,
        password: formData.password,
        full_name: formData.full_name || undefined
      });
      // Navigation is handled by AuthContext
    } catch (err) {
      setError(formatErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Get password strength indicator
   */
  const getPasswordStrength = (): { strength: string; color: string; width: string } => {
    const password = formData.password;
    let score = 0;

    if (password.length >= 8) score++;
    if (password.length >= 12) score++;
    if (/[a-z]/.test(password)) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^a-zA-Z0-9]/.test(password)) score++;

    if (score <= 2) return { strength: 'Weak', color: 'bg-red-500', width: 'w-1/3' };
    if (score <= 4) return { strength: 'Medium', color: 'bg-yellow-500', width: 'w-2/3' };
    return { strength: 'Strong', color: 'bg-green-500', width: 'w-full' };
  };

  const passwordStrength = formData.password ? getPasswordStrength() : null;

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
          color="var(--gradient-cosmic)"
          borderWidth={2}
          duration={14}
        >
          <div className="space-y-6 p-10" style={{ background: 'var(--card-bg)' }}>
            {/* Header */}
            <div className="text-center">
              <div className="w-20 h-20 rounded-full mx-auto mb-4 flex items-center justify-center shadow-xl"
                   style={{ 
                     background: 'var(--gradient-cosmic)',
                   }}>
                <svg className="w-12 h-12" fill="none" stroke="white" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                </svg>
              </div>
              <h2 className="text-4xl font-bold mb-2" style={{ color: 'var(--foreground)' }}>
                <TextHighlighter 
                  text="Create Account" 
                  words={['Create', 'Account']} 
                  duration={1500}
                  highlightClassName="glow-text"
                />
              </h2>
              <p className="text-sm font-medium" style={{ color: 'var(--gray-600)' }}>
                Sign up to start organizing your tasks ✨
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

            {/* Registration Form */}
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Username Field */}
              <div>
                <label htmlFor="username" className="block text-sm font-semibold mb-2" style={{ color: 'var(--foreground)' }}>
                  Username *
                </label>
                <input
                  id="username"
                  name="username"
                  type="text"
                  required
                  value={formData.username}
                  onChange={handleChange}
                  className="w-full px-4 py-3 rounded-lg transition duration-200 focus:outline-none focus:ring-2"
                  style={{
                    border: `2px solid var(--input-border)`,
                    background: 'var(--input-bg)',
                    color: 'var(--foreground)'
                  }}
                  placeholder="Choose a username"
                  disabled={isLoading}
                />
              </div>

              {/* Email Field */}
              <div>
                <label htmlFor="email" className="block text-sm font-semibold mb-2" style={{ color: 'var(--foreground)' }}>
                  Email *
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  value={formData.email}
                  onChange={handleChange}
                  className="w-full px-4 py-3 rounded-lg transition duration-200 focus:outline-none focus:ring-2"
                  style={{
                    border: `2px solid var(--input-border)`,
                    background: 'var(--input-bg)',
                    color: 'var(--foreground)'
                  }}
                  placeholder="Enter your email"
                  disabled={isLoading}
                />
              </div>

              {/* Full Name Field (Optional) */}
              <div>
                <label htmlFor="full_name" className="block text-sm font-semibold mb-2" style={{ color: 'var(--foreground)' }}>
                  Full Name
                </label>
                <input
                  id="full_name"
                  name="full_name"
                  type="text"
                  value={formData.full_name}
                  onChange={handleChange}
                  className="w-full px-4 py-3 rounded-lg transition duration-200 focus:outline-none focus:ring-2"
                  style={{
                    border: `2px solid var(--input-border)`,
                    background: 'var(--input-bg)',
                    color: 'var(--foreground)'
                  }}
                  placeholder="Enter your full name (optional)"
                  disabled={isLoading}
                />
              </div>

              {/* Password Field */}
              <div>
                <label htmlFor="password" className="block text-sm font-semibold mb-2" style={{ color: 'var(--foreground)' }}>
                  Password *
                </label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  required
                  value={formData.password}
                  onChange={handleChange}
                  className="w-full px-4 py-3 rounded-lg transition duration-200 focus:outline-none focus:ring-2"
                  style={{
                    border: `2px solid var(--input-border)`,
                    background: 'var(--input-bg)',
                    color: 'var(--foreground)'
                  }}
                  placeholder="Create a strong password"
                  disabled={isLoading}
                />
                
                {/* Password Strength Indicator */}
                {passwordStrength && (
                  <div className="mt-2">
                    <div className="flex items-center justify-between text-xs mb-1" style={{ color: 'var(--gray-600)' }}>
                      <span>Password Strength:</span>
                      <span className="font-medium">{passwordStrength.strength}</span>
                    </div>
                    <div className="w-full rounded-full h-2" style={{ background: 'var(--gray-200)' }}>
                      <div 
                        className={`${passwordStrength.color} ${passwordStrength.width} h-2 rounded-full transition-all duration-300`}
                      ></div>
                    </div>
                  </div>
                )}
                
                <p className="mt-2 text-xs" style={{ color: 'var(--gray-500)' }}>
                  Must be at least 12 characters with uppercase, lowercase, and numbers
                </p>
              </div>

              {/* Confirm Password Field */}
              <div>
                <label htmlFor="confirmPassword" className="block text-sm font-semibold mb-2" style={{ color: 'var(--foreground)' }}>
                  Confirm Password *
                </label>
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type="password"
                  required
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  className="w-full px-4 py-3 rounded-lg transition duration-200 focus:outline-none focus:ring-2"
                  style={{
                    border: `2px solid var(--input-border)`,
                    background: 'var(--input-bg)',
                    color: 'var(--foreground)'
                  }}
                  placeholder="Confirm your password"
                  disabled={isLoading}
                />
              </div>

              {/* Submit Button */}
              <RippleButton
                type="submit"
                disabled={isLoading}
                className="w-full py-3 px-4 rounded-lg font-semibold focus:outline-none focus:ring-2 transition duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
                style={{
                  background: 'var(--gradient-cosmic)',
                  color: '#FFFFFF',
                  boxShadow: '0 4px 14px rgba(59, 130, 246, 0.5)'
                }}
                rippleColor="rgba(255, 255, 255, 0.6)"
              >
                {isLoading ? (
                  <span className="flex items-center justify-center">
                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Creating account...
                  </span>
                ) : (
                  'Create Account'
                )}
              </RippleButton>
            </form>

            {/* Login Link */}
            <div className="text-center pt-4" style={{ borderTop: `2px solid var(--border)` }}>
              <p style={{ color: 'var(--gray-600)' }}>
                Already have an account?{' '}
                <Link href="/login" className="font-semibold transition-colors" style={{ color: 'var(--accent)' }}>
                  Sign in
                </Link>
              </p>
            </div>
          </div>
        </ShineBorder>
      </div>
    </div>
  );
}

