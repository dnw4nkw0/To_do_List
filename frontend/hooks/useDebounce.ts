/**
 * useDebounce Hook
 * =================
 * Debounces a value to prevent excessive API calls
 * Optimized for search functionality with 350ms delay
 * 
 * NIST CSF: Performance optimization (PR.IP-11)
 */

import { useState, useEffect } from 'react';

/**
 * Debounce hook to delay value updates
 * 
 * @param value - The value to debounce
 * @param delay - Delay in milliseconds (default: 350ms for search optimization)
 * @returns Debounced value
 * 
 * @example
 * const debouncedSearchQuery = useDebounce(searchQuery, 350);
 * 
 * useEffect(() => {
 *   if (debouncedSearchQuery) {
 *     searchAPI(debouncedSearchQuery);
 *   }
 * }, [debouncedSearchQuery]);
 */
export function useDebounce<T>(value: T, delay: number = 350): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);
  
  useEffect(() => {
    // Set timeout to update debounced value after delay
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);
    
    // Cleanup function to cancel timeout if value changes
    // This prevents multiple API calls
    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);
  
  return debouncedValue;
}

/**
 * Advanced debounce hook with cancel capability
 * Useful when you need manual control over debouncing
 */
export function useDebouncedCallback<T extends (...args: any[]) => any>(
  callback: T,
  delay: number = 350
): [T, () => void] {
  const [timeoutId, setTimeoutId] = useState<NodeJS.Timeout | null>(null);
  
  const debouncedCallback = ((...args: Parameters<T>) => {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
    
    const id = setTimeout(() => {
      callback(...args);
    }, delay);
    
    setTimeoutId(id);
  }) as T;
  
  const cancel = () => {
    if (timeoutId) {
      clearTimeout(timeoutId);
      setTimeoutId(null);
    }
  };
  
  return [debouncedCallback, cancel];
}

