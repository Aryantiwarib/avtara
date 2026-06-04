from flask_socketio import SocketIO, emit
import numpy as np
from backend.services.stt import transcribe_audio
from backend.services.llm import ask_groq
from backend.services.tts import speak
from backend.utils.streaming import start_session, cancel_session, is_cancelled

socketio = SocketIO(cors_allowed_origins="*")

buffers = {}
silence_counter = {}

@socketio.on("start_voice")
def start_voice(data):
    sid = data["session_id"]
    start_session(sid)
    buffers[sid] = []
    silence_counter[sid] = 0


@socketio.on("audio_chunk")
def receive_audio(data):
    sid = data["session_id"]

    if is_cancelled(sid):
        return

    chunk = data["audio"]
    buffers[sid].extend(chunk)

    chunk_np = np.array(chunk, dtype=np.float32)
    rms = np.sqrt(np.mean(chunk_np**2))

    if rms < 0.01:
        silence_counter[sid] = silence_counter.get(sid, 0) + 1
    else:
        silence_counter[sid] = 0

    # Minimum 1 second (16000 samples) and 0.5s silence (~60 chunks of 128 samples)
    if len(buffers[sid]) > 16000 and silence_counter[sid] > 60:
        samples = np.array(buffers[sid], dtype=np.float32)
        buffers[sid] = []
        silence_counter[sid] = 0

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