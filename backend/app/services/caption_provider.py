from dataclasses import dataclass
from typing import Any

from fastapi import HTTPException, status
from youtube_transcript_api import (
    AgeRestricted,
    IpBlocked,
    NoTranscriptFound,
    RequestBlocked,
    TranscriptsDisabled,
    VideoUnavailable,
    YouTubeTranscriptApi,
    YouTubeTranscriptApiException,
)

from app.core.config import settings
from app.domain.models import CaptionCue, VideoCaptionResponse
from app.services.text_processing import (
    cue_emphasis_words,
    merge_caption_entries,
    normalize_to_english_letters,
    pick_emphasis_words,
)


@dataclass(frozen=True)
class RawTranscript:
    language_code: str
    entries: list[dict[str, Any]]


class YouTubeCaptionProvider:
    """Boundary around YouTube transcript access.

    YouTube's official Captions API requires OAuth for downloading caption tracks.
    This provider keeps that integration detail isolated from the rest of the app.
    """

    def __init__(self) -> None:
        self._client = YouTubeTranscriptApi()

    def fetch_english_captions(self, video_id: str) -> VideoCaptionResponse:
        transcript = self._fetch_transcript(video_id)
        entries = merge_caption_entries(transcript.entries)
        texts = [normalize_to_english_letters(entry.get("text", "")) for entry in entries]
        emphasis_words = pick_emphasis_words([text for text in texts if text])
        emphasis_set = set(emphasis_words)

        cues: list[CaptionCue] = []
        for entry, text in zip(entries, texts):
            if not text:
                continue

            start = float(entry["start"])
            duration = float(entry.get("duration", 0))
            cues.append(
                CaptionCue(
                    start=start,
                    duration=duration,
                    end=start + duration,
                    text=text,
                    important_words=cue_emphasis_words(text, emphasis_set),
                )
            )

        if not cues:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="No English-letter captions were found for this video.",
            )

        return VideoCaptionResponse(
            video_id=video_id,
            embed_url=f"https://www.youtube.com/embed/{video_id}?enablejsapi=1&playsinline=1",
            watch_url=f"https://www.youtube.com/watch?v={video_id}",
            language=transcript.language_code,
            captions=cues,
            emphasis_words=emphasis_words,
        )

    def _fetch_transcript(self, video_id: str) -> RawTranscript:
        try:
            transcript_list = self._client.list(video_id)
            transcript = transcript_list.find_transcript(settings.caption_languages)
        except NoTranscriptFound:
            try:
                transcript = transcript_list.find_generated_transcript(settings.caption_languages)
            except NoTranscriptFound as exc:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="This video does not expose an English transcript.",
                ) from exc
        except TranscriptsDisabled as exc:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Captions are disabled for this video.",
            ) from exc
        except (AgeRestricted, VideoUnavailable) as exc:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="This video is unavailable for embedded learning.",
            ) from exc
        except (IpBlocked, RequestBlocked) as exc:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="YouTube temporarily blocked transcript requests. Please retry shortly.",
            ) from exc
        except YouTubeTranscriptApiException as exc:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="YouTube did not return a usable transcript.",
            ) from exc

        entries = [
            {
                "text": snippet.text,
                "start": snippet.start,
                "duration": snippet.duration,
            }
            for snippet in transcript.fetch()
        ]
        return RawTranscript(language_code=transcript.language_code, entries=entries)


caption_provider = YouTubeCaptionProvider()
