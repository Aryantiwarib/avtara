import requests
from backend.config import GROQ_API_KEY
from ..agents.prompt import SYSTEM_PROMPT
from ..agents.memory import get_recent_token_aware, save_message

URL = "https://api.groq.com/openai/v1/chat/completions"

def ask_groq(conversation_id, user_text, detected_lang=None):
    history = get_recent_token_aware(conversation_id)

    messages = [{"role": "system", "content": SYSTEM_PROMPT}]

    # Add language hint if available
    if detected_lang:
        messages.append({
            "role": "system",
            "content": f"The user is speaking in {detected_lang}. Please respond in that same language with correct grammar and natural phrasing."
        })

    messages.extend(history)
    messages.append({"role": "user", "content": user_text})

    payload = {
        "model": "llama-3.1-8b-instant",
        "messages": messages
    }

    headers = {
        "Authorization": f"Bearer {GROQ_API_KEY}",
        "Content-Type": "application/json"
    }

    r = requests.post(URL, headers=headers, json=payload, timeout=15)
    reply = r.json()["choices"][0]["message"]["content"]

    save_message(conversation_id, "user", user_text)
    save_message(conversation_id, "assistant", reply)

    return reply