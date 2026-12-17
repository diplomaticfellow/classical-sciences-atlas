/**
 * YouTube IFrame Player API Integration
 * Manages playback time capture and seeking for timestamped notes
 */

interface YouTubePlayer {
  getCurrentTime(): number;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  playVideo(): void;
  pauseVideo(): void;
}

interface YTWindow extends Window {
  YT: {
    Player: new (elementId: string, options: Record<string, unknown>) => YouTubePlayer;
    PlayerState: {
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

let youtubeAPILoaded = false;
const playerInstances = new Map<string, YouTubePlayer>();

/**
 * Load YouTube IFrame API if not already loaded
 */
export function loadYouTubeAPI(): Promise<void> {
  return new Promise((resolve) => {
    if (youtubeAPILoaded && (window as unknown as YTWindow).YT) {
      resolve();
      return;
    }

    const tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';

    const onReady = () => {
      youtubeAPILoaded = true;
      resolve();
    };

    (window as unknown as YTWindow).onYouTubeIframeAPIReady = onReady;

    const firstScriptTag = document.getElementsByTagName('script')[0];
    firstScriptTag?.parentNode?.insertBefore(tag, firstScriptTag);

    // Fallback: resolve after 10s even if script loads slowly
    setTimeout(() => resolve(), 10000);
  });
}

/**
 * Register a YouTube player instance for time capture and seeking
 */
export function registerYouTubePlayer(elementId: string, videoId: string): YouTubePlayer | null {
  if (!youtubeAPILoaded || !(window as unknown as YTWindow).YT) {
    console.warn('YouTube API not loaded. Time capture will return 0.');
    return null;
  }

  try {
    const player = new (window as unknown as YTWindow).YT.Player(elementId, {
      videoId,
      events: {
        onReady: (event: { target: YouTubePlayer }) => {
          playerInstances.set(elementId, event.target);
        },
      },
    });
    return player;
  } catch (e) {
    console.error('Failed to create YouTube player:', e);
    return null;
  }
}

/**
 * Get current playback time in seconds from a registered player
 * Falls back to 0 if API unavailable
 */
export function getCurrentPlaybackTime(elementId: string): number {
  const player = playerInstances.get(elementId);
  if (!player) {
    console.warn(`Player ${elementId} not registered. Returning 0.`);
    return 0;
  }

  try {
    return player.getCurrentTime();
  } catch (e) {
    console.error('Failed to get playback time:', e);
    return 0;
  }
}

/**
 * Seek to a specific time in seconds and optionally pause
 */
export function seekToTime(
  elementId: string,
  seconds: number,
  shouldPause: boolean = true
): boolean {
  const player = playerInstances.get(elementId);
  if (!player) {
    console.warn(`Player ${elementId} not registered. Cannot seek.`);
    return false;
  }

  try {
    player.seekTo(seconds, true);
    if (shouldPause) {
      player.pauseVideo();
    } else {
      player.playVideo();
    }
    return true;
  } catch (e) {
    console.error('Failed to seek:', e);
    return false;
  }
}

/**
 * Format seconds to HH:MM:SS or MM:SS
 */
export function formatTimestamp(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);

  const pad = (n: number) => n.toString().padStart(2, '0');

  if (hours > 0) {
    return `${hours}:${pad(minutes)}:${pad(secs)}`;
  }
  return `${minutes}:${pad(secs)}`;
}

/**
 * Parse timestamp string (MM:SS or HH:MM:SS) back to seconds
 */
export function parseTimestamp(timeStr: string): number {
  const parts = timeStr.split(':').map(Number);
  if (parts.length === 2) {
    return parts[0] * 60 + parts[1];
  }
  if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  return 0;
}

/**
 * Unregister a player instance (cleanup)
 */
export function unregisterYouTubePlayer(elementId: string): void {
  playerInstances.delete(elementId);
}
