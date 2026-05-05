# # from email.mime import audio

# # from flask import Blueprint, request, jsonify
# # import os
# # import uuid
# # import soundfile as sf
# # import numpy as np
# # from faster_whisper import WhisperModel
# # from backend.services.llm import ask_groq
# # import time
# # from scipy import signal
# # voice_bp = Blueprint("voice", __name__)

# # # model = WhisperModel("medium", compute_type="int8")
# # model = WhisperModel("small", compute_type="int8")   # or "tiny"

# # TEMP_DIR = "backend/temp_audio"
# # os.makedirs(TEMP_DIR, exist_ok=True)


# # @voice_bp.route("/voice-chat", methods=["POST"])
# # def voice_chat():
# #     try:
# #         audio_file = request.files.get("audio")
# #         conversation_id = request.form.get("conversation_id")

# #         if not audio_file:
# #             return jsonify({"error": "No audio received"}), 400

# #         path = os.path.join(TEMP_DIR, f"{uuid.uuid4()}.wav")
# #         audio_file.save(path)

# #         audio, sr = sf.read(path)
# #         os.remove(path)

# #         if audio.ndim > 1:
# #             audio = audio[:, 0]

# #         sos = signal.butter(10, 80, 'hp', fs=sr, output='sos')
# #         audio = signal.sosfilt(sos, audio)

# #         # Normalise to target RMS
# #         target_rms = 0.1
# #         current_rms = np.sqrt(np.mean(audio**2))
# #         if current_rms > 0:
# #             audio = audio * (target_rms / current_rms)
# #         audio = np.clip(audio, -1, 1)

# #         # Transcribe
# #         segments, info = model.transcribe(audio)
# #         detected_lang = info.language
# #         user_text = " ".join(seg.text for seg in segments).strip()

# #         if not user_text:
# #             return jsonify({
# #                 "user": "",
# #                 "assistant": "I couldn't hear you clearly. Please speak again."
# #             })

# #         reply = ask_groq(conversation_id, user_text, detected_lang)
# #         return jsonify({"user": user_text, "assistant": reply})
# #     except Exception as e:
# #         print("VOICE API ERROR:", e)
# #         return jsonify({"error": str(e)}), 500





# from flask import Blueprint, request, jsonify
# import os
# import uuid
# import time
# import numpy as np
# import soundfile as sf
# from scipy import signal
# from faster_whisper import WhisperModel
# from backend.services.llm import ask_groq

# voice_bp = Blueprint("voice", __name__)

# # Use a larger model for better multilingual accuracy
# model = WhisperModel("small", compute_type="int8")   # or "medium" if CPU is strong

# TEMP_DIR = "backend/temp_audio"
# os.makedirs(TEMP_DIR, exist_ok=True)

# @voice_bp.route("/voice-chat", methods=["POST"])
# def voice_chat():
#     try:
#         # 1. Get audio file and conversation ID
#         audio_file = request.files.get("audio")
#         conversation_id = request.form.get("conversation_id")

#         if not audio_file:
#             return jsonify({"error": "No audio received"}), 400

#         # 2. Save temporarily
#         path = os.path.join(TEMP_DIR, f"{uuid.uuid4()}.wav")
#         audio_file.save(path)

#         # 3. Read audio
#         audio, sr = sf.read(path)
#         os.remove(path)  # clean up immediately

#         # 4. Convert to mono if needed
#         if audio.ndim > 1:
#             audio = audio[:, 0]

#         # 5. Apply high‑pass filter (80 Hz) to remove rumble
#         sos = signal.butter(10, 80, 'hp', fs=sr, output='sos')
#         audio = signal.sosfilt(sos, audio)

#         # 6. Normalise RMS to a target level (improves consistency)
#         target_rms = 0.1
#         current_rms = np.sqrt(np.mean(audio**2))
#         if current_rms > 0:
#             audio = audio * (target_rms / current_rms)
#         audio = np.clip(audio, -1, 1)   # prevent clipping

#         # 7. Transcribe with Whisper
#         t1 = time.time()
#         segments, info = model.transcribe(audio)
#         t2 = time.time()
#         detected_lang = info.language if info else None
#         print(f"Transcription took {t2-t1:.2f}s, language: {detected_lang}")

#         user_text = " ".join(seg.text for seg in segments).strip()
#         print("Transcribed text:", user_text)

#         # 8. Handle empty transcription
#         if not user_text:
#             return jsonify({
#                 "user": "",
#                 "assistant": "I couldn't hear you clearly. Please speak again."
#             })

#         # 9. Get assistant reply (pass detected language)
#         reply = ask_groq(conversation_id, user_text, detected_lang)

#         # 10. Return both texts
#         return jsonify({
#             "user": user_text,
#             "assistant": reply
#         })

#     except Exception as e:
#         print("VOICE API ERROR:", e)
#         return jsonify({"error": str(e)}), 500















# backend/routes/voice.py
from flask import Blueprint, Response, request, jsonify, stream_with_context
import io
import time
import json
import numpy as np
import soundfile as sf
import re
from backend.services.llm import ask_groq, ask_groq_stream
from backend.config import GROQ_API_KEY, USE_GROQ_STT

voice_bp = Blueprint("voice", __name__)

if USE_GROQ_STT:
    import requests
    STT_BACKEND = "groq"
else:
    from faster_whisper import WhisperModel
    model = WhisperModel("small", compute_type="int8")
    STT_BACKEND = "local"

# Common non‑speech/filler words (lowercase, without punctuation)
NON_SPEECH_WORDS = {
    "thank you", "thanks", "hmm", "uh", "um", "ah", "oh", "ok", "okay",
    "yeah", "yes", "no", "mhm", "uh-huh", "huh", "mm", "mmm", "hmmm",
    "aah", "ooh", "hey", "hi", "hello", "well", "so", "like", "you know",
    "thank", "you", "welcome"
}

def is_likely_speech(text: str) -> bool:
    """Return False if text is likely just a noise or filler word."""
    if not text:
        return False
    # Remove punctuation and extra spaces, convert to lower
    cleaned = re.sub(r'[^\w\s]', '', text).lower().strip()
    if len(cleaned) < 3:
        return False
    # Check if the cleaned text is exactly a filler word
    if cleaned in NON_SPEECH_WORDS:
        return False
    # Also check if the original text (with punctuation) matches any filler
    if text.lower().strip() in NON_SPEECH_WORDS:
        return False
    # Single common interjections
    if cleaned in ["ah", "eh", "hmm", "uh", "um", "oh"]:
        return False
    return True

# ---------- Non‑streaming endpoint (original) ----------
@voice_bp.route("/voice-chat", methods=["POST"])
def voice_chat():
    try:
        audio_file = request.files.get("audio")
        conversation_id = request.form.get("conversation_id")
        user_lang = request.form.get("lang", "en")

        if not audio_file:
            return jsonify({"error": "No audio received"}), 400

        audio_bytes = audio_file.read()
        audio, sr = sf.read(io.BytesIO(audio_bytes))
        if audio.ndim > 1:
            audio = audio[:, 0]

        target_rms = 0.2
        current_rms = np.sqrt(np.mean(audio**2))
        if current_rms > 0:
            audio = audio * (target_rms / current_rms)
        audio = np.clip(audio * 2, -1, 1)

        if len(audio) < 8000:
            return jsonify({"user": "", "assistant": "", "language": user_lang})

        if STT_BACKEND == "groq":
            files = {'file': ('audio.wav', audio_bytes, 'audio/wav')}
            data = {
                "model": "whisper-large-v3",
                "response_format": "verbose_json",
                "language": user_lang
            }
            resp = requests.post(
                "https://api.groq.com/openai/v1/audio/transcriptions",
                headers={"Authorization": f"Bearer {GROQ_API_KEY}"},
                files=files,
                data=data
            )
            if resp.status_code != 200:
                raise Exception(f"Groq STT error: {resp.text}")
            result = resp.json()
            user_text = result["text"].strip()
            detected_lang = result.get("language")
        else:
            transcribe_kwargs = {"language": user_lang} if user_lang in ["en", "hi"] else {}
            segments, info = model.transcribe(audio, **transcribe_kwargs)
            user_text = " ".join(seg.text for seg in segments).strip()
            detected_lang = info.language if info else None

        if user_lang:
            detected_lang = user_lang

        # Reject non‑speech transcriptions
        if not user_text or not is_likely_speech(user_text):
            return jsonify({"user": "", "assistant": "", "language": detected_lang})

        reply = ask_groq(conversation_id, user_text, detected_lang)
        return jsonify({
            "user": user_text,
            "assistant": reply,
            "language": detected_lang or "en"
        })

    except Exception as e:
        print("VOICE API ERROR:", e)
        return jsonify({"error": str(e)}), 500

# ---------- Streaming endpoint ----------
@voice_bp.route("/voice-chat-stream", methods=["POST"])
def voice_chat_stream():
    try:
        audio_file = request.files.get("audio")
        conversation_id = request.form.get("conversation_id")
        user_lang = request.form.get("lang", "en")

        if not audio_file:
            return jsonify({"error": "No audio received"}), 400

        audio_bytes = audio_file.read()
        audio, sr = sf.read(io.BytesIO(audio_bytes))
        if audio.ndim > 1:
            audio = audio[:, 0]

        target_rms = 0.2
        current_rms = np.sqrt(np.mean(audio**2))
        if current_rms > 0:
            audio = audio * (target_rms / current_rms)
        audio = np.clip(audio * 2, -1, 1)

        if len(audio) < 8000:
            return jsonify({"user": "", "assistant": "", "language": user_lang})

        if STT_BACKEND == "groq":
            files = {'file': ('audio.wav', audio_bytes, 'audio/wav')}
            data = {
                "model": "whisper-large-v3",
                "response_format": "verbose_json",
                "language": user_lang
            }
            resp = requests.post(
                "https://api.groq.com/openai/v1/audio/transcriptions",
                headers={"Authorization": f"Bearer {GROQ_API_KEY}"},
                files=files,
                data=data
            )
            if resp.status_code != 200:
                raise Exception(f"Groq STT error: {resp.text}")
            result = resp.json()
            user_text = result["text"].strip()
            detected_lang = result.get("language")
        else:
            transcribe_kwargs = {"language": user_lang} if user_lang in ["en", "hi"] else {}
            segments, info = model.transcribe(audio, **transcribe_kwargs)
            user_text = " ".join(seg.text for seg in segments).strip()
            detected_lang = info.language if info else None

        if user_lang:
            detected_lang = user_lang

        if not user_text or not is_likely_speech(user_text):
            return jsonify({"user": "", "assistant": "", "language": detected_lang})

        def generate():
            yield f"data: {json.dumps({'type': 'user', 'text': user_text})}\n\n"
            full_reply = ""
            for token in ask_groq_stream(conversation_id, user_text, detected_lang):
                full_reply += token
                yield f"data: {json.dumps({'type': 'token', 'text': token})}\n\n"
            yield f"data: {json.dumps({'type': 'done', 'full_reply': full_reply})}\n\n"

        return Response(stream_with_context(generate()), mimetype="text/event-stream")

    except Exception as e:
        print("STREAM VOICE ERROR:", e)
        return jsonify({"error": str(e)}), 500

@voice_bp.route("/set_project_root", methods=["POST"])
def set_project_root():
    data = request.json
    path = data.get("path")
    if not path:
        return jsonify({"error": "Missing 'path' parameter"}), 400
    from backend.services.vscode_automation import set_project_root as set_root
    result = set_root(path)
    return jsonify({"message": result})