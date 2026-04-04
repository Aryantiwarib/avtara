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

















# /////////////////////////// 
from flask import Blueprint, request, jsonify
import io
import time
import numpy as np
import soundfile as sf
from faster_whisper import WhisperModel
from backend.services.llm import ask_groq
from backend.config import GROQ_API_KEY, USE_GROQ_STT

voice_bp = Blueprint("voice", __name__)

if USE_GROQ_STT:
    import requests
    STT_BACKEND = "groq"
else:
    model = WhisperModel("small", compute_type="int8")
    STT_BACKEND = "local"

@voice_bp.route("/voice-chat", methods=["POST"])
def voice_chat():
    total_start = time.time()
    try:
        audio_file = request.files.get("audio")
        conversation_id = request.form.get("conversation_id")
        user_lang = request.form.get("lang")  # language selected by user (from frontend)

        if not audio_file:
            return jsonify({"error": "No audio received"}), 400

        audio_bytes = audio_file.read()
        audio, sr = sf.read(io.BytesIO(audio_bytes))
        if audio.ndim > 1:
            audio = audio[:, 0]

        # Normalise RMS
        target_rms = 0.1
        current_rms = np.sqrt(np.mean(audio**2))
        if current_rms > 0:
            audio = audio * (target_rms / current_rms)
        audio = np.clip(audio, -1, 1)

        # Transcribe with language forcing
        if STT_BACKEND == "groq":
            files = {'file': ('audio.wav', audio_bytes, 'audio/wav')}
            data = {
                "model": "whisper-large-v3",
                "response_format": "verbose_json"
            }
            # Force language if user selected a valid one
            if user_lang and user_lang in ["en", "hi"]:
                data["language"] = user_lang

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
            # Local Whisper: force language if provided
            transcribe_kwargs = {}
            if user_lang and user_lang in ["en", "hi"]:
                transcribe_kwargs["language"] = user_lang
            segments, info = model.transcribe(audio, **transcribe_kwargs)
            user_text = " ".join(seg.text for seg in segments).strip()
            detected_lang = info.language if info else None

        # Override detected language with user's selected language (if any)
        if user_lang:
            detected_lang = user_lang

        if not user_text:
            return jsonify({
                "user": "",
                "assistant": "I couldn't hear you clearly. Please speak again."
            })

        # Get assistant reply – pass forced language
        reply = ask_groq(conversation_id, user_text, detected_lang)
        return jsonify({
            "user": user_text,
            "assistant": reply,
            "language": detected_lang or "en"
        })

    except Exception as e:
        print("VOICE API ERROR:", e)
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