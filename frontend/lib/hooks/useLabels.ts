/**
 * useLabels Hook
 * ==============
 * A custom hook to fetch and manage labels.
 */

import { useState, useCallback, useEffect } from 'react';
import { getLabels } from '@/lib/api/client';
import type { Label } from '@/types';

export function useLabels(refreshKey: number, viewMode: 'calendar' | 'list') {
  const [labels, setLabels] = useState<Label[]>([]);

  const fetchLabels = useCallback(async () => {
    try {
      const data = await getLabels();
      setLabels(data);
    } catch (error: any) {
      if (process.env.NODE_ENV === 'development') {
        console.log('Label loading failed (non-critical):', error.message);
      }
    }
  }, []);

  useEffect(() => {
    if (viewMode === 'calendar') {
      fetchLabels();
    }
  }, [refreshKey, viewMode, fetchLabels]);

  return { labels, fetchLabels };
}
