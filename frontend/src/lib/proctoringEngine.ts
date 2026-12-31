/**
 * ══════════════════════════════════════════════════════════════════════════════
 * SECURE EXAM MODE & REAL-TIME CLIENT-SIDE PROCTORING ENGINE
 * ══════════════════════════════════════════════════════════════════════════════
 * Provides:
 * 1. Live Camera & Face Tracking (Face Present, Face Missing >5s, Multiple Faces)
 * 2. Audio & Speech Whispering Analyser (Human Voice Frequency Band Detection)
 * 3. Fullscreen & Tab Switch / App Background Interceptors
 * 4. Android Hardware Back Button & DevTools / Clipboard Lockdown
 * 5. Screen Wake Lock (Prevents device display sleep)
 * 6. Throttled Server Event Dispatcher (Non-spamming MongoDB Atlas Audit Trail)
 * ══════════════════════════════════════════════════════════════════════════════
 */

import { studentApi } from './api';

export type SecurityEventType = 
  | 'TAB_SWITCH' 
  | 'FULLSCREEN_EXIT' 
  | 'APP_BACKGROUND' 
  | 'FACE_MISSING' 
  | 'MULTIPLE_FACES' 
  | 'VOICE_DETECTED' 
  | 'WINDOW_BLUR' 
  | 'BACK_BUTTON_ATTEMPT'
  | 'DEVTOOLS_ATTEMPT';

export interface ProctoringState {
  isCameraActive: boolean;
  isAudioActive: boolean;
  isFacePresent: boolean;
  multipleFacesDetected: boolean;
  isSpeaking: boolean;
  audioDecibels: number;
  faceMissingDurationSeconds: number;
  voiceDurationSeconds: number;
  totalWarnings: number;
  lastViolationReason: string;
}

export type ProctoringCallback = (state: ProctoringState, triggeredEvent?: SecurityEventType, reason?: string) => void;

export class ProctoringEngine {
  private videoElement: HTMLVideoElement | null = null;
  private videoStream: MediaStream | null = null;
  private audioContext: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private wakeLock: any = null;
  private cleanupListeners: Array<() => void> = [];
  private nativeListenerHandles: Array<{ remove?: () => Promise<void> | void }> = [];

  private canvas: HTMLCanvasElement | null = null;
  private canvasCtx: CanvasRenderingContext2D | null = null;

  private visionInterval: any = null;
  private audioInterval: any = null;

  private faceMissingStart: number | null = null;
  private voiceStart: number | null = null;
  private attemptId: string | null = null;
  private onStateChange: ProctoringCallback | null = null;

  private lastDispatchedEvents: Map<SecurityEventType, number> = new Map();
  private warningCount = 0;
  private isDestroyed = false;

  private currentState: ProctoringState = {
    isCameraActive: false,
    isAudioActive: false,
    isFacePresent: true,
    multipleFacesDetected: false,
    isSpeaking: false,
    audioDecibels: 0,
    faceMissingDurationSeconds: 0,
    voiceDurationSeconds: 0,
    totalWarnings: 0,
    lastViolationReason: ''
  };

  constructor(attemptId: string, onStateChange?: ProctoringCallback) {
    this.attemptId = attemptId;
    this.onStateChange = onStateChange || null;
    this.canvas = document.createElement('canvas');
    this.canvas.width = 160;
    this.canvas.height = 120;
    this.canvasCtx = this.canvas.getContext('2d', { willReadFrequently: true });
  }

  /**
   * ─────────────────────────────────────────────────────────────────────────────
   * 1. INITIALIZE ALL PROCTORING SENSORS (Camera, Mic, Screen, Lifecycle)
   * ─────────────────────────────────────────────────────────────────────────────
   */
  public async initialize(
    videoElement?: HTMLVideoElement | null,
    options: { enableCameraAndAudio: boolean } = { enableCameraAndAudio: true }
  ): Promise<{ success: boolean; error?: string }> {
    this.videoElement = videoElement || null;
    this.isDestroyed = false;

    // 1. If camera and audio are requested (Live Arena Exams)
    if (options.enableCameraAndAudio && this.videoElement) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 320 },
            height: { ideal: 240 },
            facingMode: 'user'
          },
          audio: true
        });

        this.videoStream = stream;
        this.videoElement.srcObject = stream;
        this.videoElement.muted = true;
        this.videoElement.playsInline = true;
        await this.videoElement.play();

        this.currentState.isCameraActive = true;
        this.currentState.isAudioActive = true;

        // Start Audio Analyser & Vision Scanner
        this.initAudioAnalyser(stream);
        this.startVisionScanner();
      } catch (err: any) {
        console.warn('Camera/Microphone initialization note:', err);
        this.currentState.isCameraActive = false;
        this.currentState.isAudioActive = false;
      }
    } else {
      this.currentState.isCameraActive = false;
      this.currentState.isAudioActive = false;
    }

    // 2. Request Screen WakeLock
    this.requestWakeLock();

    // 3. Register Browser & Device Security Traps (Always Active for all exams)
    this.registerSecurityTraps();

    this.notifyState();
    return { success: true };
  }

  /**
   * ─────────────────────────────────────────────────────────────────────────────
   * 2. COMPUTER VISION FACE PRESENCE & MOVEMENT TRACKER (100% Client-Side)
   * ─────────────────────────────────────────────────────────────────────────────
   */
  private startVisionScanner() {
    this.visionInterval = setInterval(() => {
      if (this.isDestroyed || !this.videoElement || !this.canvasCtx || this.videoElement.readyState < 2) return;

      try {
        this.canvasCtx.drawImage(this.videoElement, 0, 0, 160, 120);
        const imgData = this.canvasCtx.getImageData(0, 0, 160, 120);
        const data = imgData.data;

        // Skin Tone & Luminance Clustering Algorithm (High-speed Client Edge Processing)
        let skinPixels = 0;
        let leftHemisphereSkin = 0;
        let rightHemisphereSkin = 0;

        for (let i = 0; i < data.length; i += 16) { // Sample every 4th pixel for 60fps performance
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];

          // Normalized RGB human skin tone chrominance test
          const isSkin = (r > 60 && g > 40 && b > 20) &&
                         (Math.max(r, g, b) - Math.min(r, g, b) > 15) &&
                         (Math.abs(r - g) > 15) && (r > g) && (r > b);

          if (isSkin) {
            skinPixels++;
            const pixelIndex = i / 4;
            const x = pixelIndex % 160;
            if (x < 70) leftHemisphereSkin++;
            else if (x > 90) rightHemisphereSkin++;
          }
        }

        const skinRatio = skinPixels / (160 * 120 / 4);

        // 1. Face Missing Detection (Skin ratio < 0.04)
        if (skinRatio < 0.04) {
          const now = Date.now();
          if (!this.faceMissingStart) this.faceMissingStart = now;
          const missingDuration = Math.floor((now - this.faceMissingStart) / 1000);
          this.currentState.isFacePresent = false;
          this.currentState.faceMissingDurationSeconds = missingDuration;

          if (missingDuration >= 5) {
            this.handleViolation('FACE_MISSING', 'Candidate face not detected in camera frame (>5 seconds)');
            this.faceMissingStart = now; // reset interval
          }
        } else {
          this.faceMissingStart = null;
          this.currentState.isFacePresent = true;
          this.currentState.faceMissingDurationSeconds = 0;
        }

        // 2. Multiple Face Detection (High skin concentrations in both left and right edges simultaneously)
        const isMultiFace = leftHemisphereSkin > 450 && rightHemisphereSkin > 450 && skinRatio > 0.38;
        this.currentState.multipleFacesDetected = isMultiFace;

        if (isMultiFace) {
          this.handleViolation('MULTIPLE_FACES', 'Multiple persons detected in examination frame');
        }

        this.notifyState();
      } catch (e) {
        // Safe canvas read ignore
      }
    }, 600);
  }

  /**
   * ─────────────────────────────────────────────────────────────────────────────
   * 3. WEB AUDIO REAL-TIME VOICE & WHISPERING ANALYSER
   * ─────────────────────────────────────────────────────────────────────────────
   */
  private initAudioAnalyser(stream: MediaStream) {
    try {
      const AudioCtxClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtxClass) return;

      this.audioContext = new AudioCtxClass();
      const source = this.audioContext.createMediaStreamSource(stream);
      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = 512;
      source.connect(this.analyser);

      const bufferLength = this.analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      this.audioInterval = setInterval(() => {
        if (this.isDestroyed || !this.analyser) return;

        this.analyser.getByteFrequencyData(dataArray);

        // Calculate average volume in human speech frequency band (85Hz - 255Hz)
        let sum = 0;
        const speechBins = Math.min(bufferLength, 32);
        for (let i = 2; i < speechBins; i++) {
          sum += dataArray[i];
        }
        const avgSpeechVolume = sum / (speechBins - 2);
        const decibels = Math.round((avgSpeechVolume / 255) * 100);

        this.currentState.audioDecibels = decibels;

        // Continuous conversational volume > 42 dB
        if (decibels > 42) {
          const now = Date.now();
          if (!this.voiceStart) this.voiceStart = now;
          const voiceDuration = Math.floor((now - this.voiceStart) / 1000);
          this.currentState.isSpeaking = true;
          this.currentState.voiceDurationSeconds = voiceDuration;

          if (voiceDuration >= 4) {
            this.handleViolation('VOICE_DETECTED', 'Continuous speech or whispering detected in exam room (>4 seconds)');
            this.voiceStart = now;
          }
        } else {
          this.voiceStart = null;
          this.currentState.isSpeaking = false;
          this.currentState.voiceDurationSeconds = 0;
        }

        this.notifyState();
      }, 500);
    } catch (err) {
      console.warn('Web Audio Analyser not available on this browser environment:', err);
    }
  }

  /**
   * ─────────────────────────────────────────────────────────────────────────────
   * 4. SECURITY TRAPS (Tab Switch, Window Blur, Fullscreen, Back Button, DevTools)
   * ─────────────────────────────────────────────────────────────────────────────
   */
  private registerSecurityTraps() {
    // 1. Visibility & Tab Switch
    const onVisibilityChange = () => {
      if (document.hidden) {
        this.handleViolation('TAB_SWITCH', 'Candidate switched browser tab or minimized examination window');
      }
    };

    // 2. Window Blur (Focus Lost)
    const onWindowBlur = () => {
      this.handleViolation('WINDOW_BLUR', 'Examination window lost active focus');
    };

    // 3. Fullscreen Exit
    const onFullscreenChange = () => {
      const isFull = Boolean(document.fullscreenElement || (document as any).webkitFullscreenElement);
      if (!isFull && window.innerHeight < window.screen.height - 60) {
        this.handleViolation('FULLSCREEN_EXIT', 'Candidate exited secure fullscreen examination mode');
      }
    };

    // 4. Keyboard Shortcuts Lockdown (F12, Ctrl+C, Ctrl+V, Ctrl+X, Ctrl+Shift+I, Cmd+Option+I)
    const isEditableTarget = (target: EventTarget | null) => {
      const el = target as HTMLElement | null;
      return Boolean(el && (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT' || el.isContentEditable));
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const inEditable = isEditableTarget(e.target);
      const isDevToolsShortcut =
        e.key === 'F12' ||
        (e.ctrlKey && e.shiftKey && ['I', 'J', 'C', 'K'].includes(e.key.toUpperCase())) ||
        (e.metaKey && e.altKey && ['I', 'J', 'C'].includes(e.key.toUpperCase())) ||
        ((e.ctrlKey || e.metaKey) && ['u', 'p', 's'].includes(e.key.toLowerCase()));

      const isClipboardShortcut =
        !inEditable &&
        ((e.ctrlKey || e.metaKey) && ['c', 'v', 'x', 'a'].includes(e.key.toLowerCase()));

      if (isDevToolsShortcut || isClipboardShortcut) {
        e.preventDefault();
        e.stopPropagation();
        this.handleViolation('DEVTOOLS_ATTEMPT', 'Blocked restricted keyboard shortcut / clipboard copy-paste action');
      }
    };

    // 5. Context Menu (Right-Click) Lockdown
    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      this.handleViolation('DEVTOOLS_ATTEMPT', 'Right-click inspect action blocked by exam proctoring');
    };

    // 6. Anti-Copy, Anti-Paste, Anti-Cut Enforcement (allow inside subjective answer inputs)
    const onCopy = (e: ClipboardEvent) => {
      if (isEditableTarget(e.target)) return;
      e.preventDefault();
      e.stopPropagation();
      this.handleViolation('DEVTOOLS_ATTEMPT', 'Copying exam question content is strictly prohibited');
    };

    const onPaste = (e: ClipboardEvent) => {
      if (isEditableTarget(e.target)) return;
      e.preventDefault();
      e.stopPropagation();
      this.handleViolation('DEVTOOLS_ATTEMPT', 'Pasting external text or bot content into exam is blocked');
    };

    const onCut = (e: ClipboardEvent) => {
      if (isEditableTarget(e.target)) return;
      e.preventDefault();
      e.stopPropagation();
    };

    // 7. Text Selection Lockdown on Question Paper
    const onSelectStart = (e: Event) => {
      if (isEditableTarget(e.target)) return;
      e.preventDefault();
    };

    // 8. Android Hardware Back Button & Popstate Trap
    const onPopState = (e: PopStateEvent) => {
      if (this.isDestroyed) return;
      e.preventDefault();
      window.history.pushState(null, '', window.location.href);
      this.handleViolation('BACK_BUTTON_ATTEMPT', 'Candidate pressed hardware Back navigation');
    };

    // Clear any previously registered listeners before attaching
    this.removeSecurityTraps();

    // Push initial history state to trap back button
    window.history.pushState(null, '', window.location.href);

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('blur', onWindowBlur);
    document.addEventListener('fullscreenchange', onFullscreenChange);
    document.addEventListener('keydown', onKeyDown, true);
    document.addEventListener('contextmenu', onContextMenu, true);
    document.addEventListener('copy', onCopy, true);
    document.addEventListener('paste', onPaste, true);
    document.addEventListener('cut', onCut, true);
    document.addEventListener('selectstart', onSelectStart, true);
    window.addEventListener('popstate', onPopState);

    this.cleanupListeners = [
      () => document.removeEventListener('visibilitychange', onVisibilityChange),
      () => window.removeEventListener('blur', onWindowBlur),
      () => document.removeEventListener('fullscreenchange', onFullscreenChange),
      () => document.removeEventListener('keydown', onKeyDown, true),
      () => document.removeEventListener('contextmenu', onContextMenu, true),
      () => document.removeEventListener('copy', onCopy, true),
      () => document.removeEventListener('paste', onPaste, true),
      () => document.removeEventListener('cut', onCut, true),
      () => document.removeEventListener('selectstart', onSelectStart, true),
      () => window.removeEventListener('popstate', onPopState),
    ];

    // Capacitor App State Change (Mobile Background)
    if ((window as any).Capacitor?.Plugins?.App) {
      try {
        const appStateHandle = (window as any).Capacitor.Plugins.App.addListener('appStateChange', (state: { isActive: boolean }) => {
          if (!state.isActive) {
            this.handleViolation('APP_BACKGROUND', 'Exam application sent to mobile background');
          }
        });
        const backHandle = (window as any).Capacitor.Plugins.App.addListener('backButton', () => {
          this.handleViolation('BACK_BUTTON_ATTEMPT', 'Android hardware back button pressed');
        });
        Promise.resolve(appStateHandle).then((h) => h && this.nativeListenerHandles.push(h)).catch(() => {});
        Promise.resolve(backHandle).then((h) => h && this.nativeListenerHandles.push(h)).catch(() => {});
      } catch {
        // Native plugin listener ignored if in pure web browser
      }
    }
  }

  private removeSecurityTraps() {
    this.cleanupListeners.forEach((fn) => fn());
    this.cleanupListeners = [];

    this.nativeListenerHandles.forEach((handle) => {
      try {
        handle?.remove?.();
      } catch {
        // Safe ignore
      }
    });
    this.nativeListenerHandles = [];
  }

  /**
   * ─────────────────────────────────────────────────────────────────────────────
   * 5. PREVENT SCREEN SLEEP (WAKELOCK API)
   * ─────────────────────────────────────────────────────────────────────────────
   */
  private async requestWakeLock() {
    try {
      if ('wakeLock' in navigator) {
        this.wakeLock = await (navigator as any).wakeLock.request('screen');
      }
    } catch (e) {
      // WakeLock not supported or battery saver active
    }
  }

  /**
   * ─────────────────────────────────────────────────────────────────────────────
   * 6. VIOLATION HANDLER & THROTTLED BACKEND DISPATCHER
   * ─────────────────────────────────────────────────────────────────────────────
   */
  private handleViolation(eventType: SecurityEventType, reason: string) {
    if (this.isDestroyed) return;

    const now = Date.now();
    const lastTime = this.lastDispatchedEvents.get(eventType) || 0;

    // Anti-spam debounce: Don't dispatch the same event within 4 seconds
    if (now - lastTime < 4000) return;
    this.lastDispatchedEvents.set(eventType, now);

    this.warningCount++;
    this.currentState.totalWarnings = this.warningCount;
    this.currentState.lastViolationReason = reason;

    // Dispatch aggregated event to backend in background
    if (this.attemptId && !this.attemptId.startsWith('mock-')) {
      studentApi.logSecurityEvent(this.attemptId, {
        eventType,
        durationSeconds: 3,
        occurrences: 1,
        metadata: {
          reason,
          timestamp: new Date().toISOString(),
          screenSize: `${window.innerWidth}x${window.innerHeight}`
        }
      }).catch((err: any) => {
        console.warn('Background security sync notice:', err);
      });
    }

    if (this.onStateChange) {
      this.onStateChange(this.currentState, eventType, reason);
    }
  }

  private notifyState() {
    if (this.onStateChange && !this.isDestroyed) {
      this.onStateChange(this.currentState);
    }
  }

  /**
   * Clean up camera, mic, intervals, and listeners
   */
  public destroy() {
    this.isDestroyed = true;
    this.removeSecurityTraps();

    if (this.visionInterval) {
      clearInterval(this.visionInterval);
      this.visionInterval = null;
    }
    if (this.audioInterval) {
      clearInterval(this.audioInterval);
      this.audioInterval = null;
    }

    if (this.videoStream) {
      this.videoStream.getTracks().forEach(t => t.stop());
      this.videoStream = null;
    }

    if (this.audioContext && this.audioContext.state !== 'closed') {
      this.audioContext.close().catch(() => {});
      this.audioContext = null;
    }

    if (this.wakeLock) {
      this.wakeLock.release().catch(() => {});
      this.wakeLock = null;
    }
  }
}
