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
import json
import re
from backend.config import GROQ_API_KEY
from ..agents.prompt import SYSTEM_PROMPT
from ..agents.memory import (
    get_recent_messages,
    get_full_conversation,
    save_message
)
from backend.db.mongo import chat_collection
from backend.services.system_control import (
    increase_volume, decrease_volume, set_volume, mute, unmute,
    increase_brightness, decrease_brightness, set_brightness,
    toggle_wifi, turn_wifi_on, turn_wifi_off,
    turn_bluetooth_on, turn_bluetooth_off, toggle_bluetooth, open_bluetooth_settings,
    localize_response, open_wifi_settings
)

URL = "https://api.groq.com/openai/v1/chat/completions"
MODEL = "llama-3.1-8b-instant"
MAX_MESSAGES = 100

# ---------- Fast keyword command detection ----------
def detect_command_by_keyword(text):
    """Return (intent, action, value) or None if no match."""
    lower = text.lower()

    # Volume
    if "unmute" in lower or "sound on" in lower or "अनम्यूट" in lower:
        return ("volume", "unmute", None)
    if "mute" in lower or "sound off" in lower or "म्यूट" in lower:
        return ("volume", "mute", None)
    if "increase volume" in lower or "volume up" in lower or "वॉल्यूम बढ़ाओ" in lower:
        return ("volume", "increase", None)
    if "decrease volume" in lower or "volume down" in lower or "वॉल्यूम कम करो" in lower:
        return ("volume", "decrease", None)
    vol_match = re.search(r'(?:set|change) volume (?:to\s)?(\d+)', lower) or re.search(r'volume (\d+)', lower)
    if vol_match:
        return ("volume", "set", int(vol_match.group(1)))

    # Brightness
    if "increase brightness" in lower or "brightness up" in lower or "चमक बढ़ाओ" in lower:
        return ("brightness", "increase", None)
    if "decrease brightness" in lower or "brightness down" in lower or "चमक कम करो" in lower:
        return ("brightness", "decrease", None)
    if "full brightness" in lower or "maximum brightness" in lower:
        return ("brightness", "set", 100)
    if "half brightness" in lower:
        return ("brightness", "set", 50)
    if "zero brightness" in lower or "minimum brightness" in lower:
        return ("brightness", "set", 0)
    bright_match = re.search(r'(?:set|change) brightness (?:to\s)?(\d+)', lower) or re.search(r'brightness (\d+)', lower)
    if bright_match:
        return ("brightness", "set", int(bright_match.group(1)))

    # Wi‑Fi
    if "open wifi settings" in lower or "wifi settings" in lower:
        return ("wifi", "settings", None)
    if "turn on wifi" in lower or "enable wifi" in lower or "wifi on" in lower or "वाईफाई चालू करो" in lower:
        return ("wifi", "on", None)
    if "turn off wifi" in lower or "disable wifi" in lower or "wifi off" in lower or "वाईफाई बंद करो" in lower:
        return ("wifi", "off", None)
    if "toggle wifi" in lower or "switch wifi" in lower:
        return ("wifi", "toggle", None)

    # Bluetooth
    if "open bluetooth settings" in lower or "bluetooth settings" in lower or "ब्लूटूथ सेटिंग्स" in lower:
        return ("bluetooth", "open_settings", None)
    if "turn on bluetooth" in lower or "enable bluetooth" in lower or "bluetooth on" in lower or "ब्लूटूथ चालू करो" in lower:
        return ("bluetooth", "on", None)
    if "turn off bluetooth" in lower or "disable bluetooth" in lower or "bluetooth off" in lower or "ब्लूटूथ बंद करो" in lower:
        return ("bluetooth", "off", None)
    if "toggle bluetooth" in lower or "switch bluetooth" in lower:
        return ("bluetooth", "toggle", None)

    return None

# ---------- LLM command parser (fallback) ----------
def parse_command_with_llm(user_text):
    prompt = f"""You are a command parser. Determine if the user's message is a command to control the system (volume, brightness, Wi-Fi, Bluetooth). If yes, output a JSON object with the intent and parameters. If not, output null.

Commands:
- volume: increase, decrease, set to percent, mute, unmute
- brightness: increase, decrease, set to percent, set to full/half/zero
- wifi: turn on, turn off, toggle, open settings
- bluetooth: turn on, turn off, toggle, open settings

Output format:
{{"intent": "volume", "action": "increase"}}  # or "decrease", "set"
{{"intent": "volume", "action": "set", "value": 50}}
{{"intent": "volume", "action": "mute"}}
{{"intent": "brightness", "action": "increase"}}
{{"intent": "brightness", "action": "set", "value": 75}}
{{"intent": "wifi", "action": "on"}}  # or "off", "toggle", "settings"
{{"intent": "bluetooth", "action": "on"}}  # or "off", "toggle", "open_settings"}}

User: {user_text}
Response:"""
    try:
        resp = call_llm([{"role": "user", "content": prompt}], max_tokens=100, temperature=0)
        start = resp.find('{')
        end = resp.rfind('}') + 1
        if start != -1 and end != -1:
            json_str = resp[start:end]
            return json.loads(json_str)
        return None
    except Exception as e:
        print("Command parsing error:", e)
        return None

def call_llm(messages, max_tokens=500, temperature=0.7):
    headers = {"Authorization": f"Bearer {GROQ_API_KEY}", "Content-Type": "application/json"}
    payload = {
        "model": MODEL,
        "messages": messages,
        "max_tokens": max_tokens,
        "temperature": temperature
    }
    r = requests.post(URL, headers=headers, json=payload, timeout=15)
    if r.status_code != 200:
        raise Exception(f"Groq error: {r.text}")
    return r.json()["choices"][0]["message"]["content"]

def execute_command(intent, action, value=None):
    if intent == "volume":
        if action == "increase":
            return increase_volume()
        elif action == "decrease":
            return decrease_volume()
        elif action == "set" and value is not None:
            return set_volume(value)
        elif action == "mute":
            return mute()
        elif action == "unmute":
            return unmute()
    elif intent == "brightness":
        if action == "increase":
            return increase_brightness()
        elif action == "decrease":
            return decrease_brightness()
        elif action == "set" and value is not None:
            return set_brightness(value)
    elif intent == "wifi":
        if action == "on":
            return turn_wifi_on()
        elif action == "off":
            return turn_wifi_off()
        elif action == "toggle":
            return toggle_wifi()
        elif action == "settings":
            return open_wifi_settings()
    elif intent == "bluetooth":
        if action == "on":
            return turn_bluetooth_on()
        elif action == "off":
            return turn_bluetooth_off()
        elif action == "toggle":
            return toggle_bluetooth()
        elif action == "open_settings":
            return open_bluetooth_settings()
    return None

def is_summary_request(text):
    text = text.lower()
    keywords = ["summary", "summarize", "what we discussed", "what did we talk", "recap", "अब तक क्या बात हुई", "सारांश"]
    return any(k in text for k in keywords)

def ask_groq(conversation_id, user_text, detected_lang=None):
    t0 = time.time()

    # 1. Fast keyword detection (priority)
    command = detect_command_by_keyword(user_text)
    if command:
        intent, action, value = command
        reply = execute_command(intent, action, value)
        if reply:
            reply = localize_response(reply, detected_lang or "en")
            save_message(conversation_id, "user", user_text)
            save_message(conversation_id, "assistant", reply)
            return reply

    # 2. If no keyword match, try LLM parsing (optional)
    cmd_json = parse_command_with_llm(user_text)
    if cmd_json:
        intent = cmd_json.get("intent")
        action = cmd_json.get("action")
        value = cmd_json.get("value")
        reply = execute_command(intent, action, value)
        if reply:
            reply = localize_response(reply, detected_lang or "en")
            save_message(conversation_id, "user", user_text)
            save_message(conversation_id, "assistant", reply)
            return reply

    # 3. Summary request (still keyword‑based)
    if is_summary_request(user_text):
        full_chat = get_full_conversation(conversation_id)
        messages = [{"role": "system", "content": "Summarize this conversation clearly and briefly."}, *full_chat]
        summary = call_llm(messages)
        save_message(conversation_id, "user", user_text)
        save_message(conversation_id, "assistant", summary)
        return summary

    # 4. Normal conversation
    count = chat_collection.count_documents({"conversation_id": conversation_id})
    if count > MAX_MESSAGES:
        return "This conversation has reached its limit. Please start a new chat."

    history = get_recent_messages(conversation_id, limit=6)
    messages = [{"role": "system", "content": SYSTEM_PROMPT}]
    if detected_lang:
        messages.append({
            "role": "system",
            "content": f"IMPORTANT: You MUST reply ONLY in the language '{detected_lang}'. Use correct grammar and natural phrasing. Do NOT switch to any other language."
        })
    messages.extend(history)
    messages.append({"role": "user", "content": user_text})

    reply = call_llm(messages)
    save_message(conversation_id, "user", user_text)
    save_message(conversation_id, "assistant", reply)

    t1 = time.time()
    print(f"LLM total time: {t1 - t0:.2f}s")
    return reply