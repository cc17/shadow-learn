from app.services.vocabulary_lookup import _context_collocations, lookup_word


def test_extracts_collocations_from_saved_context() -> None:
    assert "walk through the" in _context_collocations(
        "walk",
        "She would walk through the village every morning.",
    )


def test_lookup_has_curated_collocations_when_network_is_unavailable(monkeypatch) -> None:
    def fail_dictionary(word: str):
        raise ValueError("offline")

    monkeypatch.setattr("app.services.vocabulary_lookup._lookup_dictionary", fail_dictionary)
    monkeypatch.setattr("app.services.vocabulary_lookup._lookup_chinese", lambda word: "")

    result = lookup_word("think", "Think about the answer carefully.")

    assert "think about" in result.collocations
    assert result.word == "think"


def test_translation_survives_missing_dictionary_entry(monkeypatch) -> None:
    monkeypatch.setattr(
        "app.services.vocabulary_lookup._lookup_dictionary",
        lambda word: (_ for _ in ()).throw(ValueError("not found")),
    )
    monkeypatch.setattr("app.services.vocabulary_lookup._lookup_chinese", lambda word: "村庄")

    result = lookup_word("villages")

    assert result.chinese == "村庄"
    assert result.definition == ""
