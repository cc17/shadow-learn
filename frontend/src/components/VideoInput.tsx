import { ArrowRight, Loader2, Youtube } from "lucide-react";
import { FormEvent, useState } from "react";

type VideoInputProps = {
  loading: boolean;
  onSubmit: (url: string) => void;
};

export function VideoInput({ loading, onSubmit }: VideoInputProps) {
  const [url, setUrl] = useState("");

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const trimmedUrl = url.trim();
    if (trimmedUrl) {
      onSubmit(trimmedUrl);
    }
  }

  return (
    <form className="video-input" onSubmit={handleSubmit}>
      <div className="video-input__row">
        <Youtube className="video-input__icon" size={20} />
        <input
          id="video-url"
          aria-label="YouTube video URL"
          placeholder="Paste a YouTube link to start shadowing..."
          value={url}
          onChange={(event) => setUrl(event.target.value)}
          disabled={loading}
        />
        <button type="submit" disabled={loading || !url.trim()} title="Load captions">
          {loading ? <Loader2 className="spin" size={18} /> : <ArrowRight size={18} />}
          <span>{loading ? "Preparing" : "Start learning"}</span>
        </button>
      </div>
    </form>
  );
}
