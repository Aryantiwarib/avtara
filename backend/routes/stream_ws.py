from flask_socketio import SocketIO, emit
import numpy as np
from backend.services.stt import transcribe_audio
from backend.services.llm import ask_groq
from backend.services.tts import speak
from backend.utils.streaming import start_session, cancel_session, is_cancelled

socketio = SocketIO(cors_allowed_origins="*")

buffers = {}

@socketio.on("start_voice")
def start_voice(data):
    sid = data["session_id"]
    start_session(sid)
    buffers[sid] = []


@socketio.on("audio_chunk")
def receive_audio(data):
    sid = data["session_id"]

    if is_cancelled(sid):
        return

    buffers[sid].extend(data["audio"])

    if len(buffers[sid]) < 16000:
        return

    samples = np.array(buffers[sid], dtype=np.float32)
    buffers[sid] = []

    text, lang = transcribe_audio(samples)

    if not text:
        return

    emit("user_text", text)

    reply = ask_groq(sid, text, lang)

    if is_cancelled(sid):
        return

    emit("assistant_text", reply)
    speak(reply)


@socketio.on("interrupt")
def interrupt(data):
    cancel_session(data["session_id"])