/**
 * Safe mobile PWA helpers for Wake Lock API and Fullscreen API.
 * Designed to degrade silently on HTTP local LAN or iOS Safari without throwing errors.
 */

let activeWakeLock: WakeLockSentinel | null = null;

export async function requestSafeWakeLock(): Promise<boolean> {
  try {
    if (!('wakeLock' in navigator) || !navigator.wakeLock?.request) return false;
    activeWakeLock = await navigator.wakeLock.request('screen');
    return true;
  } catch {
    return false;
  }
}

export function attachWakeLockVisibilityHandler(): () => void {
  const onVis = () => {
    if (document.visibilityState === 'visible' && (!activeWakeLock || activeWakeLock.released)) {
      void requestSafeWakeLock();
    }
  };
  document.addEventListener('visibilitychange', onVis);
  return () => {
    document.removeEventListener('visibilitychange', onVis);
    if (activeWakeLock && !activeWakeLock.released) {
      void activeWakeLock.release().catch(() => {});
    }
    activeWakeLock = null;
  };
}

export function isFullscreenSupported(): boolean {
  if (typeof document === 'undefined') return false;
  const el = document.documentElement as HTMLElement & { webkitRequestFullscreen?: () => Promise<void> };
  return Boolean(el.requestFullscreen || el.webkitRequestFullscreen);
}

export async function toggleSafeFullscreen(): Promise<boolean> {
  try {
    const doc = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void>;
    };
    const el = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void>;
    };

    const current = doc.fullscreenElement ?? doc.webkitFullscreenElement;
    if (current) {
      if (doc.exitFullscreen) await doc.exitFullscreen();
      else if (doc.webkitExitFullscreen) await doc.webkitExitFullscreen();
      return false;
    }

    if (el.requestFullscreen) {
      await el.requestFullscreen();
      return true;
    }
    if (el.webkitRequestFullscreen) {
      await el.webkitRequestFullscreen();
      return true;
    }
    return false;
  } catch {
    return false;
  }
}
