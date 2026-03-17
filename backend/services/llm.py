# import requests
# from backend.config import GROQ_API_KEY
# from ..agents.prompt import SYSTEM_PROMPT
# from ..agents.memory import get_recent_token_aware, save_message

# URL = "https://api.groq.com/openai/v1/chat/completions"

# def ask_groq(conversation_id, user_text, detected_lang=None):
#     history = get_recent_token_aware(conversation_id)

#     messages = [{"role": "system", "content": SYSTEM_PROMPT}]

#     # Add language hint if available
#     if detected_lang:
#         messages.append({
#             "role": "system",
#             "content": f"The user is speaking in {detected_lang}. Please respond in that same language with correct grammar and natural phrasing."
#         })

#     messages.extend(history)
#     messages.append({"role": "user", "content": user_text})

#     payload = {
#         "model": "llama-3.1-8b-instant",
#         "messages": messages
#     }

#     headers = {
#         "Authorization": f"Bearer {GROQ_API_KEY}",
#         "Content-Type": "application/json"
#     }

#     r = requests.post(URL, headers=headers, json=payload, timeout=15)
#     reply = r.json()["choices"][0]["message"]["content"]

#     save_message(conversation_id, "user", user_text)
#     save_message(conversation_id, "assistant", reply)

#     return reply



import requests
import time
from backend.config import GROQ_API_KEY
from ..agents.prompt import SYSTEM_PROMPT
from ..agents.memory import get_recent_messages, save_message

URL = "https://api.groq.com/openai/v1/chat/completions"
MODEL = "llama-3.1-8b-instant"  # fastest

def ask_groq(conversation_id, user_text, detected_lang=None):
    t0 = time.time()

    history = get_recent_messages(conversation_id, limit=3)
    t1 = time.time()
    print(f"History fetch: {t1 - t0:.2f}s (got {len(history)} messages)")

    messages = [{"role": "system", "content": SYSTEM_PROMPT}]
    if detected_lang:
        messages.append({
            "role": "system",
            "content": f"The user is speaking in {detected_lang}. Respond in that language."
        })
    messages.extend(history)
    messages.append({"role": "user", "content": user_text})

    payload = {
        "model": MODEL,
        "messages": messages
    }

    headers = {
        "Authorization": f"Bearer {GROQ_API_KEY}",
        "Content-Type": "application/json"
    }

    t2 = time.time()
    r = requests.post(URL, headers=headers, json=payload, timeout=10)
    t3 = time.time()
    print(f"Groq API call: {t3 - t2:.2f}s")

    reply = r.json()["choices"][0]["message"]["content"]

    # Always save (interrupted interactions will still be stored)
    save_message(conversation_id, "user", user_text)
    save_message(conversation_id, "assistant", reply)

    t4 = time.time()
    print(f"Save to DB: {t4 - t3:.2f}s")
    return reply