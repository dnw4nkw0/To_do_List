/**
 * User Profile Modal Component
 * ============================
 * Allows users to view and edit their profile information.
 * Theme-compliant for both light and dark modes.
 * 
 * Features:
 * - Edit username, email, and password
 * - Real-time validation
 * - Secure password handling
 * - Error handling with user-friendly messages
 */

'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { ErrorDialog } from '@/components/ui/ErrorDialog';
import { parseApiError, getErrorMessage, type ErrorMessage } from '@/lib/utils/errorMessages';
import apiClient from '@/lib/api/client';

interface UserProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface ProfileFormData {
  username: string;
  email: string;
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export const UserProfileModal: React.FC<UserProfileModalProps> = ({ isOpen, onClose }) => {
  const { user, refreshUser } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<ErrorMessage | null>(null);
  const [success, setSuccess] = useState(false);
  const [activeTab, setActiveTab] = useState<'profile' | 'password'>('profile');

  const [formData, setFormData] = useState<ProfileFormData>({
    username: '',
    email: '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const [validation, setValidation] = useState({
    username: '',
    email: '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  // Initialize form data when user loads
  useEffect(() => {
    if (user) {
      setFormData(prev => ({
        ...prev,
        username: user.username || '',
        email: user.email || '',
      }));
    }
  }, [user]);

  // Close on Escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    
    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      return () => document.removeEventListener('keydown', handleEscape);
    }
  }, [isOpen]);

  const handleClose = () => {
    if (!isLoading) {
      setFormData({
        username: user?.username || '',
        email: user?.email || '',
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      });
      setValidation({
        username: '',
        email: '',
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      });
      setSuccess(false);
      setActiveTab('profile');
      onClose();
    }
  };

  const validateEmail = (email: string): boolean => {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
  };

  const validatePassword = (password: string): boolean => {
    return password.length >= 8;
  };

  const handleInputChange = (field: keyof ProfileFormData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setValidation(prev => ({ ...prev, [field]: '' }));
    setSuccess(false);
  };

  const validateProfileForm = (): boolean => {
    const errors: any = {};

    if (!formData.username.trim()) {
      errors.username = 'Username is required';
    } else if (formData.username.length < 3) {
      errors.username = 'Username must be at least 3 characters';
    }

    if (!formData.email.trim()) {
      errors.email = 'Email is required';
    } else if (!validateEmail(formData.email)) {
      errors.email = 'Please enter a valid email address';
    }

    setValidation(prev => ({ ...prev, ...errors }));
    return Object.keys(errors).length === 0;
  };

  const validatePasswordForm = (): boolean => {
    const errors: any = {};

    if (!formData.currentPassword) {
      errors.currentPassword = 'Current password is required';
    }

    if (!formData.newPassword) {
      errors.newPassword = 'New password is required';
    } else if (!validatePassword(formData.newPassword)) {
      errors.newPassword = 'Password must be at least 12 characters with letters and numbers';
    }

    if (formData.newPassword !== formData.confirmPassword) {
      errors.confirmPassword = 'Passwords do not match';
    }

    setValidation(prev => ({ ...prev, ...errors }));
    return Object.keys(errors).length === 0;
  };

  const handleUpdateProfile = async () => {
    if (!validateProfileForm()) return;

    setIsLoading(true);
    setError(null);

    try {
      await apiClient.put('/api/auth/me', {
        username: formData.username,
        email: formData.email,
      });

      await refreshUser();
      setSuccess(true);
      
      setTimeout(() => {
        setSuccess(false);
      }, 3000);
    } catch (err: any) {
      const errorType = parseApiError(err);
      setError(getErrorMessage(errorType));
      
      if (process.env.NODE_ENV === 'development') {
        console.error('Profile update error:', err);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdatePassword = async () => {
    if (!validatePasswordForm()) return;

    setIsLoading(true);
    setError(null);

    try {
      await apiClient.put('/api/auth/password', {
        current_password: formData.currentPassword,
        new_password: formData.newPassword,
      });

      setSuccess(true);
      setFormData(prev => ({
        ...prev,
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      }));
      
      setTimeout(() => {
        setSuccess(false);
      }, 3000);
    } catch (err: any) {
      const errorType = parseApiError(err);
      setError(getErrorMessage(errorType));
      
      if (process.env.NODE_ENV === 'development') {
        console.error('Password update error:', err);
      }
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fadeIn">
        <div 
          className="relative w-full max-w-2xl rounded-2xl shadow-2xl animate-slideUp"
          style={{
            background: 'var(--card-bg)',
            border: '2px solid var(--border)',
            maxHeight: '90vh',
            overflow: 'auto',
          }}
        >
          {/* Header */}
          <div 
            className="sticky top-0 z-10 px-6 py-4 border-b"
            style={{
              background: 'var(--card-bg)',
              borderColor: 'var(--border)',
            }}
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold" style={{ color: 'var(--foreground)' }}>
                  My Profile
                </h2>
                <p className="text-sm mt-1" style={{ color: 'var(--gray-500)' }}>
                  Manage your account settings
                </p>
              </div>
              <button
                onClick={handleClose}
                disabled={isLoading}
                className="p-2 rounded-lg transition-colors duration-200 hover:bg-gray-100 dark:hover:bg-gray-800"
                style={{ color: 'var(--foreground)' }}
              >
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Tabs */}
            <div className="flex gap-2 mt-4">
              <button
                onClick={() => setActiveTab('profile')}
                className={`flex-1 px-4 py-2 rounded-lg font-medium transition-all duration-200 ${
                  activeTab === 'profile' ? 'scale-105' : ''
                }`}
                style={{
                  background: activeTab === 'profile' ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' : 'var(--input-bg)',
                  color: activeTab === 'profile' ? 'white' : 'var(--foreground)',
                  border: activeTab === 'profile' ? 'none' : '1px solid var(--border)',
                }}
              >
                Profile Info
              </button>
              <button
                onClick={() => setActiveTab('password')}
                className={`flex-1 px-4 py-2 rounded-lg font-medium transition-all duration-200 ${
                  activeTab === 'password' ? 'scale-105' : ''
                }`}
                style={{
                  background: activeTab === 'password' ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' : 'var(--input-bg)',
                  color: activeTab === 'password' ? 'white' : 'var(--foreground)',
                  border: activeTab === 'password' ? 'none' : '1px solid var(--border)',
                }}
              >
                Change Password
              </button>
            </div>
          </div>

          {/* Success Message */}
          {success && (
            <div 
              className="mx-6 mt-6 p-4 rounded-lg flex items-center gap-3"
              style={{
                backgroundColor: '#d4edda',
                border: '1px solid #c3e6cb',
                color: '#155724',
              }}
            >
              <svg className="w-6 h-6 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <p className="font-medium">
                {activeTab === 'profile' ? 'Profile updated successfully!' : 'Password changed successfully!'}
              </p>
            </div>
          )}

          {/* Profile Tab */}
          {activeTab === 'profile' && (
            <div className="p-6 space-y-6">
              {/* Username */}
              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: 'var(--foreground)' }}>
                  Username
                </label>
                <input
                  type="text"
                  value={formData.username}
                  onChange={(e) => handleInputChange('username', e.target.value)}
                  disabled={isLoading}
                  className="w-full px-4 py-3 rounded-lg transition-all duration-200 focus:ring-2 focus:ring-purple-500 outline-none"
                  style={{
                    backgroundColor: 'var(--input-bg)',
                    color: 'var(--foreground)',
                    border: `1px solid ${validation.username ? '#ff6b6b' : 'var(--border)'}`,
                  }}
                  placeholder="Enter your username"
                />
                {validation.username && (
                  <p className="text-sm mt-1" style={{ color: '#ff6b6b' }}>
                    {validation.username}
                  </p>
                )}
              </div>

              {/* Email */}
              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: 'var(--foreground)' }}>
                  Email Address
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleInputChange('email', e.target.value)}
                  disabled={isLoading}
                  className="w-full px-4 py-3 rounded-lg transition-all duration-200 focus:ring-2 focus:ring-purple-500 outline-none"
                  style={{
                    backgroundColor: 'var(--input-bg)',
                    color: 'var(--foreground)',
                    border: `1px solid ${validation.email ? '#ff6b6b' : 'var(--border)'}`,
                  }}
                  placeholder="your.email@example.com"
                />
                {validation.email && (
                  <p className="text-sm mt-1" style={{ color: '#ff6b6b' }}>
                    {validation.email}
                  </p>
                )}
              </div>

              {/* Account Information */}
              <div 
                className="p-4 rounded-lg space-y-2"
                style={{
                  backgroundColor: 'var(--accent-light)',
                  border: '1px solid var(--border)',
                }}
              >
                <h4 className="text-sm font-semibold mb-3" style={{ color: 'var(--foreground)' }}>
                  Account Information
                </h4>
                
                <div className="flex items-center justify-between text-sm">
                  <span style={{ color: 'var(--gray-600)' }}>Member Since:</span>
                  <span className="font-medium" style={{ color: 'var(--foreground)' }}>
                    {user?.created_at ? new Date(user.created_at).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    }) : 'N/A'}
                  </span>
                </div>
                
                {user?.password_updated_at && (
                  <div className="flex items-center justify-between text-sm">
                    <span style={{ color: 'var(--gray-600)' }}>Password Last Updated:</span>
                    <span className="font-medium" style={{ color: 'var(--foreground)' }}>
                      {new Date(user.password_updated_at).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </span>
                  </div>
                )}
                
                <div className="flex items-center justify-between text-sm">
                  <span style={{ color: 'var(--gray-600)' }}>Account Status:</span>
                  <span 
                    className="font-medium px-2 py-1 rounded"
                    style={{
                      backgroundColor: user?.is_active ? '#d4edda' : '#f8d7da',
                      color: user?.is_active ? '#155724' : '#721c24',
                    }}
                  >
                    {user?.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>
              </div>

              {/* Save Button */}
              <button
                onClick={handleUpdateProfile}
                disabled={isLoading}
                className="w-full px-6 py-3 rounded-lg font-medium transition-all duration-200 hover:scale-105 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                style={{
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  color: 'white',
                }}
              >
                {isLoading ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Saving Changes...
                  </span>
                ) : (
                  'Save Changes'
                )}
              </button>
            </div>
          )}

          {/* Password Tab */}
          {activeTab === 'password' && (
            <div className="p-6 space-y-6">
              {/* Current Password */}
              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: 'var(--foreground)' }}>
                  Current Password
                </label>
                <input
                  type="password"
                  value={formData.currentPassword}
                  onChange={(e) => handleInputChange('currentPassword', e.target.value)}
                  disabled={isLoading}
                  className="w-full px-4 py-3 rounded-lg transition-all duration-200 focus:ring-2 focus:ring-purple-500 outline-none"
                  style={{
                    backgroundColor: 'var(--input-bg)',
                    color: 'var(--foreground)',
                    border: `1px solid ${validation.currentPassword ? '#ff6b6b' : 'var(--border)'}`,
                  }}
                  placeholder="Enter your current password"
                />
                {validation.currentPassword && (
                  <p className="text-sm mt-1" style={{ color: '#ff6b6b' }}>
                    {validation.currentPassword}
                  </p>
                )}
              </div>

              {/* New Password */}
              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: 'var(--foreground)' }}>
                  New Password
                </label>
                <input
                  type="password"
                  value={formData.newPassword}
                  onChange={(e) => handleInputChange('newPassword', e.target.value)}
                  disabled={isLoading}
                  className="w-full px-4 py-3 rounded-lg transition-all duration-200 focus:ring-2 focus:ring-purple-500 outline-none"
                  style={{
                    backgroundColor: 'var(--input-bg)',
                    color: 'var(--foreground)',
                    border: `1px solid ${validation.newPassword ? '#ff6b6b' : 'var(--border)'}`,
                  }}
                  placeholder="Enter new password (min. 12 characters)"
                />
                {validation.newPassword && (
                  <p className="text-sm mt-1" style={{ color: '#ff6b6b' }}>
                    {validation.newPassword}
                  </p>
                )}
              </div>

              {/* Confirm Password */}
              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: 'var(--foreground)' }}>
                  Confirm New Password
                </label>
                <input
                  type="password"
                  value={formData.confirmPassword}
                  onChange={(e) => handleInputChange('confirmPassword', e.target.value)}
                  disabled={isLoading}
                  className="w-full px-4 py-3 rounded-lg transition-all duration-200 focus:ring-2 focus:ring-purple-500 outline-none"
                  style={{
                    backgroundColor: 'var(--input-bg)',
                    color: 'var(--foreground)',
                    border: `1px solid ${validation.confirmPassword ? '#ff6b6b' : 'var(--border)'}`,
                  }}
                  placeholder="Confirm your new password"
                />
                {validation.confirmPassword && (
                  <p className="text-sm mt-1" style={{ color: '#ff6b6b' }}>
                    {validation.confirmPassword}
                  </p>
                )}
              </div>

              {/* Save Button */}
              <button
                onClick={handleUpdatePassword}
                disabled={isLoading}
                className="w-full px-6 py-3 rounded-lg font-medium transition-all duration-200 hover:scale-105 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                style={{
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  color: 'white',
                }}
              >
                {isLoading ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Changing Password...
                  </span>
                ) : (
                  'Change Password'
                )}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Error Dialog */}
      <ErrorDialog
        error={error}
        onClose={() => setError(null)}
        onRetry={activeTab === 'profile' ? handleUpdateProfile : handleUpdatePassword}
      />
    </>
  );
};

