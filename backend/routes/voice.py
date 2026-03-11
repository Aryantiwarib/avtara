# from email.mime import audio

# from flask import Blueprint, request, jsonify
# import os
# import uuid
# import soundfile as sf
# import numpy as np
# from faster_whisper import WhisperModel
# from backend.services.llm import ask_groq
# import time
# from scipy import signal
# voice_bp = Blueprint("voice", __name__)

# # model = WhisperModel("medium", compute_type="int8")
# model = WhisperModel("small", compute_type="int8")   # or "tiny"

# TEMP_DIR = "backend/temp_audio"
# os.makedirs(TEMP_DIR, exist_ok=True)


# @voice_bp.route("/voice-chat", methods=["POST"])
# def voice_chat():
#     try:
#         audio_file = request.files.get("audio")
#         conversation_id = request.form.get("conversation_id")

#         if not audio_file:
#             return jsonify({"error": "No audio received"}), 400

#         path = os.path.join(TEMP_DIR, f"{uuid.uuid4()}.wav")
#         audio_file.save(path)

#         audio, sr = sf.read(path)
#         os.remove(path)

#         if audio.ndim > 1:
#             audio = audio[:, 0]

#         sos = signal.butter(10, 80, 'hp', fs=sr, output='sos')
#         audio = signal.sosfilt(sos, audio)

#         # Normalise to target RMS
#         target_rms = 0.1
#         current_rms = np.sqrt(np.mean(audio**2))
#         if current_rms > 0:
#             audio = audio * (target_rms / current_rms)
#         audio = np.clip(audio, -1, 1)

#         # Transcribe
#         segments, info = model.transcribe(audio)
#         detected_lang = info.language
#         user_text = " ".join(seg.text for seg in segments).strip()

#         if not user_text:
#             return jsonify({
#                 "user": "",
#                 "assistant": "I couldn't hear you clearly. Please speak again."
#             })

#         reply = ask_groq(conversation_id, user_text, detected_lang)
#         return jsonify({"user": user_text, "assistant": reply})
#     except Exception as e:
#         print("VOICE API ERROR:", e)
#         return jsonify({"error": str(e)}), 500





from flask import Blueprint, request, jsonify
import os
import uuid
import time
import numpy as np
import soundfile as sf
from scipy import signal
from faster_whisper import WhisperModel
from backend.services.llm import ask_groq

voice_bp = Blueprint("voice", __name__)

# Use a larger model for better multilingual accuracy
model = WhisperModel("small", compute_type="int8")   # or "medium" if CPU is strong

TEMP_DIR = "backend/temp_audio"
os.makedirs(TEMP_DIR, exist_ok=True)

@voice_bp.route("/voice-chat", methods=["POST"])
def voice_chat():
    try:
        # 1. Get audio file and conversation ID
        audio_file = request.files.get("audio")
        conversation_id = request.form.get("conversation_id")

        if not audio_file:
            return jsonify({"error": "No audio received"}), 400

        # 2. Save temporarily
        path = os.path.join(TEMP_DIR, f"{uuid.uuid4()}.wav")
        audio_file.save(path)

        # 3. Read audio
        audio, sr = sf.read(path)
        os.remove(path)  # clean up immediately

        # 4. Convert to mono if needed
        if audio.ndim > 1:
            audio = audio[:, 0]

        # 5. Apply high‑pass filter (80 Hz) to remove rumble
        sos = signal.butter(10, 80, 'hp', fs=sr, output='sos')
        audio = signal.sosfilt(sos, audio)

        # 6. Normalise RMS to a target level (improves consistency)
        target_rms = 0.1
        current_rms = np.sqrt(np.mean(audio**2))
        if current_rms > 0:
            audio = audio * (target_rms / current_rms)
        audio = np.clip(audio, -1, 1)   # prevent clipping

        # 7. Transcribe with Whisper
        t1 = time.time()
        segments, info = model.transcribe(audio)
        t2 = time.time()
        detected_lang = info.language if info else None
        print(f"Transcription took {t2-t1:.2f}s, language: {detected_lang}")

        user_text = " ".join(seg.text for seg in segments).strip()
        print("Transcribed text:", user_text)

        # 8. Handle empty transcription
        if not user_text:
            return jsonify({
                "user": "",
                "assistant": "I couldn't hear you clearly. Please speak again."
            })

        # 9. Get assistant reply (pass detected language)
        reply = ask_groq(conversation_id, user_text, detected_lang)

        # 10. Return both texts
        return jsonify({
            "user": user_text,
            "assistant": reply
        })

    except Exception as e:
        print("VOICE API ERROR:", e)
        return jsonify({"error": str(e)}), 500