/**
 * YouTube IFrame Player API Integration
 * Manages script loading, YT.Player registration, real-time playback capture,
 * and predictable seek-to-timestamp behavior with clean fallback support.
 */

export interface YouTubePlayerInstance {
  getCurrentTime(): number;
  getPlayerState?: () => number;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  playVideo(): void;
  pauseVideo(): void;
  loadVideoById?: (options: { videoId: string; startSeconds?: number } | string) => void;
  cueVideoById?: (options: { videoId: string; startSeconds?: number } | string) => void;
  destroy?: () => void;
}

export interface YTWindow extends Window {
  YT?: {
    Player: new (
      elementId: string | HTMLElement,
      options: Record<string, unknown>,
    ) => YouTubePlayerInstance;
    PlayerState?: {
      UNSTARTED: number;
      ENDED: number;
      PLAYING: number;
      PAUSED: number;
      BUFFERING: number;
      CUED: number;
    };
  };
  onYouTubeIframeAPIReady?: () => void;
}

export interface PlayerRegistrationCallbacks {
  startSeconds?: number;
  onReady?: (player: YouTubePlayerInstance) => void;
  onStateChange?: (state: number) => void;
  onError?: (errorCode: number) => void;
}

let apiLoadPromise: Promise<boolean> | null = null;
const playerInstances = new Map<string, YouTubePlayerInstance>();
const readyPlayers = new Set<string>();

/**
 * Load the YouTube IFrame API script once.
 * Resolves to `true` when `window.YT.Player` is ready, or `false` if blocked/timed out.
 */
export function loadYouTubeAPI(timeoutMs: number = 6000): Promise<boolean> {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return Promise.resolve(false);
  }

  const win = window as unknown as YTWindow;
  if (win.YT && typeof win.YT.Player === "function") {
    return Promise.resolve(true);
  }

  if (apiLoadPromise) {
    return apiLoadPromise;
  }

  apiLoadPromise = new Promise<boolean>((resolve) => {
    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      if (!ok) {
        // Allow retry on future calls if transient failure occurred
        apiLoadPromise = null;
      }
      resolve(ok);
    };

    const previousReady = win.onYouTubeIframeAPIReady;
    win.onYouTubeIframeAPIReady = () => {
      if (typeof previousReady === "function") {
        try {
          previousReady();
        } catch {
          // ignore third-party callback error
        }
      }
      finish(Boolean(win.YT && typeof win.YT.Player === "function"));
    };

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[src*="youtube.com/iframe_api"]',
    );
    if (!existingScript) {
      const tag = document.createElement("script");
      tag.src = "https://www.youtube.com/iframe_api";
      tag.async = true;
      tag.onerror = () => finish(false);
      const firstScript = document.getElementsByTagName("script")[0];
      if (firstScript?.parentNode) {
        firstScript.parentNode.insertBefore(tag, firstScript);
      } else {
        document.head.appendChild(tag);
      }
    }

    window.setTimeout(() => {
      const readyNow = Boolean(win.YT && typeof win.YT.Player === "function");
      finish(readyNow);
    }, timeoutMs);
  });

  return apiLoadPromise;
}

/**
 * Register and mount a YT.Player inside `elementId`.
 */
export function registerYouTubePlayer(
  elementId: string,
  videoId: string,
  callbacks?: PlayerRegistrationCallbacks,
): YouTubePlayerInstance | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as YTWindow;
  if (!win.YT || typeof win.YT.Player !== "function") {
    return null;
  }

  unregisterYouTubePlayer(elementId);

  try {
    const playerVars: Record<string, unknown> = {
      rel: 0,
      modestbranding: 1,
      enablejsapi: 1,
      playsinline: 1,
      origin: window.location.origin,
    };
    if (callbacks?.startSeconds && callbacks.startSeconds > 0) {
      playerVars["start"] = Math.floor(callbacks.startSeconds);
    }

    const player = new win.YT.Player(elementId, {
      videoId,
      width: "100%",
      height: "100%",
      playerVars,
      events: {
        onReady: (event: { target: YouTubePlayerInstance }) => {
          playerInstances.set(elementId, event.target);
          readyPlayers.add(elementId);
          callbacks?.onReady?.(event.target);
        },
        onStateChange: (event: { data: number }) => {
          callbacks?.onStateChange?.(event.data);
        },
        onError: (event: { data: number }) => {
          callbacks?.onError?.(event.data);
        },
      },
    });

    playerInstances.set(elementId, player);
    return player;
  } catch (err) {
    console.error("Failed to create YouTube player:", err);
    return null;
  }
}

export function isYouTubePlayerReady(elementId: string): boolean {
  const player = playerInstances.get(elementId);
  return Boolean(
    player && readyPlayers.has(elementId) && typeof player.getCurrentTime === "function",
  );
}

/**
 * Read current playback time in whole seconds from an active YT.Player.
 * Returns `{ seconds, available }` so callers can distinguish a real `0` from an unavailable API.
 */
export function capturePlaybackTime(elementId: string): { seconds: number; available: boolean } {
  const player = playerInstances.get(elementId);
  if (!player || !readyPlayers.has(elementId) || typeof player.getCurrentTime !== "function") {
    return { seconds: 0, available: false };
  }

  try {
    const raw = player.getCurrentTime();
    if (typeof raw !== "number" || !Number.isFinite(raw) || raw < 0) {
      return { seconds: 0, available: false };
    }
    return { seconds: Math.floor(raw), available: true };
  } catch (err) {
    console.error("Failed to read YT playback time:", err);
    return { seconds: 0, available: false };
  }
}

/**
 * Convenience helper returning numeric playback seconds (0 if unavailable).
 */
export function getCurrentPlaybackTime(elementId: string): number {
  return capturePlaybackTime(elementId).seconds;
}

/**
 * Seek an active YT.Player to `seconds` and pause or play predictably.
 */
export function seekToTime(
  elementId: string,
  seconds: number,
  shouldPause: boolean = true,
): boolean {
  const player = playerInstances.get(elementId);
  if (!player || !readyPlayers.has(elementId)) {
    return false;
  }

  const targetSeconds = Math.max(0, Math.floor(seconds));
  try {
    const playerState =
      typeof player.getPlayerState === "function" ? player.getPlayerState() : undefined;
    // If video hasn't started yet (-1 UNSTARTED or 5 CUED), play briefly or seek directly
    if (playerState === -1 && shouldPause && typeof player.playVideo === "function") {
      player.playVideo();
    }
    player.seekTo(targetSeconds, true);
    if (shouldPause) {
      player.pauseVideo();
    } else {
      player.playVideo();
    }
    return true;
  } catch (err) {
    console.error("Failed to seek YouTube player:", err);
    return false;
  }
}

/**
 * Unregister and destroy a player instance cleanly.
 */
export function unregisterYouTubePlayer(elementId: string): void {
  const existing = playerInstances.get(elementId);
  if (existing && typeof existing.destroy === "function") {
    try {
      existing.destroy();
    } catch {
      // Ignore DOM cleanup races
    }
  }
  readyPlayers.delete(elementId);
  playerInstances.delete(elementId);
}

/**
 * Format seconds into `MM:SS` or `HH:MM:SS`.
 */
export function formatTimestamp(seconds: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const pad = (n: number) => n.toString().padStart(2, "0");

  if (hours > 0) {
    return `${hours}:${pad(minutes)}:${pad(secs)}`;
  }
  return `${minutes}:${pad(secs)}`;
}

/**
 * Strictly parse `SS`, `MM:SS`, or `HH:MM:SS` into non-negative seconds.
 * Returns `null` if the string is invalid.
 */
export function tryParseTimestamp(timeStr: string): number | null {
  const trimmed = timeStr.trim();
  if (!trimmed) return null;

  const rawParts = trimmed.split(":");
  if (rawParts.length > 3) return null;

  const nums = rawParts.map((part) => {
    if (!/^\d+$/.test(part.trim())) return NaN;
    return Number(part.trim());
  });

  if (nums.some((n) => !Number.isFinite(n) || n < 0)) {
    return null;
  }

  if (nums.length === 1) {
    return nums[0] ?? null;
  }
  if (nums.length === 2) {
    const mins = nums[0] ?? 0;
    const secs = nums[1] ?? 0;
    if (secs >= 60) return null;
    return mins * 60 + secs;
  }
  const hrs = nums[0] ?? 0;
  const mins = nums[1] ?? 0;
  const secs = nums[2] ?? 0;
  if (mins >= 60 || secs >= 60) return null;
  return hrs * 3600 + mins * 60 + secs;
}

/**
 * Parse timestamp string (`MM:SS` or `HH:MM:SS`), defaulting to `0` on invalid input.
 */
export function parseTimestamp(timeStr: string): number {
  return tryParseTimestamp(timeStr) ?? 0;
}
