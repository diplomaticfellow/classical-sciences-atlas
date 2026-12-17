import React, { useEffect, useRef, useState } from "react";
import { ExternalLink, Clock } from "lucide-react";
import {
  loadYouTubeAPI,
  registerYouTubePlayer,
  unregisterYouTubePlayer,
  capturePlaybackTime,
  seekToTime,
  formatTimestamp,
  isYouTubePlayerReady,
} from "@/utils/youtubePlayer";

export type YouTubePlayerStatus = "loading" | "ready" | "unavailable";

export interface PendingSeekRequest {
  seconds: number;
  shouldPause: boolean;
  nonce: number;
}

interface YouTubeLecturePlayerProps {
  playerId: string;
  videoId: string;
  title: string;
  pendingSeek: PendingSeekRequest | null;
  onPendingSeekHandled: () => void;
  onStatusChange?: (status: YouTubePlayerStatus) => void;
  onTimeUpdate?: (seconds: number) => void;
}

export function YouTubeLecturePlayer({
  playerId,
  videoId,
  title,
  pendingSeek,
  onPendingSeekHandled,
  onStatusChange,
  onTimeUpdate,
}: YouTubeLecturePlayerProps) {
  const [status, setStatus] = useState<YouTubePlayerStatus>("loading");
  const [currentTime, setCurrentTime] = useState(0);
  const hostRef = useRef<HTMLDivElement>(null);
  const activeElementIdRef = useRef<string>(playerId);
  const pendingSeekRef = useRef<PendingSeekRequest | null>(pendingSeek);
  pendingSeekRef.current = pendingSeek;

  const onStatusChangeRef = useRef(onStatusChange);
  onStatusChangeRef.current = onStatusChange;
  const onTimeUpdateRef = useRef(onTimeUpdate);
  onTimeUpdateRef.current = onTimeUpdate;
  const onPendingSeekHandledRef = useRef(onPendingSeekHandled);
  onPendingSeekHandledRef.current = onPendingSeekHandled;

  useEffect(() => {
    let cancelled = false;
    const setPlayerStatus = (next: YouTubePlayerStatus) => {
      setStatus(next);
      onStatusChangeRef.current?.(next);
    };

    setPlayerStatus("loading");
    setCurrentTime(0);

    const mountId = `${playerId}-${videoId}`;
    activeElementIdRef.current = mountId;

    const host = hostRef.current;
    if (host) {
      host.innerHTML = "";
    }

    loadYouTubeAPI().then((available) => {
      if (cancelled || !hostRef.current) return;
      if (!available) {
        setPlayerStatus("unavailable");
        return;
      }

      // Create an unmanaged child node so YT.Player replacing it with an <iframe>
      // never conflicts with React's virtual DOM reconciliation.
      hostRef.current.innerHTML = "";
      const targetEl = document.createElement("div");
      targetEl.id = mountId;
      targetEl.style.width = "100%";
      targetEl.style.height = "100%";
      hostRef.current.appendChild(targetEl);

      const startSeconds = pendingSeekRef.current?.seconds;
      const instance = registerYouTubePlayer(mountId, videoId, {
        ...(startSeconds !== undefined ? { startSeconds } : {}),
        onReady: () => {
          if (cancelled) return;
          setPlayerStatus("ready");
          if (pendingSeekRef.current) {
            seekToTime(mountId, pendingSeekRef.current.seconds, pendingSeekRef.current.shouldPause);
            setCurrentTime(Math.floor(pendingSeekRef.current.seconds));
            onPendingSeekHandledRef.current();
          }
        },
        onStateChange: () => {
          if (cancelled) return;
          const snap = capturePlaybackTime(mountId);
          if (snap.available) {
            setCurrentTime(snap.seconds);
            onTimeUpdateRef.current?.(snap.seconds);
          }
        },
        onError: () => {
          if (cancelled) return;
          setPlayerStatus("unavailable");
        },
      });

      if (!instance) {
        setPlayerStatus("unavailable");
      }
    });

    return () => {
      cancelled = true;
      unregisterYouTubePlayer(mountId);
      if (host) {
        host.innerHTML = "";
      }
    };
  }, [playerId, videoId]);

  // Handle seek requests arriving while already mounted on the same videoId
  useEffect(() => {
    if (!pendingSeek) return;
    const mountId = activeElementIdRef.current;
    if (status !== "ready" || !isYouTubePlayerReady(mountId)) return;

    const ok = seekToTime(mountId, pendingSeek.seconds, pendingSeek.shouldPause);
    if (ok) {
      setCurrentTime(Math.floor(pendingSeek.seconds));
      onTimeUpdateRef.current?.(Math.floor(pendingSeek.seconds));
      onPendingSeekHandledRef.current();
    }
  }, [pendingSeek, status]);

  // Poll live playback seconds smoothly while ready
  useEffect(() => {
    if (status !== "ready") return;
    const mountId = activeElementIdRef.current;
    const interval = window.setInterval(() => {
      const snap = capturePlaybackTime(mountId);
      if (snap.available) {
        setCurrentTime(snap.seconds);
        onTimeUpdateRef.current?.(snap.seconds);
      }
    }, 500);
    return () => window.clearInterval(interval);
  }, [status]);

  const watchUrl =
    currentTime > 0
      ? `https://www.youtube.com/watch?v=${videoId}&t=${currentTime}s`
      : `https://www.youtube.com/watch?v=${videoId}`;

  return (
    <div className="flex-shrink-0">
      <div
        className="bg-[#0D0D0D] overflow-hidden border border-[#362822] relative"
        style={{ aspectRatio: "16/9" }}
      >
        {status === "unavailable" ? (
          <iframe
            key={`fallback-${videoId}`}
            width="100%"
            height="100%"
            src={`https://www.youtube.com/embed/${videoId}?rel=0&modestbranding=1`}
            title={title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            style={{ border: "none" }}
            referrerPolicy="strict-origin-when-cross-origin"
          />
        ) : (
          <div ref={hostRef} className="w-full h-full" />
        )}
      </div>

      <div className="mt-2 flex items-center justify-between gap-2 text-[11px] font-body">
        <div className="inline-flex items-center gap-1.5 text-[#EFE5D2]/70">
          <Clock size={12} className="text-[#C28D39]" />
          {status === "ready" ? (
            <span className="tabular-nums text-[#C28D39]">Live {formatTimestamp(currentTime)}</span>
          ) : status === "loading" ? (
            <span className="text-[#EFE5D2]/50">Connecting player API...</span>
          ) : (
            <span className="text-[#EFE5D2]/60">API unavailable — manual timestamp mode</span>
          )}
        </div>

        <a
          href={watchUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-[#C28D39] hover:text-[#EFE5D2] transition-colors font-medium"
        >
          Open on YouTube <ExternalLink size={11} />
        </a>
      </div>
    </div>
  );
}
