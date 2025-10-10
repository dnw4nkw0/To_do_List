/**
 * Network Retry Utility
 * =====================
 * Implements retry logic with exponential backoff for failed network requests.
 * FAANG-level resilience and error handling.
 */

export interface RetryOptions {
  maxAttempts?: number;
  initialDelay?: number;
  maxDelay?: number;
  backoffMultiplier?: number;
  shouldRetry?: (error: any) => boolean;
  onRetry?: (attempt: number, error: any) => void;
}

const DEFAULT_OPTIONS: Required<RetryOptions> = {
  maxAttempts: 3,
  initialDelay: 1000, // 1 second
  maxDelay: 10000, // 10 seconds
  backoffMultiplier: 2,
  shouldRetry: (error: any) => {
    // Retry on network errors and 5xx server errors
    if (!error.response) return true; // Network error
    const status = error.response?.status;
    return status >= 500 && status < 600; // Server error
  },
  onRetry: () => {},
};

/**
 * Calculate delay with exponential backoff and jitter
 */
function calculateDelay(attempt: number, options: Required<RetryOptions>): number {
  const exponentialDelay = Math.min(
    options.initialDelay * Math.pow(options.backoffMultiplier, attempt - 1),
    options.maxDelay
  );
  
  // Add jitter to prevent thundering herd problem
  const jitter = Math.random() * exponentialDelay * 0.1;
  
  return exponentialDelay + jitter;
}

/**
 * Sleep for specified milliseconds
 */
function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Retry an async function with exponential backoff
 * 
 * @example
 * ```typescript
 * const data = await retryWithBackoff(
 *   () => api.fetchData(),
 *   {
 *     maxAttempts: 3,
 *     onRetry: (attempt) => console.log(`Retrying... Attempt ${attempt}`)
 *   }
 * );
 * ```
 */
export async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const opts: Required<RetryOptions> = { ...DEFAULT_OPTIONS, ...options };
  
  let lastError: any;
  
  for (let attempt = 1; attempt <= opts.maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error: any) {
      lastError = error;
      
      // Check if we should retry
      if (attempt >= opts.maxAttempts || !opts.shouldRetry(error)) {
        throw error;
      }
      
      // Log retry attempt
      if (process.env.NODE_ENV === 'development') {
        console.log(`Retry attempt ${attempt}/${opts.maxAttempts}`, error.message);
      }
      
      // Call retry callback
      opts.onRetry(attempt, error);
      
      // Wait before retrying
      const delay = calculateDelay(attempt, opts);
      await sleep(delay);
    }
  }
  
  // This should never be reached, but TypeScript needs it
  throw lastError;
}

/**
 * Retry a fetch request with exponential backoff
 */
export async function retryFetch(
  url: string,
  init?: RequestInit,
  options?: RetryOptions
): Promise<Response> {
  return retryWithBackoff(
    async () => {
      const response = await fetch(url, init);
      
      // Throw error for non-2xx responses
      if (!response.ok) {
        const error: any = new Error(`HTTP ${response.status}: ${response.statusText}`);
        error.response = response;
        throw error;
      }
      
      return response;
    },
    options
  );
}

/**
 * Check if error is retryable
 */
export function isRetryableError(error: any): boolean {
  // Network errors
  if (!error.response) return true;
  
  const status = error.response?.status;
  
  // 5xx server errors are retryable
  if (status >= 500 && status < 600) return true;
  
  // 408 Request Timeout is retryable
  if (status === 408) return true;
  
  // 429 Too Many Requests is retryable (with backoff)
  if (status === 429) return true;
  
  return false;
}

/**
 * Retry with timeout
 */
export async function retryWithTimeout<T>(
  fn: () => Promise<T>,
  timeoutMs: number,
  retryOptions?: RetryOptions
): Promise<T> {
  return Promise.race([
    retryWithBackoff(fn, retryOptions),
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error('Operation timed out')), timeoutMs)
    ),
  ]);
}

