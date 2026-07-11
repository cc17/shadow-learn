from typing import Any

from pydantic import BaseModel, Field, HttpUrl


class VideoLookupRequest(BaseModel):
    url: HttpUrl = Field(..., description="A normal YouTube watch URL, not a Shorts URL.")


class LoginRequest(BaseModel):
    username: str
    password: str


class LoginResponse(BaseModel):
    access_token: str
    username: str


class VocabularyLookupResponse(BaseModel):
    word: str
    phonetic: str = ""
    part_of_speech: str = ""
    chinese: str = ""
    definition: str = ""
    example: str = ""
    collocations: list[str] = Field(default_factory=list)


class CaptionCue(BaseModel):
    start: float
    duration: float
    end: float
    text: str
    important_words: list[str] = Field(default_factory=list)


class VideoCaptionResponse(BaseModel):
    video_id: str
    embed_url: str
    watch_url: str
    language: str
    captions: list[CaptionCue]
    emphasis_words: list[str]


class VocabularyState(BaseModel):
    words: list[dict[str, Any]] = Field(default_factory=list)
    categories: list[str] = Field(default_factory=lambda: ["生活", "四级词汇", "六级词汇"])
    plan: dict[str, int] = Field(
        default_factory=lambda: {"dailyNew": 8, "dailyReview": 20, "durationDays": 90}
    )


class LibraryState(BaseModel):
    resources: list[dict[str, Any]] = Field(default_factory=list)
    folders: list[dict[str, Any]] = Field(default_factory=list)


class UserState(BaseModel):
    vocabulary: VocabularyState = Field(default_factory=VocabularyState)
    library: LibraryState = Field(default_factory=LibraryState)
