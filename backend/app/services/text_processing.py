from collections import Counter
import re

from app.core.config import settings


WORD_RE = re.compile(r"[A-Za-z]+(?:['’][A-Za-z]+)?")
CAPTION_TOKEN_RE = re.compile(r"[A-Za-z]+(?:['’][A-Za-z]+)?|[.,!?;:]")
SENTENCE_END_RE = re.compile(r'[.!?]["\']?\s*$')
SENTENCE_PART_RE = re.compile(r"[^.!?]+[.!?]+|[^.!?]+$")
BRACKETED_SOUND_RE = re.compile(r"[\[(]\s*([A-Za-z ]+?)\s*[\])]")
MUSIC_NOTE_RE = re.compile(r"[♪♫♬]+")

NON_SPEECH_LABELS = {
    "applause",
    "audience laughing",
    "cheering",
    "clapping",
    "foreign",
    "inaudible",
    "laughter",
    "laughing",
    "music",
    "silence",
}

UNFINISHED_ENDINGS = {
    "a",
    "an",
    "and",
    "are",
    "as",
    "at",
    "because",
    "been",
    "being",
    "but",
    "by",
    "can",
    "could",
    "did",
    "do",
    "does",
    "for",
    "from",
    "had",
    "has",
    "have",
    "he",
    "her",
    "his",
    "if",
    "in",
    "into",
    "is",
    "it",
    "its",
    "may",
    "might",
    "my",
    "nor",
    "not",
    "of",
    "on",
    "or",
    "our",
    "she",
    "should",
    "so",
    "than",
    "that",
    "the",
    "their",
    "then",
    "these",
    "they",
    "this",
    "those",
    "through",
    "to",
    "was",
    "we",
    "were",
    "when",
    "where",
    "which",
    "while",
    "who",
    "will",
    "with",
    "would",
    "you",
    "your",
}

CONTRACTION_TAILS = {"d", "ll", "m", "re", "s", "t", "ve"}

STOP_WORDS = {
    "about",
    "after",
    "again",
    "against",
    "because",
    "before",
    "being",
    "between",
    "could",
    "every",
    "first",
    "from",
    "have",
    "into",
    "just",
    "like",
    "more",
    "most",
    "other",
    "over",
    "really",
    "should",
    "some",
    "such",
    "than",
    "that",
    "their",
    "them",
    "then",
    "there",
    "these",
    "they",
    "this",
    "those",
    "through",
    "very",
    "want",
    "what",
    "when",
    "where",
    "which",
    "while",
    "with",
    "would",
    "your",
}


def normalize_to_english_letters(text: str) -> str:
    """Keep English words and useful punctuation for a readable caption."""
    tokens = CAPTION_TOKEN_RE.findall(text)
    output = ""
    for token in tokens:
        if token in ".,!?;:":
            output = output.rstrip() + token
        else:
            output += (" " if output and not output.endswith(" ") else "") + token
    return output.strip()


def remove_non_speech_labels(text: str) -> str:
    """Remove caption sound cues without deleting those words from real speech."""
    stripped = MUSIC_NOTE_RE.sub(" ", text).strip()

    def replace_bracketed(match: re.Match[str]) -> str:
        label = " ".join(match.group(1).lower().split())
        return " " if label in NON_SPEECH_LABELS else match.group(0)

    stripped = BRACKETED_SOUND_RE.sub(replace_bracketed, stripped)
    normalized_label = " ".join(stripped.lower().split())
    if normalized_label in NON_SPEECH_LABELS:
        return ""
    return " ".join(stripped.split())


def _has_unfinished_ending(text: str) -> bool:
    words = WORD_RE.findall(text.lower())
    if not words:
        return True
    last = words[-1].replace("’", "'")
    return last in UNFINISHED_ENDINGS or last in CONTRACTION_TAILS


def _ensure_sentence_end(text: str) -> str:
    stripped = text.strip()
    if not stripped or SENTENCE_END_RE.search(stripped):
        return stripped
    return stripped.rstrip(",;:") + "."


def _split_timed_entry(entry: dict, text: str) -> list[dict]:
    parts = [part.strip() for part in SENTENCE_PART_RE.findall(text) if part.strip()]
    if len(parts) <= 1:
        return [{**entry, "text": text}]

    weights = [max(1, len(WORD_RE.findall(part))) for part in parts]
    total_weight = sum(weights)
    start = float(entry["start"])
    duration = float(entry.get("duration", 0))
    offset = 0.0
    split_entries: list[dict] = []
    for index, (part, weight) in enumerate(zip(parts, weights)):
        part_duration = duration * weight / total_weight
        if index == len(parts) - 1:
            part_duration = max(0, duration - offset)
        split_entries.append({**entry, "text": part, "start": start + offset, "duration": part_duration})
        offset += part_duration
    return split_entries


def merge_caption_entries(entries: list[dict]) -> list[dict]:
    """Merge transcript timing fragments into stable shadowing sentences."""
    merged: list[dict] = []
    group: list[dict] = []

    def flush() -> None:
        if not group:
            return
        text = _ensure_sentence_end(
            " ".join(str(entry.get("text", "")).strip() for entry in group)
        )
        start = float(group[0]["start"])
        last = group[-1]
        end = float(last["start"]) + float(last.get("duration", 0))
        merged.append({"text": text, "start": start, "duration": max(0, end - start)})
        group.clear()

    clean_entries: list[dict] = []
    for entry in entries:
        raw_text = remove_non_speech_labels(str(entry.get("text", "")))
        if raw_text:
            clean_entries.extend(_split_timed_entry(entry, raw_text))

    for entry in clean_entries:
        raw_text = str(entry["text"])
        start = float(entry["start"])
        if group:
            previous = group[-1]
            previous_end = float(previous["start"]) + float(previous.get("duration", 0))
            if start - previous_end > 0.75 and not _has_unfinished_ending(
                str(previous.get("text", ""))
            ):
                flush()

        group.append(entry)
        grouped_text = " ".join(str(item.get("text", "")).strip() for item in group)
        word_count = len(WORD_RE.findall(grouped_text))
        group_start = float(group[0]["start"])
        group_end = start + float(entry.get("duration", 0))

        has_natural_end = bool(SENTENCE_END_RE.search(raw_text))
        safe_length_boundary = (
            word_count >= 28
            and not _has_unfinished_ending(grouped_text)
        )
        absolute_limit = (
            (word_count >= 38 or group_end - group_start >= 20)
            and not _has_unfinished_ending(grouped_text)
        )
        emergency_limit = word_count >= 48

        if has_natural_end or safe_length_boundary or absolute_limit or emergency_limit:
            flush()

    flush()
    return merged


def pick_emphasis_words(texts: list[str]) -> list[str]:
    counter: Counter[str] = Counter()
    for text in texts:
        for word in WORD_RE.findall(text.lower()):
            if len(word) >= 5 and word not in STOP_WORDS:
                counter[word] += 1

    scored = sorted(counter.items(), key=lambda item: (-item[1], -len(item[0]), item[0]))
    return [word for word, _ in scored[: settings.max_emphasis_words]]


def cue_emphasis_words(text: str, global_words: set[str]) -> list[str]:
    seen: list[str] = []
    for word in WORD_RE.findall(text.lower()):
        if word in global_words and word not in seen:
            seen.append(word)
    return seen
