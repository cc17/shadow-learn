import type { CaptionCue } from "../types/youtube";

type CaptionOverlayProps = {
  cue: CaptionCue | null;
  currentTime: number;
  isPlaying: boolean;
  playerReady: boolean;
};

function getWordProgress(words: string[], cue: CaptionCue, currentTime: number) {
  const weights = words.map((word) => Math.max(1, word.replace(/[^A-Za-z]/g, "").length * 0.55));
  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
  const cueProgress = Math.min(1, Math.max(0, (currentTime - cue.start) / Math.max(cue.duration, 0.1)));
  const elapsedWeight = cueProgress * totalWeight;
  let consumedWeight = 0;

  for (let index = 0; index < weights.length; index += 1) {
    const nextWeight = consumedWeight + weights[index];
    if (elapsedWeight <= nextWeight) {
      return {
        activeIndex: index,
        activeProgress: Math.min(1, Math.max(0, (elapsedWeight - consumedWeight) / weights[index]))
      };
    }
    consumedWeight = nextWeight;
  }

  return { activeIndex: words.length - 1, activeProgress: 1 };
}

export function CaptionOverlay({ cue, currentTime, isPlaying, playerReady }: CaptionOverlayProps) {
  if (!playerReady) {
    return (
      <div className="caption-overlay caption-overlay--empty">
        Because the best way to learn is to <span className="word word--important">speak</span>.
      </div>
    );
  }

  if (!cue) {
    return <div className="caption-overlay caption-overlay--empty">...</div>;
  }

  const important = new Set(cue.important_words);
  const words = cue.text.split(/\s+/).filter(Boolean);
  const progress = isPlaying ? getWordProgress(words, cue, currentTime) : null;

  return (
    <div className="caption-overlay" aria-live="polite">
      {words.map((word, index) => {
        const key = `${word}-${index}`;
        const normalized = word.toLowerCase().replace(/[^a-z']/g, "");
        const classes = ["word"];
        if (important.has(normalized)) classes.push("word--important");
        if (progress && index < progress.activeIndex) classes.push("word--passed");
        if (progress && index === progress.activeIndex) classes.push("word--active");
        return (
          <span
            key={key}
            className={classes.join(" ")}
            style={progress && index === progress.activeIndex
              ? { "--word-progress": `${Math.round(progress.activeProgress * 100)}%` } as React.CSSProperties
              : undefined}
          >
            {word}
          </span>
        );
      })}
    </div>
  );
}
