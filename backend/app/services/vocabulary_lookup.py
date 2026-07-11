from functools import lru_cache
import re
from urllib.parse import quote

import httpx

from app.domain.models import VocabularyLookupResponse


CURATED_COLLOCATIONS = {
    "think": ["think about", "think of", "think carefully"],
    "learn": ["learn from", "learn about", "learn how to"],
    "speak": ["speak English", "speak clearly", "speak with confidence"],
    "study": ["study hard", "study for an exam", "study abroad"],
    "music": ["listen to music", "play music", "background music"],
    "children": ["young children", "children's books", "children learn"],
    "village": ["small village", "village life", "walk through the village"],
    "important": ["very important", "important to remember", "play an important role"],
}

WORD_RE = re.compile(r"[A-Za-z]+(?:'[A-Za-z]+)?")


def _context_collocations(word: str, context: str) -> list[str]:
    tokens = WORD_RE.findall(context.lower())
    results: list[str] = []
    for index, token in enumerate(tokens):
        if token != word:
            continue
        for start, end in ((index - 1, index + 2), (index, index + 3), (index - 2, index + 1)):
            phrase = " ".join(tokens[max(0, start):min(len(tokens), end)])
            if len(phrase.split()) >= 2 and phrase not in results:
                results.append(phrase)
    return results[:2]


def _translate(text: str, client: httpx.Client) -> str:
    if not text:
        return ""
    response = client.get(
        "https://api.mymemory.translated.net/get",
        params={"q": text[:450], "langpair": "en|zh-CN"},
    )
    response.raise_for_status()
    return str(response.json().get("responseData", {}).get("translatedText", "")).strip()


@lru_cache(maxsize=512)
def _lookup_dictionary(word: str) -> tuple[str, str, str, str]:
    with httpx.Client(timeout=5.0, follow_redirects=True) as client:
        response = client.get(f"https://api.dictionaryapi.dev/api/v2/entries/en/{quote(word)}")
        response.raise_for_status()
        entry = response.json()[0]
        meaning = next(
            (
                item
                for item in entry.get("meanings", [])
                if item.get("definitions")
            ),
            {},
        )
        definition_item = (meaning.get("definitions") or [{}])[0]
        definition = str(definition_item.get("definition", "")).strip()
        example = str(definition_item.get("example", "")).strip()
        phonetic = str(entry.get("phonetic", "")).strip()
        part_of_speech = str(meaning.get("partOfSpeech", "")).strip()
        return phonetic, part_of_speech, definition, example


@lru_cache(maxsize=512)
def _lookup_chinese(word: str) -> str:
    with httpx.Client(timeout=5.0, follow_redirects=True) as client:
        return _translate(word, client)


def lookup_word(word: str, context: str = "") -> VocabularyLookupResponse:
    normalized = "".join(WORD_RE.findall(word.lower()))
    curated = CURATED_COLLOCATIONS.get(normalized, [])
    collocations = curated or _context_collocations(normalized, context)
    collocations = list(dict.fromkeys(collocations))[:4]

    try:
        phonetic, part_of_speech, definition, example = _lookup_dictionary(normalized)
    except (httpx.HTTPError, IndexError, KeyError, TypeError, ValueError):
        phonetic = part_of_speech = definition = example = ""

    try:
        chinese = _lookup_chinese(normalized)
    except (httpx.HTTPError, IndexError, KeyError, TypeError, ValueError):
        chinese = ""

    return VocabularyLookupResponse(
        word=normalized,
        phonetic=phonetic,
        part_of_speech=part_of_speech,
        chinese=chinese,
        definition=definition,
        example=example,
        collocations=collocations,
    )
