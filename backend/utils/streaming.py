import threading

active_sessions = {}

def start_session(session_id):
    active_sessions[session_id] = {"cancel": False}

def cancel_session(session_id):
    if session_id in active_sessions:
        active_sessions[session_id]["cancel"] = True

def is_cancelled(session_id):
    return active_sessions.get(session_id, {}).get("cancel", False)
