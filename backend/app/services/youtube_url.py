from urllib.parse import parse_qs, urlparse

from fastapi import HTTPException, status


YOUTUBE_HOSTS = {
    "youtube.com",
    "www.youtube.com",
    "m.youtube.com",
    "youtu.be",
    "youtubekids.com",
    "www.youtubekids.com",
}


def extract_video_id(raw_url: str) -> str:
    parsed = urlparse(raw_url)
    host = parsed.netloc.lower()

    if host not in YOUTUBE_HOSTS:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Only YouTube and YouTube Kids video URLs are supported.",
        )

    if "shorts" in parsed.path:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="YouTube Shorts are intentionally not supported.",
        )

    if host == "youtu.be":
        video_id = parsed.path.strip("/").split("/")[0]
    elif parsed.path == "/watch":
        video_id = parse_qs(parsed.query).get("v", [""])[0]
    elif parsed.path.startswith("/embed/"):
        video_id = parsed.path.split("/embed/", 1)[1].split("/")[0]
    else:
        video_id = ""

    if not _looks_like_video_id(video_id):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Could not find a valid YouTube video id in this URL.",
        )

    return video_id


def _looks_like_video_id(video_id: str) -> bool:
    return len(video_id) == 11 and all(char.isalnum() or char in {"-", "_"} for char in video_id)
