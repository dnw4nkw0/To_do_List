/**
 * Authentication Context
 * ======================
 * Provides authentication state and functions throughout the application.
 * 
 * Features:
 * - Centralized authentication state
 * - Login/logout functionality
 * - User registration
 * - Automatic token management
 * - Protected route support
 */

'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import type { User, UserLogin, UserRegister, AuthContextType } from '@/types';
import * as api from '@/lib/api/client';

// ============================================================================
// CONTEXT CREATION
// ============================================================================

/**
 * Authentication context - provides auth state to all components
 */
const AuthContext = createContext<AuthContextType | undefined>(undefined);

// ============================================================================
// PROVIDER COMPONENT
// ============================================================================

/**
 * Authentication Provider Props
 */
interface AuthProviderProps {
  children: React.ReactNode;
}

/**
 * Authentication Provider Component
 * Wraps the application to provide authentication state
 */
export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  // ========== STATE ==========
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  
  const router = useRouter();

  // ========== INITIALIZATION ==========
  
  /**
   * Load user on mount if token exists
   * This runs once when the app initializes
   */
  useEffect(() => {
    const initAuth = async () => {
      // Check if token exists in localStorage
      const token = api.getAuthToken();
      
      if (token) {
        try {
          // Fetch current user profile
          const userData = await api.getCurrentUser();
          setUser(userData);
          setIsAuthenticated(true);
        } catch (error) {
          // Token invalid or expired - this is expected behavior
          // Silently clear the invalid token
          api.removeAuthToken();
          setUser(null);
          setIsAuthenticated(false);
          // Only log in development mode
          if (process.env.NODE_ENV === 'development') {
            console.log('Session expired or invalid token - cleared authentication state');
          }
        }
      }
      
      setIsLoading(false);
    };

    initAuth();
  }, []);

  // ========== AUTHENTICATION FUNCTIONS ==========

  /**
   * Login user with credentials
   * 
   * Process:
   * 1. Call login API with credentials
   * 2. Store JWT token
   * 3. Fetch user profile
   * 4. Update state
   * 5. Redirect to dashboard
   */
  const login = useCallback(async (credentials: UserLogin) => {
    try {
      setIsLoading(true);
      
      // Call login API (token is automatically stored by API client)
      await api.login(credentials);
      
      // Fetch user profile
      const userData = await api.getCurrentUser();
      
      // Update state
      setUser(userData);
      setIsAuthenticated(true);
      
      // Redirect to dashboard
      router.push('/dashboard');
      
    } catch (error) {
      // Clear state on error
      setUser(null);
      setIsAuthenticated(false);
      api.removeAuthToken();
      
      // Re-throw error for component to handle
      throw error;
      
    } finally {
      setIsLoading(false);
    }
  }, [router]);

  /**
   * Register new user
   * 
   * Process:
   * 1. Call register API
   * 2. Automatically log in the new user
   * 3. Redirect to dashboard
   */
  const register = useCallback(async (userData: UserRegister) => {
    try {
      setIsLoading(true);
      
      // Register user
      await api.register(userData);
      
      // Automatically log in after registration
      await login({
        username: userData.username,
        password: userData.password
      });
      
    } catch (error) {
      // Re-throw error for component to handle
      throw error;
      
    } finally {
      setIsLoading(false);
    }
  }, [login]);

  /**
   * Logout user
   * 
   * Process:
   * 1. Clear JWT token
   * 2. Clear user state
   * 3. Redirect to login page
   */
  const logout = useCallback(() => {
    // Clear token
    api.logout();
    
    // Clear state
    setUser(null);
    setIsAuthenticated(false);
    
    // Redirect to login
    router.push('/login');
  }, [router]);

  /**
   * Refresh user data
   * Useful for updating profile information
   */
  const refreshUser = useCallback(async () => {
    try {
      const userData = await api.getCurrentUser();
      setUser(userData);
    } catch (error: any) {
      // Token might be invalid - silently logout
      if (process.env.NODE_ENV === 'development') {
        console.log('User refresh failed - logging out:', error.message);
      }
      logout();
    }
  }, [logout]);

  // ========== CONTEXT VALUE ==========

  /**
   * Context value provided to all child components
   */
  const value: AuthContextType = {
    user,
    isAuthenticated,
    isLoading,
    login,
    register,
    logout,
    refreshUser
  };

  // ========== RENDER ==========

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

// ============================================================================
// CUSTOM HOOK
// ============================================================================

/**
 * Custom hook to use auth context
 * 
 * Usage:
 * ```tsx
 * const { user, login, logout } = useAuth();
 * ```
 * 
 * @throws Error if used outside AuthProvider
 */
export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  
  return context;
};

// ============================================================================
// PROTECTED ROUTE COMPONENT
// ============================================================================

/**
 * Higher-order component to protect routes
 * Redirects to login if user is not authenticated
 * 
 * Usage:
 * ```tsx
 * export default withAuth(DashboardPage);
 * ```
 */
export function withAuth<P extends object>(
  Component: React.ComponentType<P>
): React.FC<P> {
  return function ProtectedRoute(props: P) {
    const { isAuthenticated, isLoading } = useAuth();
    const router = useRouter();

    useEffect(() => {
      // Redirect to login if not authenticated
      if (!isLoading && !isAuthenticated) {
        router.push('/login');
      }
    }, [isAuthenticated, isLoading, router]);

    // Show loading state while checking authentication
    if (isLoading) {
      return (
        <div className="flex items-center justify-center min-h-screen">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
        </div>
      );
    }

    // Show component if authenticated
    if (isAuthenticated) {
      return <Component {...props} />;
    }

    // Return null while redirecting
    return null;
  };
}

// ============================================================================
// PUBLIC ROUTE COMPONENT
// ============================================================================

/**
 * Higher-order component for public routes (login, register)
 * Redirects to dashboard if user is already authenticated
 * 
 * Usage:
 * ```tsx
 * export default withPublicRoute(LoginPage);
 * ```
 */
export function withPublicRoute<P extends object>(
  Component: React.ComponentType<P>
): React.FC<P> {
  return function PublicRoute(props: P) {
    const { isAuthenticated, isLoading } = useAuth();
    const router = useRouter();

    useEffect(() => {
      // Redirect to dashboard if already authenticated
      if (!isLoading && isAuthenticated) {
        router.push('/dashboard');
      }
    }, [isAuthenticated, isLoading, router]);

    // Show loading state
    if (isLoading) {
      return (
        <div className="flex items-center justify-center min-h-screen">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
        </div>
      );
    }

    // Show component if not authenticated
    if (!isAuthenticated) {
      return <Component {...props} />;
    }

    // Return null while redirecting
    return null;
  };
}

