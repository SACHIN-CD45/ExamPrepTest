/**
 * Examlyn Offline Test Sync Engine & Storage Vault
 * Allows candidates in rural/spotty network areas to complete tests offline
 * and automatically uploads scores to MongoDB Atlas as soon as internet reconnects.
 */

export interface PendingAttempt {
  id: string; // e.g. "attempt-172748..."
  testId: string;
  testTitle?: string;
  examName?: string;
  userName: string;
  timeSpentSeconds: number;
  answers: Record<string, any>;
  submittedAt: string;
  status: 'pending' | 'syncing' | 'failed' | 'synced';
  retryCount: number;
  error?: string;
}

const STORAGE_KEY = 'examlyn_pending_sync_queue';
const MAX_RETRY_COUNT = 5;
let isSyncingQueue = false;

function persistQueue(list: PendingAttempt[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch (err) {
    console.error('Failed to persist offline sync queue:', err);
  }
}

/**
 * Retrieve all pending attempts waiting to be synced to MongoDB
 */
export function getPendingOfflineAttempts(): PendingAttempt[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (err) {
    console.error('Failed to read offline attempt queue:', err);
    return [];
  }
}

/**
 * Check if a specific attempt is currently stored offline and pending sync
 */
export function isAttemptPendingSync(attemptId?: string): boolean {
  if (!attemptId) return false;
  const list = getPendingOfflineAttempts();
  return list.some(item => item.id === attemptId);
}

/**
 * Save an unsubmitted or network-failed attempt to the local offline sync queue
 */
export function savePendingOfflineAttempt(data: {
  id: string;
  testId: string;
  testTitle?: string;
  examName?: string;
  userName: string;
  timeSpentSeconds: number;
  answers: Record<string, any>;
}): PendingAttempt {
  const list = getPendingOfflineAttempts();
  
  // If already in queue, update it
  const existingIdx = list.findIndex(item => item.id === data.id || (item.testId === data.testId && item.id.startsWith('attempt-')));
  
  const record: PendingAttempt = {
    id: data.id,
    testId: data.testId,
    testTitle: data.testTitle,
    examName: data.examName,
    userName: data.userName,
    timeSpentSeconds: data.timeSpentSeconds,
    answers: data.answers,
    submittedAt: new Date().toISOString(),
    status: 'pending',
    retryCount: 0
  };

  if (existingIdx !== -1) {
    list[existingIdx] = record;
  } else {
    list.push(record);
  }

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch (err) {
    console.error('Failed to save to offline sync queue:', err);
  }

  return record;
}

/**
 * Remove an attempt from the offline sync queue once successfully posted to MongoDB
 */
export function removePendingOfflineAttempt(attemptId: string) {
  const list = getPendingOfflineAttempts();
  const filtered = list.filter(item => item.id !== attemptId);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
  } catch (err) {
    console.error('Failed to remove from offline sync queue:', err);
  }
}

/**
 * Attempt to flush and sync all pending test submissions to MongoDB Atlas
 */
export async function syncAllPendingAttempts(
  submitApiFn: (payload: any) => Promise<any>,
  onSuccess?: (attemptId: string, serverAttempt: any) => void
): Promise<{ syncedCount: number; failedCount: number }> {
  if (isSyncingQueue || (typeof navigator !== 'undefined' && !navigator.onLine)) {
    return { syncedCount: 0, failedCount: 0 };
  }

  const list = getPendingOfflineAttempts();
  if (list.length === 0) return { syncedCount: 0, failedCount: 0 };

  isSyncingQueue = true;
  let syncedCount = 0;
  let failedCount = 0;
  const remaining: PendingAttempt[] = [];

  try {
    for (const item of list) {
      // Only attempt real server tests (not mock- dummy IDs)
      if (!item.testId || item.testId.startsWith('mock-')) {
        continue;
      }

      if ((item.retryCount || 0) >= MAX_RETRY_COUNT) {
        remaining.push({ ...item, status: 'failed' });
        continue;
      }

      try {
        item.status = 'syncing';
        const serverRes = await submitApiFn({
          testId: item.testId,
          userName: item.userName,
          timeSpentSeconds: item.timeSpentSeconds,
          answers: item.answers
        });

        if (serverRes?.success || serverRes?.attempt) {
          syncedCount++;
          if (onSuccess) {
            onSuccess(item.id, serverRes.attempt);
          }
        } else {
          remaining.push({ ...item, status: 'failed', retryCount: (item.retryCount || 0) + 1 });
          failedCount++;
        }
      } catch (err: any) {
        remaining.push({
          ...item,
          status: 'failed',
          retryCount: (item.retryCount || 0) + 1,
          error: err?.message || 'Network sync failed'
        });
        failedCount++;
      }
    }

    persistQueue(remaining);
  } finally {
    isSyncingQueue = false;
  }

  return { syncedCount, failedCount };
}

/**
 * Setup global auto-sync event listeners on 'online' and visibility changes
 */
export function setupOfflineAutoSyncListener(
  submitApiFn: (payload: any) => Promise<any>,
  onSynced?: (attemptId: string, serverAttempt: any) => void
): () => void {
  if (typeof window === 'undefined') return () => {};

  const handleOnline = () => {
    // Wait 2 seconds for DNS to stabilize after reconnection
    setTimeout(() => {
      syncAllPendingAttempts(submitApiFn, onSynced);
    }, 2000);
  };

  window.addEventListener('online', handleOnline);

  // Periodic background check every 30 seconds
  const interval = setInterval(() => {
    if (navigator.onLine) {
      syncAllPendingAttempts(submitApiFn, onSynced);
    }
  }, 30000);

  return () => {
    window.removeEventListener('online', handleOnline);
    clearInterval(interval);
  };
}
