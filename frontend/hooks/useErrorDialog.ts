/**
 * useErrorDialog Hook
 * ===================
 * Custom hook for displaying user-friendly error dialogs throughout the app.
 * 
 * @example
 * const { showError, ErrorDialogComponent } = useErrorDialog();
 * 
 * // Show error
 * showError(error, onRetry);
 * 
 * // Render the ErrorDialogComponent in your JSX
 */

'use client';

import React, { useState, useCallback } from 'react';
import { ErrorDialog } from '@/components/ui/ErrorDialog';
import { parseApiError, getErrorMessage, type ErrorMessage } from '@/lib/utils/errorMessages';

export function useErrorDialog() {
  const [error, setError] = useState<ErrorMessage | null>(null);
  const [retryCallback, setRetryCallback] = useState<(() => void) | null>(null);

  /**
   * Show error dialog with optional retry callback
   */
  const showError = useCallback((err: any, onRetry?: () => void) => {
    const errorType = parseApiError(err);
    const errorMsg = getErrorMessage(errorType);
    
    setError(errorMsg);
    setRetryCallback(() => onRetry || null);
    
    if (process.env.NODE_ENV === 'development') {
      console.error('Error displayed to user:', { errorType, errorMsg, originalError: err });
    }
  }, []);

  /**
   * Close error dialog
   */
  const closeError = useCallback(() => {
    setError(null);
    setRetryCallback(null);
  }, []);

  /**
   * Error dialog component to render
   */
  const ErrorDialogComponent = React.createElement(ErrorDialog, {
    error,
    onClose: closeError,
    onRetry: retryCallback || undefined,
  });

  return {
    showError,
    closeError,
    ErrorDialogComponent,
  };
}

