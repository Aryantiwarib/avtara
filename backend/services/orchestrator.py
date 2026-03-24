from backend.services.stt import transcribe_audio
from backend.services.llm import ask_groq
from backend.services.tts import speak


def process_voice(conversation_id, audio_samples):
    user_text, lang = transcribe_audio(audio_samples)

    if not user_text:
        return None

    reply = ask_groq(conversation_id, user_text, lang)
    speak(reply)

    return {
        "user": user_text,
        "assistant": reply
    }