import { Test } from '../models/Test.js';
import { Note } from '../models/Note.js';
import { cacheEngine } from './cache.js';

let workerInterval = null;

/**
 * Publishes any Test or Note whose scheduledAt timestamp (UTC, set from IST in SuperAdmin) has passed.
 * Idempotent & safe for periodic execution every 60 seconds.
 */
export async function runScheduledPublishSweep() {
  const now = new Date();
  let testsPublished = 0;
  let notesPublished = 0;

  try {
    const testRes = await Test.updateMany(
      { status: 'scheduled', scheduledAt: { $ne: null, $lte: now } },
      { $set: { status: 'published', publishedAt: now } }
    );
    testsPublished = testRes.modifiedCount || 0;

    const noteRes = await Note.updateMany(
      { status: 'scheduled', scheduledAt: { $ne: null, $lte: now } },
      { $set: { status: 'published', isPublished: true, publishedAt: now } }
    );
    notesPublished = noteRes.modifiedCount || 0;

    if (testsPublished > 0 || notesPublished > 0) {
      cacheEngine.invalidateByTag('tests');
      cacheEngine.invalidateByTag('notes');
      cacheEngine.delPattern('*test*');
      cacheEngine.delPattern('*note*');
      console.log(`⏰ [Schedule Queue] Published ${testsPublished} test(s) and ${notesPublished} note(s) at ${now.toISOString()}`);
    }
  } catch (err) {
    console.warn('⚠️ [Schedule Queue] Sweep error:', err?.message || err);
  }

  return { testsPublished, notesPublished };
}

export function initScheduledPublishWorker(intervalMs = 60 * 1000) {
  if (workerInterval) return;
  runScheduledPublishSweep().catch(() => {});
  workerInterval = setInterval(() => {
    runScheduledPublishSweep().catch(() => {});
  }, intervalMs);
  if (typeof workerInterval.unref === 'function') workerInterval.unref();
  console.log('⏰ [Schedule Queue] Auto-publish worker active (checks every 60s)');
}
