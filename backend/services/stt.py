import numpy as np
from faster_whisper import WhisperModel

model = WhisperModel("small", compute_type="int8")


def transcribe_audio(samples):
    audio = np.array(samples, dtype="float32")

    if len(audio) < 16000:
        return None, None

    segments, info = model.transcribe(audio)  # ✅ auto detect language

    text = " ".join(seg.text for seg in segments).strip()
    lang = info.language if info else None

    return text, lang