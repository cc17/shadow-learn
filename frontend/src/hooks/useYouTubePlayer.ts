import { useCallback, useEffect, useRef, useState } from "react";
import type { PlayerState } from "../types/youtube";

type YouTubePlayer = {
  getCurrentTime: () => number;
  getDuration: () => number;
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  setPlaybackRate: (rate: number) => void;
  getAvailablePlaybackRates: () => number[];
  destroy: () => void;
};

type YouTubeNamespace = {
  Player: new (
    element: HTMLElement,
    options: {
      videoId: string;
      playerVars: Record<string, number>;
      events: {
        onReady: () => void;
        onStateChange: (event: { data: number }) => void;
      };
    }
  ) => YouTubePlayer;
  PlayerState: {
    PLAYING: number;
    PAUSED: number;
    ENDED: number;
  };
};

declare global {
  interface Window {
    YT?: YouTubeNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let apiReadyPromise: Promise<YouTubeNamespace> | null = null;

function loadYouTubeApi(): Promise<YouTubeNamespace> {
  if (window.YT?.Player) {
    return Promise.resolve(window.YT);
  }

  if (!apiReadyPromise) {
    apiReadyPromise = new Promise((resolve) => {
      const previous = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        previous?.();
        resolve(window.YT as YouTubeNamespace);
      };

      if (!document.querySelector("script[src='https://www.youtube.com/iframe_api']")) {
        const tag = document.createElement("script");
        tag.src = "https://www.youtube.com/iframe_api";
        document.body.appendChild(tag);
      }
    });
  }

  return apiReadyPromise;
}

export function useYouTubePlayer(videoId: string | null) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YouTubePlayer | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playerState, setPlayerState] = useState<PlayerState>("idle");
  const [playbackRate, setPlaybackRateState] = useState(1);

  useEffect(() => {
    if (!videoId || !hostRef.current) {
      return;
    }

    let cancelled = false;
    setPlayerState("loading");
    setCurrentTime(0);

    loadYouTubeApi().then((YT) => {
      if (cancelled || !hostRef.current) {
        return;
      }

      playerRef.current?.destroy();
      hostRef.current.innerHTML = "";

      playerRef.current = new YT.Player(hostRef.current, {
        videoId,
        playerVars: {
          autoplay: 0,
          controls: 1,
          modestbranding: 1,
          rel: 0,
          playsinline: 1
        },
        events: {
          onReady: () => {
            setPlayerState("ready");
            setDuration(playerRef.current?.getDuration() ?? 0);
          },
          onStateChange: (event) => {
            if (event.data === YT.PlayerState.PLAYING) {
              setPlayerState("playing");
            } else if (event.data === YT.PlayerState.PAUSED) {
              setPlayerState("paused");
            } else if (event.data === YT.PlayerState.ENDED) {
              setPlayerState("ended");
            }
          }
        }
      });
    });

    return () => {
      cancelled = true;
      playerRef.current?.destroy();
      playerRef.current = null;
    };
  }, [videoId]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      const player = playerRef.current;
      if (player) {
        setCurrentTime(player.getCurrentTime());
      }
    }, 120);

    return () => window.clearInterval(interval);
  }, []);

  const attachHost = useCallback((element: HTMLDivElement | null) => {
    hostRef.current = element;
  }, []);

  const play = useCallback(() => playerRef.current?.playVideo(), []);
  const pause = useCallback(() => playerRef.current?.pauseVideo(), []);
  const togglePlayback = useCallback(() => {
    if (playerState === "playing") {
      playerRef.current?.pauseVideo();
    } else {
      playerRef.current?.playVideo();
    }
  }, [playerState]);
  const seekTo = useCallback((seconds: number) => {
    playerRef.current?.seekTo(Math.max(0, seconds), true);
    setCurrentTime(Math.max(0, seconds));
  }, []);
  const setPlaybackRate = useCallback((rate: number) => {
    const available = playerRef.current?.getAvailablePlaybackRates() ?? [0.5, 0.75, 1, 1.25, 1.5, 2];
    const supportedRate = available.includes(rate) ? rate : 1;
    playerRef.current?.setPlaybackRate(supportedRate);
    setPlaybackRateState(supportedRate);
  }, []);

  return {
    attachHost,
    currentTime,
    duration,
    playerState,
    playbackRate,
    play,
    pause,
    togglePlayback,
    seekTo,
    setPlaybackRate
  };
}
