/**
 * Notification Service for Examlyn
 * Handles Web Push Notification permissions, Service Worker registration, and automated student re-engagement.
 */

class NotificationService {
  private swRegistration: ServiceWorkerRegistration | null = null;
  private isInitialized = false;

  public async init(): Promise<void> {
    if (this.isInitialized || typeof window === 'undefined') return;
    this.isInitialized = true;

    // Register Service Worker if supported
    if ('serviceWorker' in navigator) {
      try {
        this.swRegistration = await navigator.serviceWorker.register('/sw.js');
        // Instantly check for new sw.js deployment on server
        if (this.swRegistration) {
          this.swRegistration.update().catch(() => {});
        }
      } catch (err) {
        console.warn('[NotificationService] Service worker registration failed:', err);
      }
    }

    // If permission already granted, schedule daily nudges
    if (this.getPermissionStatus() === 'granted') {
      this.scheduleDailySmartNudges();
    }
  }

  public getPermissionStatus(): NotificationPermission {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return 'denied';
    }
    return Notification.permission;
  }

  public isSupported(): boolean {
    return typeof window !== 'undefined' && 'Notification' in window;
  }

  public async requestPermission(): Promise<boolean> {
    if (!this.isSupported()) return false;

    try {
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        localStorage.setItem('examlyn_push_optin', 'granted');
        localStorage.setItem('examlyn_push_optin_time', new Date().toISOString());

        // Fire instant welcome notification
        this.sendNotification(
          '🎉 Welcome to Examlyn Alert Engine!',
          {
            body: 'You will now receive instant alerts for Daily 8 AM Speed Quizzes, Live Arena Mocks, and Cutoff updates.',
            icon: '/weblogoexamlyn.webp',
            data: { url: '/user/daily-quiz' }
          }
        );

        this.scheduleDailySmartNudges();
        return true;
      } else {
        localStorage.setItem('examlyn_push_optin', 'denied');
        return false;
      }
    } catch (err) {
      console.error('[NotificationService] Failed to request notification permission:', err);
      return false;
    }
  }

  public sendNotification(title: string, options?: NotificationOptions & { data?: { url?: string } }): void {
    if (this.getPermissionStatus() !== 'granted') return;

    if (this.swRegistration && 'showNotification' in this.swRegistration) {
      this.swRegistration.showNotification(title, {
        icon: '/weblogoexamlyn.webp',
        badge: '/weblogoexamlyn.webp',
        ...options
      });
    } else {
      try {
        const notif = new Notification(title, {
          icon: '/weblogoexamlyn.webp',
          ...options
        });
        notif.onclick = () => {
          window.focus();
          if (options?.data?.url) {
            window.location.href = options.data.url;
          }
        };
      } catch (e) {
        console.warn('[NotificationService] Fallback notification failed:', e);
      }
    }
  }

  /**
   * Schedules periodic smart retention nudges in the browser
   * 1. 8:00 AM Daily Speed Quiz
   * 2. 8:00 PM All-India Rank & Daily Mistake Review
   */
  public scheduleDailySmartNudges(): void {
    if (typeof window === 'undefined') return;

    // Check last nudge date
    const today = new Date().toDateString();
    const lastNudgeDate = localStorage.getItem('examlyn_last_nudge_date');

    // Only run if not already nudged today
    if (lastNudgeDate !== today) {
      const currentHour = new Date().getHours();

      // Morning Nudge (8 AM - 12 PM)
      if (currentHour >= 8 && currentHour < 14) {
        setTimeout(() => {
          this.sendNotification('⚡ Today\'s Speed Quiz is Live!', {
            body: 'Practice 15 high-yield questions in 10 minutes to maintain your exam readiness streak.',
            data: { url: '/user/daily-quiz' }
          });
          localStorage.setItem('examlyn_last_nudge_date', today);
        }, 15000); // 15 seconds after opening
      }
      // Evening Nudge (6 PM - 10 PM)
      else if (currentHour >= 18 && currentHour < 22) {
        setTimeout(() => {
          this.sendNotification('🏆 Daily Leaderboard Updated', {
            body: 'Check today\'s All-India Rank toppers and review your Weakness Radar on Examlyn.',
            data: { url: '/user/leaderboard' }
          });
          localStorage.setItem('examlyn_last_nudge_date', today);
        }, 15000);
      }
    }
  }
}

export const notificationService = new NotificationService();
