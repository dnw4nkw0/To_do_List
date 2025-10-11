/**
 * useUserStats Hook
 * =================
 * A custom hook to fetch and manage user statistics.
 */

import { useState, useCallback, useEffect } from 'react';
import { getUserStats } from '@/lib/api/client';
import type { UserStats } from '@/types';

export function useUserStats(refreshKey: number) {
  const [stats, setStats] = useState<UserStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);

  const fetchStats = useCallback(async () => {
    try {
      setStatsLoading(true);
      const data = await getUserStats();
      console.log('📊 Stats fetched:', data); // DEBUG
      setStats(data);
    } catch (error: any) {
      console.error('❌ Failed to fetch stats:', error); // DEBUG
      if (process.env.NODE_ENV === 'development') {
        console.error('Failed to fetch stats:', error.message);
      }
    } finally {
      setStatsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [refreshKey, fetchStats]);

  return { stats, statsLoading, fetchStats };
}
