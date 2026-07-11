import {
  Check,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Gauge,
  Minimize2,
  MonitorUp,
  Pause,
  Play,
  Repeat2,
  RotateCcw
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useYouTubePlayer } from "../hooks/useYouTubePlayer";
import type { CaptionCue, VideoCaptionResponse } from "../types/youtube";
import { findActiveCueIndex, formatTime } from "../utils/captions";
import { CaptionOverlay } from "./CaptionOverlay";
import { ShadowCoach } from "./ShadowCoach";

export type PracticeStats = {
  practicedCount: number;
  totalCount: number;
  progress: number;
  repeatCount: number;
  speechAttempts: number;
  bestScore: number;
};

type PlayerPanelProps = {
  video: VideoCaptionResponse | null;
  initialCueIndex?: number;
  initialPracticedCues?: number[];
  onStatsChange: (stats: PracticeStats) => void;
  onActiveCueChange: (cue: CaptionCue | null) => void;
  onProgressChange?: (cueIndex: number, practicedCueIndexes: number[], stats: PracticeStats) => void;
};

const PLAYBACK_RATES = [0.75, 1, 1.25, 1.5];

export function PlayerPanel({
  video,
  initialCueIndex = 0,
  initialPracticedCues = [],
  onStatsChange,
  onActiveCueChange,
  onProgressChange
}: PlayerPanelProps) {
  const {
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
  } = useYouTubePlayer(video?.video_id ?? null);
  const [selectedCueIndex, setSelectedCueIndex] = useState(initialCueIndex);
  const [loopSentence, setLoopSentence] = useState(false);
  const [repeatCount, setRepeatCount] = useState(0);
  const [practicedCues, setPracticedCues] = useState<Set<number>>(new Set(initialPracticedCues));
  const [speechScores, setSpeechScores] = useState<Map<number, number>>(new Map());
  const [playOnceEnd, setPlayOnceEnd] = useState<number | null>(null);
  const [tvMode, setTvMode] = useState(false);
  const panelRef = useRef<HTMLElement | null>(null);
  const progressCallbackRef = useRef(onProgressChange);
  const resumedVideoRef = useRef("");

  useEffect(() => {
    progressCallbackRef.current = onProgressChange;
  }, [onProgressChange]);

  useEffect(() => {
    function handleFullscreenChange() {
      if (!document.fullscreenElement) setTvMode(false);
    }
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  const timedCueIndex = useMemo(
    () => (video ? findActiveCueIndex(video.captions, currentTime) : -1),
    [currentTime, video]
  );
  const activeCueIndex = playerState === "playing" && timedCueIndex >= 0 ? timedCueIndex : selectedCueIndex;
  const activeCue = video?.captions[activeCueIndex] ?? null;

  useEffect(() => {
    onActiveCueChange(activeCue);
  }, [activeCue, onActiveCueChange]);

  useEffect(() => {
    const safeInitialIndex = Math.min(Math.max(initialCueIndex, 0), Math.max(0, (video?.captions.length ?? 1) - 1));
    setSelectedCueIndex(safeInitialIndex);
    setLoopSentence(false);
    setRepeatCount(0);
    setPracticedCues(new Set(initialPracticedCues));
    setSpeechScores(new Map());
    setPlayOnceEnd(null);
    resumedVideoRef.current = "";
  }, [video?.video_id]);

  useEffect(() => {
    if (!video || playerState !== "ready" || resumedVideoRef.current === video.video_id) return;
    const safeInitialIndex = Math.min(Math.max(initialCueIndex, 0), video.captions.length - 1);
    seekTo(video.captions[safeInitialIndex]?.start ?? 0);
    resumedVideoRef.current = video.video_id;
  }, [initialCueIndex, playerState, seekTo, video]);

  useEffect(() => {
    if (playOnceEnd === null || playerState !== "playing") return;
    if (currentTime >= playOnceEnd - 0.08) {
      pause();
      setPlayOnceEnd(null);
    }
  }, [currentTime, pause, playOnceEnd, playerState]);

  useEffect(() => {
    if (playerState === "playing" && timedCueIndex >= 0) {
      setSelectedCueIndex(timedCueIndex);
    }
  }, [playerState, timedCueIndex]);

  useEffect(() => {
    if (!loopSentence || !activeCue || playerState !== "playing") return;
    if (currentTime >= activeCue.end - 0.08) {
      seekTo(activeCue.start);
      play();
      setRepeatCount((count) => count + 1);
    }
  }, [activeCue, currentTime, loopSentence, play, playerState, seekTo]);

  useEffect(() => {
    const totalCount = video?.captions.length ?? 0;
    const practicedCount = practicedCues.size;
    const nextStats = {
      practicedCount,
      totalCount,
      progress: totalCount ? Math.round((practicedCount / totalCount) * 100) : 0,
      repeatCount,
      speechAttempts: speechScores.size,
      bestScore: speechScores.size ? Math.max(...speechScores.values()) : 0
    };
    onStatsChange(nextStats);
    progressCallbackRef.current?.(activeCueIndex, [...practicedCues].sort((a, b) => a - b), nextStats);
  }, [activeCueIndex, onStatsChange, practicedCues, repeatCount, speechScores, video?.captions.length]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (target?.tagName === "INPUT" || target?.tagName === "TEXTAREA") return;
      if (event.code === "Space") {
        event.preventDefault();
        togglePlayback();
      } else if (event.code === "ArrowLeft") {
        event.preventDefault();
        goToCue(activeCueIndex - 1);
      } else if (event.code === "ArrowRight") {
        event.preventDefault();
        goToCue(activeCueIndex + 1);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  });

  const goToCue = useCallback((index: number, shouldPlay = false) => {
    if (!video?.captions.length) return;
    const safeIndex = Math.min(Math.max(index, 0), video.captions.length - 1);
    setSelectedCueIndex(safeIndex);
    seekTo(video.captions[safeIndex].start);
    if (shouldPlay) play();
  }, [play, seekTo, video]);

  function replaySentence() {
    if (!activeCue) return;
    setLoopSentence(false);
    setPlayOnceEnd(activeCue.end);
    seekTo(activeCue.start);
    play();
    setRepeatCount((count) => count + 1);
  }

  function cyclePlaybackRate() {
    const index = PLAYBACK_RATES.indexOf(playbackRate);
    setPlaybackRate(PLAYBACK_RATES[(index + 1) % PLAYBACK_RATES.length]);
  }

  async function enterTvMode() {
    if (!video) return;
    setTvMode(true);
    try {
      await panelRef.current?.requestFullscreen?.();
    } catch {
      // The fixed-screen fallback still works when mobile Safari blocks element fullscreen.
    }
  }

  async function exitTvMode() {
    setTvMode(false);
    if (document.fullscreenElement) await document.exitFullscreen();
  }

  function markPracticed() {
    if (!activeCue) return;
    setPracticedCues((current) => {
      const next = new Set(current);
      next.add(activeCueIndex);
      return next;
    });
    if (video && activeCueIndex < video.captions.length - 1) {
      window.setTimeout(() => goToCue(activeCueIndex + 1, true), 180);
    }
  }

  const handleSpeechAttempt = useCallback((cueIndex: number, score: number) => {
    setSpeechScores((current) => {
      const next = new Map(current);
      next.set(cueIndex, Math.max(score, current.get(cueIndex) ?? 0));
      return next;
    });
    if (score >= 75) {
      setPracticedCues((current) => new Set(current).add(cueIndex));
    }
  }, []);

  const nearbyCues = video
    ? video.captions.slice(Math.max(0, activeCueIndex - 1), activeCueIndex + 3)
    : [];
  const nearbyStartIndex = Math.max(0, activeCueIndex - 1);

  return (
    <section ref={panelRef} className={`player-panel ${tvMode ? "is-tv-mode" : ""}`}>
      <div className="player-heading">
        <div>
          <span className={`status-dot ${playerState === "playing" ? "is-playing" : ""}`} />
          <strong>{video ? "Live shadowing lesson" : "Your first lesson"}</strong>
          {video ? <span className="lesson-position">Sentence {activeCueIndex + 1} / {video.captions.length}</span> : null}
        </div>
        {video ? (
          <div className="heading-actions">
            <button type="button" onClick={tvMode ? exitTvMode : enterTvMode} aria-label={tvMode ? "Exit TV mode" : "Enter TV mode"}>
              {tvMode ? <Minimize2 size={18} /> : <MonitorUp size={18} />}
            </button>
            <button type="button" onClick={() => goToCue(activeCueIndex - 1)} disabled={activeCueIndex <= 0} aria-label="Previous sentence">
              <ChevronLeft size={19} />
            </button>
            <button type="button" onClick={() => goToCue(activeCueIndex + 1)} disabled={activeCueIndex >= video.captions.length - 1} aria-label="Next sentence">
              <ChevronRight size={19} />
            </button>
          </div>
        ) : null}
      </div>

      <div className="player-shell">
        {video ? (
          <div ref={attachHost} className="youtube-host" />
        ) : (
          <div className="youtube-empty">
            <div className="youtube-empty__content">
              <span className="youtube-empty__play"><Play size={24} fill="currentColor" /></span>
              <strong>Choose a starter lesson below</strong>
              <p>Or paste any English YouTube video to turn it into speaking practice.</p>
            </div>
          </div>
        )}
      </div>

      <div className="lesson-card">
        <div className="lesson-card__label">
          <span>Listen. Copy. Own the sentence.</span>
          <span>{loopSentence ? "Looping this sentence" : "English captions"}</span>
        </div>
        <CaptionOverlay
          cue={activeCue}
          currentTime={currentTime}
          isPlaying={playerState === "playing"}
          playerReady={Boolean(video)}
        />
        <p className="translation">
          {video
            ? "先听一遍，再跟着语气和节奏复述。熟练后点击「Got it」。"
            : "选一段你感兴趣的视频，Shadow 会把它拆成可以逐句练习的口语课程。"}
        </p>

        <div className="practice-toolbar">
          <button className="practice-primary" type="button" onClick={togglePlayback} disabled={!video}>
            {playerState === "playing" ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
            {playerState === "playing" ? "Pause" : "Play"}
          </button>
          <button type="button" onClick={replaySentence} disabled={!activeCue}>
            <RotateCcw size={18} />Replay
          </button>
          <button className={loopSentence ? "is-active" : ""} type="button" onClick={() => setLoopSentence((value) => !value)} disabled={!activeCue}>
            <Repeat2 size={18} />Loop
          </button>
          <button type="button" onClick={cyclePlaybackRate} disabled={!video}>
            <Gauge size={18} />{playbackRate}×
          </button>
          <button className="practice-complete" type="button" onClick={markPracticed} disabled={!activeCue || practicedCues.has(activeCueIndex)}>
            <Check size={18} />{practicedCues.has(activeCueIndex) ? "Practiced" : "Got it"}
          </button>
        </div>
      </div>

      <ShadowCoach
        cue={activeCue}
        cueIndex={activeCueIndex}
        onAttempt={handleSpeechAttempt}
        onListen={replaySentence}
        onRecordingStart={pause}
      />

      {video ? (
        <div className="transcript-strip">
          <div className="transcript-strip__heading">
            <strong>Sentence navigator</strong>
            <span>Click any sentence to jump there</span>
          </div>
          <div className="transcript-strip__list">
            {nearbyCues.map((cue, offset) => {
              const cueIndex = nearbyStartIndex + offset;
              return (
                <button
                  key={`${cue.start}-${cueIndex}`}
                  className={cueIndex === activeCueIndex ? "is-current" : ""}
                  type="button"
                  onClick={() => goToCue(cueIndex, true)}
                >
                  <span>{practicedCues.has(cueIndex) ? <Check size={13} /> : cueIndex + 1}</span>
                  <p>{cue.text}</p>
                  {speechScores.has(cueIndex) ? <strong>{speechScores.get(cueIndex)}</strong> : null}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      <div className="player-meta">
        <div>
          <strong>{formatTime(currentTime)} / {formatTime(duration)}</strong>
          <span>{playerState}</span>
          {video ? <span>{video.language}</span> : <span>Space: play · ← →: sentences</span>}
        </div>
        {video ? (
          <a href={video.watch_url} target="_blank" rel="noreferrer">
            <ExternalLink size={16} />YouTube
          </a>
        ) : null}
      </div>
    </section>
  );
}
