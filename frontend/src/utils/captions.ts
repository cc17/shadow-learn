import type { CaptionCue } from "../types/youtube";

export function findActiveCue(captions: CaptionCue[], currentTime: number): CaptionCue | null {
  const index = findActiveCueIndex(captions, currentTime);
  return index >= 0 ? captions[index] : null;
}

export function findActiveCueIndex(captions: CaptionCue[], currentTime: number): number {
  if (!captions.length) {
    return -1;
  }

  let low = 0;
  let high = captions.length - 1;

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    const cue = captions[mid];

    if (currentTime < cue.start) {
      high = mid - 1;
    } else if (currentTime > cue.end) {
      low = mid + 1;
    } else {
      return mid;
    }
  }

  return Math.min(Math.max(high, 0), captions.length - 1);
}

export function formatTime(seconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(safeSeconds / 60);
  const rest = safeSeconds % 60;
  return `${minutes}:${rest.toString().padStart(2, "0")}`;
}
