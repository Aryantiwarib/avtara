import sounddevice as sd
import numpy as np
from scipy.io.wavfile import write
from faster_whisper import WhisperModel
import pyttsx3
from backend.services.llm import ask_groq

SAMPLE_RATE = 16000

print("🎤 Speak for 3 seconds...")

audio = sd.rec(int(3 * SAMPLE_RATE), samplerate=SAMPLE_RATE, channels=1)
sd.wait()

audio = audio.flatten()

model = WhisperModel("base", compute_type="int8")

segments, _ = model.transcribe(audio)
text = " ".join(seg.text for seg in segments)

print("🧑 You:", text)

reply = ask_groq("test1", text)
print("🤖 AI:", reply)

engine = pyttsx3.init()
engine.say(reply)
engine.runAndWait()
engine.stop()
