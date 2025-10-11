/**
 * usePasswordStatus Hook
 * ======================
 * A custom hook to check the user's password status.
 */

import { useState, useCallback, useEffect } from 'react';
import { checkPasswordRequirements } from '@/lib/api/client';

export function usePasswordStatus() {
  const [showWeakPasswordPrompt, setShowWeakPasswordPrompt] = useState(false);

  const checkPasswordStatus = useCallback(async () => {
    try {
      const result = await checkPasswordRequirements();
      setShowWeakPasswordPrompt(result.needs_password_update);
    } catch (error: any) {
      if (process.env.NODE_ENV === 'development') {
        console.log('Password check failed (non-critical):', error.message);
      }
    }
  }, []);

  useEffect(() => {
    checkPasswordStatus();
  }, [checkPasswordStatus]);

  return { showWeakPasswordPrompt, setShowWeakPasswordPrompt };
}
