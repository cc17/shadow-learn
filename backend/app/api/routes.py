from fastapi import APIRouter, Header, HTTPException, status
from typing import Optional

from app.core.config import settings
from app.domain.models import (
    LibraryState,
    LoginRequest,
    LoginResponse,
    UserState,
    VideoCaptionResponse,
    VideoLookupRequest,
    VocabularyState,
    VocabularyLookupResponse,
)
from app.services.caption_provider import caption_provider
from app.services.user_state import read_user_state, write_library_state, write_vocabulary_state
from app.services.vocabulary_lookup import lookup_word
from app.services.youtube_url import extract_video_id

router = APIRouter()


def _require_auth(authorization: Optional[str]) -> None:
    if authorization != f"Bearer {settings.demo_access_token}":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Please sign in to continue.",
        )


@router.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@router.post("/auth/login", response_model=LoginResponse)
def login(payload: LoginRequest) -> LoginResponse:
    if payload.username != settings.demo_username or payload.password != settings.demo_password:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password.",
        )
    return LoginResponse(access_token=settings.demo_access_token, username=payload.username)


@router.post("/videos/resolve", response_model=VideoCaptionResponse)
def resolve_video(
    payload: VideoLookupRequest,
    authorization: Optional[str] = Header(default=None),
) -> VideoCaptionResponse:
    _require_auth(authorization)
    video_id = extract_video_id(str(payload.url))
    return caption_provider.fetch_english_captions(video_id)


@router.get("/vocabulary/lookup", response_model=VocabularyLookupResponse)
def vocabulary_lookup(
    word: str,
    context: str = "",
    authorization: Optional[str] = Header(default=None),
) -> VocabularyLookupResponse:
    _require_auth(authorization)
    return lookup_word(word, context)


@router.get("/user-state", response_model=UserState)
def get_user_state(authorization: Optional[str] = Header(default=None)) -> UserState:
    _require_auth(authorization)
    return read_user_state()


@router.put("/user-state/vocabulary", response_model=UserState)
def save_vocabulary_state(
    payload: VocabularyState,
    authorization: Optional[str] = Header(default=None),
) -> UserState:
    _require_auth(authorization)
    return write_vocabulary_state(payload)


@router.put("/user-state/library", response_model=UserState)
def save_library_state(
    payload: LibraryState,
    authorization: Optional[str] = Header(default=None),
) -> UserState:
    _require_auth(authorization)
    return write_library_state(payload)
