import json
from pathlib import Path
from tempfile import NamedTemporaryFile

from app.domain.models import LibraryState, UserState, VocabularyState

STATE_PATH = Path("data/user-state.json")


def read_user_state() -> UserState:
    if not STATE_PATH.exists():
        return UserState()
    try:
        return UserState.model_validate_json(STATE_PATH.read_text(encoding="utf-8"))
    except (json.JSONDecodeError, ValueError):
        return UserState()


def write_user_state(state: UserState) -> UserState:
    STATE_PATH.parent.mkdir(parents=True, exist_ok=True)
    payload = state.model_dump_json(indent=2)
    with NamedTemporaryFile("w", encoding="utf-8", dir=STATE_PATH.parent, delete=False) as file:
        file.write(payload)
        temp_path = Path(file.name)
    temp_path.replace(STATE_PATH)
    return state


def write_vocabulary_state(vocabulary: VocabularyState) -> UserState:
    state = read_user_state()
    state.vocabulary = vocabulary
    return write_user_state(state)


def write_library_state(library: LibraryState) -> UserState:
    state = read_user_state()
    state.library = library
    return write_user_state(state)
