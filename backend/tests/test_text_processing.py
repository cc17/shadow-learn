import pytest

from app.services.text_processing import (
    merge_caption_entries,
    normalize_to_english_letters,
    remove_non_speech_labels,
)


def test_merges_timed_fragments_until_sentence_end() -> None:
    entries = [
        {"text": "The best way to learn", "start": 0.0, "duration": 1.8},
        {"text": "is to speak out loud.", "start": 1.8, "duration": 1.7},
        {"text": "Then listen again.", "start": 3.7, "duration": 1.4},
    ]

    merged = merge_caption_entries(entries)

    assert [entry["text"] for entry in merged] == [
        "The best way to learn is to speak out loud.",
        "Then listen again.",
    ]
    assert merged[0]["start"] == 0
    assert merged[0]["duration"] == pytest.approx(3.5)
    assert merged[1]["start"] == pytest.approx(3.7)
    assert merged[1]["duration"] == pytest.approx(1.4)


def test_splits_unpunctuated_captions_at_a_real_pause() -> None:
    entries = [
        {"text": "this is one complete thought", "start": 0.0, "duration": 2.0},
        {"text": "and this starts later", "start": 4.0, "duration": 1.5},
    ]

    merged = merge_caption_entries(entries)

    assert [entry["text"] for entry in merged] == [
        "this is one complete thought.",
        "and this starts later.",
    ]


def test_does_not_cut_a_long_stream_after_a_preposition() -> None:
    words = (
        "they were called ministers in order to study the Bible in "
        "the language that ordinary people could understand and use every day"
    ).split()
    entries = [
        {"text": word, "start": index * 0.35, "duration": 0.35}
        for index, word in enumerate(words)
    ]

    merged = merge_caption_entries(entries)

    assert len(merged) == 1
    assert "Bible in the language" in merged[0]["text"]
    assert not merged[0]["text"].endswith("Bible in")


def test_does_not_cut_between_contraction_fragments() -> None:
    prefix = " ".join(f"word{index}" for index in range(30))
    entries = [
        {"text": word, "start": index * 0.3, "duration": 0.3}
        for index, word in enumerate(f"{prefix} you re still learning".split())
    ]

    merged = merge_caption_entries(entries)

    assert len(merged) == 2
    assert all(not entry["text"].rstrip(".!?").endswith(" re") for entry in merged)
    assert "you re still learning" in " ".join(entry["text"] for entry in merged)


def test_preserves_apostrophes_in_normalized_captions() -> None:
    assert normalize_to_english_letters("You're learning, aren't you?") == (
        "You're learning, aren't you?"
    )


def test_removes_standalone_music_from_spoken_captions() -> None:
    entries = [
        {"text": "she often walked through the village", "start": 0.0, "duration": 2.0},
        {"text": "Music", "start": 2.0, "duration": 0.4},
        {"text": "she sang songs with children", "start": 2.4, "duration": 2.0},
    ]

    merged = merge_caption_entries(entries)

    assert "Music" not in " ".join(entry["text"] for entry in merged)
    assert "village she sang" in " ".join(entry["text"] for entry in merged)


@pytest.mark.parametrize(
    ("raw", "expected"),
    [
        ("[Music]", ""),
        ("(applause)", ""),
        ("♪ music ♪", ""),
        ("[Laughter] Welcome back", "Welcome back"),
        ("I love music education", "I love music education"),
    ],
)
def test_removes_only_non_speech_labels(raw: str, expected: str) -> None:
    assert remove_non_speech_labels(raw) == expected


def test_splits_multiple_sentences_inside_one_timed_caption() -> None:
    entries = [
        {
            "text": "She walked through the village. She sang songs with children!",
            "start": 10.0,
            "duration": 6.0,
        }
    ]

    merged = merge_caption_entries(entries)

    assert [entry["text"] for entry in merged] == [
        "She walked through the village.",
        "She sang songs with children!",
    ]
    assert sum(entry["duration"] for entry in merged) == pytest.approx(6.0)


def test_adds_a_period_to_unpunctuated_shadowing_cues() -> None:
    entries = [
        {"text": "this is one complete thought", "start": 0.0, "duration": 2.0},
        {"text": "and this starts later", "start": 4.0, "duration": 1.5},
    ]

    merged = merge_caption_entries(entries)

    assert [entry["text"] for entry in merged] == [
        "this is one complete thought.",
        "and this starts later.",
    ]
