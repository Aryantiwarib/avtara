# backend/state/mode_state.py

_mode_store = {}

def get_mode(conversation_id: str) -> str:
    return _mode_store.get(conversation_id, "friend")

def set_mode(conversation_id: str, mode: str) -> None:
    if mode in ("friend", "boss"):
        _mode_store[conversation_id] = mode