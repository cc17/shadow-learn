export type CaptionCue = {
  start: number;
  duration: number;
  end: number;
  text: string;
  important_words: string[];
};

export type VideoCaptionResponse = {
  video_id: string;
  embed_url: string;
  watch_url: string;
  language: string;
  captions: CaptionCue[];
  emphasis_words: string[];
};

export type PlayerState = "idle" | "loading" | "ready" | "playing" | "paused" | "ended";

