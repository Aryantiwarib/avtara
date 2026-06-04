import numpy as np
import io
import wave
import requests
from backend.config import GROQ_API_KEY

def transcribe_audio(samples):
    if len(samples) < 16000:
        return None, None

    audio = np.array(samples, dtype=np.float32)
    audio = np.clip(audio, -1.0, 1.0)
    audio = (audio * 32767.0).astype(np.int16)

    wav_io = io.BytesIO()
    with wave.open(wav_io, 'wb') as wav_file:
        wav_file.setnchannels(1)
        wav_file.setsampwidth(2)
        wav_file.setframerate(16000)
        wav_file.writeframes(audio.tobytes())
    
    wav_io.seek(0)

    headers = {"Authorization": f"Bearer {GROQ_API_KEY}"}
    files = {"file": ("audio.wav", wav_io, "audio/wav")}
    data = {
        "model": "whisper-large-v3-turbo",
        "response_format": "json"
    }

    try:
        response = requests.post("https://api.groq.com/openai/v1/audio/transcriptions", headers=headers, files=files, data=data, timeout=10)
        if response.status_code == 200:
            result = response.json()
            return result.get("text", "").strip(), result.get("language")
        else:
            print("Groq STT Error:", response.text)
            return None, None
    except Exception as e:
        print("STT Exception:", e)
        return None, None