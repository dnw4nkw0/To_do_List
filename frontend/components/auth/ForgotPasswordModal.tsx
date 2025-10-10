'use client';

import { useState } from 'react';
import { requestPasswordReset, resetPasswordWithToken, resetPasswordDemo } from '@/lib/api/client';
import { validateEmail, validatePassword } from '@/lib/utils/validation';
import RippleButton from '@/components/magicui/ripple-button';

interface ForgotPasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

type Step = 'mode-select' | 'request' | 'reset' | 'demo-reset' | 'success';

export default function ForgotPasswordModal({ isOpen, onClose, onSuccess }: ForgotPasswordModalProps) {
  const [step, setStep] = useState<Step>('mode-select');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const handleClose = () => {
    setStep('mode-select');
    setEmail('');
    setUsername('');
    setResetToken('');
    setNewPassword('');
    setConfirmPassword('');
    setError('');
    setMessage('');
    onClose();
  };

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');

    // Validate email
    const emailValidation = validateEmail(email);
    if (!emailValidation.isValid) {
      setError(emailValidation.error || 'Invalid email address');
      return;
    }

    setIsLoading(true);

    try {
      const response = await requestPasswordReset(email);
      setMessage(response.message);
      
      // If we received a token (demo mode), move to reset step
      if (response.token) {
        setResetToken(response.token);
        setStep('reset');
      } else {
        // In production with email, show success
        setStep('success');
      }
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to request password reset. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Validate password
    const passwordValidation = validatePassword(newPassword);
    if (!passwordValidation.isValid) {
      setError(passwordValidation.error || 'Invalid password');
      return;
    }

    // Check if passwords match
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setIsLoading(true);

    try {
      const response = await resetPasswordWithToken(resetToken, newPassword);
      setMessage(response.message);
      setStep('success');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to reset password. The token may be invalid or expired.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDemoReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Validate username
    if (!username || username.length < 3) {
      setError('Username must be at least 3 characters');
      return;
    }

    // Validate email
    const emailValidation = validateEmail(email);
    if (!emailValidation.isValid) {
      setError(emailValidation.error || 'Invalid email address');
      return;
    }

    // Validate password
    const passwordValidation = validatePassword(newPassword);
    if (!passwordValidation.isValid) {
      setError(passwordValidation.error || 'Invalid password');
      return;
    }

    // Check if passwords match
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setIsLoading(true);

    try {
      const response = await resetPasswordDemo(username, email, newPassword);
      setMessage(response.message);
      setStep('success');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to reset password. Please check your username and email.');
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50"
      onClick={handleClose}
    >
      <div
        className="w-full max-w-md rounded-xl shadow-2xl p-6 sm:p-8"
        style={{
          background: 'var(--card-bg)',
          border: '1px solid var(--border)'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h2 
            className="text-2xl font-bold"
            style={{ color: 'var(--foreground)' }}
          >
            {step === 'mode-select' && 'Reset Password'}
            {step === 'request' && 'Reset Password'}
            {step === 'reset' && 'Enter New Password'}
            {step === 'demo-reset' && '🎬 Demo Password Reset'}
            {step === 'success' && 'Success!'}
          </h2>
          <button
            onClick={handleClose}
            className="p-2 rounded-lg transition-colors hover:bg-red-500/10"
            style={{ color: 'var(--foreground)' }}
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Mode Selection Step */}
        {step === 'mode-select' && (
          <div className="space-y-4">
            <p className="text-sm mb-4" style={{ color: 'var(--gray-600)' }}>
              Choose how you'd like to reset your password:
            </p>

            {/* Demo Mode Option */}
            <button
              onClick={() => setStep('demo-reset')}
              className="w-full p-4 rounded-lg border-2 transition-all hover:scale-[1.02] text-left"
              style={{
                background: 'var(--input-bg)',
                borderColor: 'var(--border)',
                color: 'var(--foreground)'
              }}
              onMouseEnter={(e) => e.currentTarget.style.borderColor = '#667eea'}
              onMouseLeave={(e) => e.currentTarget.style.borderColor = 'var(--border)'}
            >
              <div className="flex items-start gap-3">
                <div className="text-2xl">🎬</div>
                <div className="flex-1">
                  <div className="font-bold mb-1">Quick Demo Reset (Recommended for Demo)</div>
                  <div className="text-sm opacity-75">
                    Reset password with just username and email. Perfect for demonstrations when email isn't available.
                  </div>
                  <div className="text-xs mt-2 px-2 py-1 rounded inline-block" style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}>
                    ⚡ Fastest option for demo
                  </div>
                </div>
              </div>
            </button>

            {/* Email Token Mode Option */}
            <button
              onClick={() => setStep('request')}
              className="w-full p-4 rounded-lg border-2 transition-all hover:scale-[1.02] text-left"
              style={{
                background: 'var(--input-bg)',
                borderColor: 'var(--border)',
                color: 'var(--foreground)'
              }}
              onMouseEnter={(e) => e.currentTarget.style.borderColor = '#667eea'}
              onMouseLeave={(e) => e.currentTarget.style.borderColor = 'var(--border)'}
            >
              <div className="flex items-start gap-3">
                <div className="text-2xl">🔐</div>
                <div className="flex-1">
                  <div className="font-bold mb-1">Secure Token Reset (Production-Style)</div>
                  <div className="text-sm opacity-75">
                    Get a reset token (simulates email). More secure but requires an extra step.
                  </div>
                  <div className="text-xs mt-2 px-2 py-1 rounded inline-block" style={{ background: 'var(--gray-300)', color: 'var(--gray-700)' }}>
                    🛡️ Production security flow
                  </div>
                </div>
              </div>
            </button>

            <button
              onClick={handleClose}
              className="w-full px-6 py-3 rounded-lg font-medium transition-all"
              style={{
                background: 'var(--gray-200)',
                color: 'var(--foreground)'
              }}
            >
              Cancel
            </button>
          </div>
        )}

        {/* Demo Reset Step */}
        {step === 'demo-reset' && (
          <form onSubmit={handleDemoReset} className="space-y-4">
            <div 
              className="p-3 rounded-lg text-sm mb-4"
              style={{ 
                background: '#fef3c7',
                border: '1px solid #f59e0b',
                color: '#92400e'
              }}
            >
              ⚠️ <strong>Demo Mode:</strong> This bypasses token security for easier demonstration. Never use in production!
            </div>

            <div>
              <label 
                htmlFor="username" 
                className="block text-sm font-medium mb-2"
                style={{ color: 'var(--foreground)' }}
              >
                Username
              </label>
              <input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-4 py-3 rounded-lg border-2 transition-colors focus:outline-none focus:border-blue-500"
                style={{
                  background: 'var(--input-bg)',
                  color: 'var(--foreground)',
                  borderColor: 'var(--border)'
                }}
                placeholder="Enter your username"
                required
                autoComplete="username"
              />
            </div>

            <div>
              <label 
                htmlFor="email-demo" 
                className="block text-sm font-medium mb-2"
                style={{ color: 'var(--foreground)' }}
              >
                Email Address
              </label>
              <input
                id="email-demo"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-3 rounded-lg border-2 transition-colors focus:outline-none focus:border-blue-500"
                style={{
                  background: 'var(--input-bg)',
                  color: 'var(--foreground)',
                  borderColor: 'var(--border)'
                }}
                placeholder="your.email@example.com"
                required
                autoComplete="email"
              />
              <p className="text-xs mt-1" style={{ color: 'var(--gray-500)' }}>
                Both username and email must match your account
              </p>
            </div>

            <div>
              <label 
                htmlFor="newPassword-demo" 
                className="block text-sm font-medium mb-2"
                style={{ color: 'var(--foreground)' }}
              >
                New Password
              </label>
              <input
                id="newPassword-demo"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-4 py-3 rounded-lg border-2 transition-colors focus:outline-none focus:border-blue-500"
                style={{
                  background: 'var(--input-bg)',
                  color: 'var(--foreground)',
                  borderColor: 'var(--border)'
                }}
                placeholder="Enter new password (min. 12 characters)"
                required
                autoComplete="new-password"
              />
              <p className="text-xs mt-1" style={{ color: 'var(--gray-500)' }}>
                Must be at least 12 characters with letters and numbers
              </p>
            </div>

            <div>
              <label 
                htmlFor="confirmPassword-demo" 
                className="block text-sm font-medium mb-2"
                style={{ color: 'var(--foreground)' }}
              >
                Confirm Password
              </label>
              <input
                id="confirmPassword-demo"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-4 py-3 rounded-lg border-2 transition-colors focus:outline-none focus:border-blue-500"
                style={{
                  background: 'var(--input-bg)',
                  color: 'var(--foreground)',
                  borderColor: 'var(--border)'
                }}
                placeholder="Confirm new password"
                required
                autoComplete="new-password"
              />
            </div>

            {error && (
              <div 
                className="p-3 rounded-lg text-sm"
                style={{ 
                  background: 'var(--error-light)',
                  color: 'var(--error)'
                }}
              >
                {error}
              </div>
            )}

            <div className="flex gap-3 pt-2">
              <RippleButton
                type="button"
                onClick={() => setStep('mode-select')}
                disabled={isLoading}
                className="flex-1 px-6 py-3 rounded-lg font-medium transition-all"
                style={{
                  background: 'var(--gray-200)',
                  color: 'var(--foreground)'
                }}
              >
                Back
              </RippleButton>
              <RippleButton
                type="submit"
                disabled={isLoading}
                className="flex-1 px-6 py-3 rounded-lg font-medium text-white transition-all"
                style={{
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
                }}
              >
                {isLoading ? 'Resetting...' : 'Reset Password'}
              </RippleButton>
            </div>
          </form>
        )}

        {/* Request Reset Step */}
        {step === 'request' && (
          <form onSubmit={handleRequestReset} className="space-y-4">
            <p className="text-sm mb-4" style={{ color: 'var(--gray-600)' }}>
              Enter your email address and we'll send you instructions to reset your password.
            </p>

            <div>
              <label 
                htmlFor="email" 
                className="block text-sm font-medium mb-2"
                style={{ color: 'var(--foreground)' }}
              >
                Email Address
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-3 rounded-lg border-2 transition-colors focus:outline-none focus:border-blue-500"
                style={{
                  background: 'var(--input-bg)',
                  color: 'var(--foreground)',
                  borderColor: 'var(--border)'
                }}
                placeholder="your.email@example.com"
                required
                autoComplete="email"
              />
            </div>

            {error && (
              <div 
                className="p-3 rounded-lg text-sm"
                style={{ 
                  background: 'var(--error-light)',
                  color: 'var(--error)'
                }}
              >
                {error}
              </div>
            )}

            {message && (
              <div 
                className="p-3 rounded-lg text-sm"
                style={{ 
                  background: 'var(--accent-light)',
                  color: 'var(--accent)'
                }}
              >
                {message}
              </div>
            )}

            <div className="flex gap-3 pt-2">
              <RippleButton
                type="button"
                onClick={() => setStep('mode-select')}
                disabled={isLoading}
                className="flex-1 px-6 py-3 rounded-lg font-medium transition-all"
                style={{
                  background: 'var(--gray-200)',
                  color: 'var(--foreground)'
                }}
              >
                Back
              </RippleButton>
              <RippleButton
                type="submit"
                disabled={isLoading}
                className="flex-1 px-6 py-3 rounded-lg font-medium text-white transition-all"
                style={{
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
                }}
              >
                {isLoading ? 'Sending...' : 'Send Reset Link'}
              </RippleButton>
            </div>
          </form>
        )}

        {/* Reset Password Step */}
        {step === 'reset' && (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <div 
              className="p-3 rounded-lg text-sm mb-4"
              style={{ 
                background: 'var(--accent-light)',
                color: 'var(--accent)'
              }}
            >
              ✨ Reset token received! Enter your new password below.
            </div>

            <div>
              <label 
                htmlFor="newPassword" 
                className="block text-sm font-medium mb-2"
                style={{ color: 'var(--foreground)' }}
              >
                New Password
              </label>
              <input
                id="newPassword"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-4 py-3 rounded-lg border-2 transition-colors focus:outline-none focus:border-blue-500"
                style={{
                  background: 'var(--input-bg)',
                  color: 'var(--foreground)',
                  borderColor: 'var(--border)'
                }}
                placeholder="Enter new password (min. 12 characters)"
                required
                autoComplete="new-password"
              />
              <p className="text-xs mt-1" style={{ color: 'var(--gray-500)' }}>
                Must be at least 12 characters with letters and numbers
              </p>
            </div>

            <div>
              <label 
                htmlFor="confirmPassword" 
                className="block text-sm font-medium mb-2"
                style={{ color: 'var(--foreground)' }}
              >
                Confirm Password
              </label>
              <input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-4 py-3 rounded-lg border-2 transition-colors focus:outline-none focus:border-blue-500"
                style={{
                  background: 'var(--input-bg)',
                  color: 'var(--foreground)',
                  borderColor: 'var(--border)'
                }}
                placeholder="Confirm new password"
                required
                autoComplete="new-password"
              />
            </div>

            {error && (
              <div 
                className="p-3 rounded-lg text-sm"
                style={{ 
                  background: 'var(--error-light)',
                  color: 'var(--error)'
                }}
              >
                {error}
              </div>
            )}

            <div className="flex gap-3 pt-2">
              <RippleButton
                type="button"
                onClick={handleClose}
                disabled={isLoading}
                className="flex-1 px-6 py-3 rounded-lg font-medium transition-all"
                style={{
                  background: 'var(--gray-200)',
                  color: 'var(--foreground)'
                }}
              >
                Cancel
              </RippleButton>
              <RippleButton
                type="submit"
                disabled={isLoading}
                className="flex-1 px-6 py-3 rounded-lg font-medium text-white transition-all"
                style={{
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
                }}
              >
                {isLoading ? 'Resetting...' : 'Reset Password'}
              </RippleButton>
            </div>
          </form>
        )}

        {/* Success Step */}
        {step === 'success' && (
          <div className="text-center space-y-4">
            <div 
              className="w-16 h-16 rounded-full mx-auto flex items-center justify-center"
              style={{ background: 'var(--accent-light)' }}
            >
              <svg 
                className="w-8 h-8" 
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24"
                style={{ color: 'var(--accent)' }}
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>

            <h3 
              className="text-xl font-bold"
              style={{ color: 'var(--foreground)' }}
            >
              Password Reset Successful!
            </h3>

            <p className="text-sm" style={{ color: 'var(--gray-600)' }}>
              {message || 'Your password has been reset successfully. You can now log in with your new password.'}
            </p>

            <RippleButton
              onClick={() => {
                handleClose();
                onSuccess?.();
              }}
              className="w-full px-6 py-3 rounded-lg font-medium text-white transition-all"
              style={{
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
              }}
            >
              Return to Login
            </RippleButton>
          </div>
        )}
      </div>
    </div>
  );
}

