from email.mime import audio

from flask import Blueprint, request, jsonify
import os
import uuid
import soundfile as sf
import numpy as np
from faster_whisper import WhisperModel
from backend.services.llm import ask_groq
import time
from scipy import signal
voice_bp = Blueprint("voice", __name__)

# model = WhisperModel("medium", compute_type="int8")
model = WhisperModel("small", compute_type="int8")   # or "tiny"

TEMP_DIR = "backend/temp_audio"
os.makedirs(TEMP_DIR, exist_ok=True)


@voice_bp.route("/voice-chat", methods=["POST"])
def voice_chat():
    try:
        audio_file = request.files.get("audio")
        conversation_id = request.form.get("conversation_id")

        if not audio_file:
            return jsonify({"error": "No audio received"}), 400

        path = os.path.join(TEMP_DIR, f"{uuid.uuid4()}.wav")
        audio_file.save(path)

        audio, sr = sf.read(path)
        os.remove(path)

        if audio.ndim > 1:
            audio = audio[:, 0]

        sos = signal.butter(10, 80, 'hp', fs=sr, output='sos')
        audio = signal.sosfilt(sos, audio)

        # Normalise to target RMS
        target_rms = 0.1
        current_rms = np.sqrt(np.mean(audio**2))
        if current_rms > 0:
            audio = audio * (target_rms / current_rms)
        audio = np.clip(audio, -1, 1)

        # Transcribe
        segments, info = model.transcribe(audio)
        detected_lang = info.language
        user_text = " ".join(seg.text for seg in segments).strip()

        if not user_text:
            return jsonify({
                "user": "",
                "assistant": "I couldn't hear you clearly. Please speak again."
            })

        reply = ask_groq(conversation_id, user_text, detected_lang)
        return jsonify({"user": user_text, "assistant": reply})
    except Exception as e:
        print("VOICE API ERROR:", e)
        return jsonify({"error": str(e)}), 500
