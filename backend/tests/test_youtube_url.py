import pytest
from fastapi import HTTPException

from app.services.youtube_url import extract_video_id


def test_extract_watch_url() -> None:
    assert extract_video_id("https://www.youtube.com/watch?v=dQw4w9WgXcQ") == "dQw4w9WgXcQ"


def test_extract_short_url() -> None:
    assert extract_video_id("https://youtu.be/dQw4w9WgXcQ") == "dQw4w9WgXcQ"


def test_extract_youtube_kids_url() -> None:
    assert (
        extract_video_id("https://www.youtubekids.com/watch?v=QUixxO5yxp4&hl=zh-CN")
        == "QUixxO5yxp4"
    )


def test_rejects_shorts() -> None:
    with pytest.raises(HTTPException):
        extract_video_id("https://www.youtube.com/shorts/dQw4w9WgXcQ")
