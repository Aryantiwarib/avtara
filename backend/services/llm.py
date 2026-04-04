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
MODEL = "openai/gpt-oss-20b"   # fast model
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

    # VS Code Automation commands
    if "create folder" in lower or "make folder" in lower or "नया फोल्डर बनाओ" in lower:
        match = re.search(r'(?:create|make) folder (?:"|\')?(.+?)(?:"|\')?$', lower)
        if match:
            folder_name = match.group(1).strip()
            return ("vscode", "create_folder", folder_name)
        return None

    if "create file" in lower or "make file" in lower or "फाइल बनाओ" in lower:
        match = re.search(r'(?:create|make) file (?:"|\')?(.+?)(?:"|\')?$', lower)
        if match:
            filename = match.group(1).strip()
            return ("vscode", "create_file", filename)
        return None

    if "write to file" in lower or "write in file" in lower or "फाइल में लिखो" in lower:
        content = text[len("write to file"):].strip() if "write to file" in lower else text[len("write in file"):].strip()
        if content:
            return ("vscode", "write", content)
        return None

    if "open folder" in lower or "open in vscode" in lower or "फोल्डर खोलो" in lower:
        return ("vscode", "open_folder", None)

    if "open file" in lower or "open file in vscode" in lower or "फाइल खोलो" in lower:
        return ("vscode", "open_file", None)

    if "set project root" in lower or "set base folder" in lower:
        match = re.search(r'(?:set project root|set base folder) (?:"|\')?(.+?)(?:"|\')?$', lower)
        if match:
            root_path = match.group(1).strip()
            return ("vscode", "set_root", root_path)
        return None
    



        # Folder navigation
    if "go into" in lower or "enter folder" in lower or "inside" in lower:
        # extract folder name after the command
        match = re.search(r'(?:go into|enter folder|inside) (?:"|\')?(.+?)(?:"|\')?$', lower)
        if match:
            folder = match.group(1).strip()
            return ("vscode", "go_into", folder)
        return None

    if "go back" in lower or "back" in lower or "parent folder" in lower:
        return ("vscode", "go_back", None)

    if "switch to folder" in lower or "switch folder" in lower or "change folder" in lower:
        match = re.search(r'(?:switch to folder|switch folder|change folder) (?:"|\')?(.+?)(?:"|\')?$', lower)
        if match:
            folder = match.group(1).strip()
            return ("vscode", "switch_to", folder)
        return None

    if "current folder" in lower or "where am i" in lower:
        return ("vscode", "current_path", None)



    # Write code command
    if "write code" in lower or "generate code" in lower or "write a python script" in lower or "create a script" in lower:
        cmd_phrases = ["write code", "generate code", "write a python script", "create a script"]
        description = text
        for phrase in cmd_phrases:
            if phrase in lower:
                description = text[len(phrase):].strip()
                break
        if description:
            filename_match = re.search(r'(?:to|in) (\S+\.\w+)', description)
            filename = None
            if filename_match:
                filename = filename_match.group(1)
                description = description.replace(filename_match.group(0), "").strip()
            return ("code", "write", (description, filename))
        return None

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
    elif intent == "vscode":
        from backend.services.vscode_automation import (
            create_folder, create_file, write_to_file,
            open_current_folder_in_vscode, open_current_file_in_vscode,
            set_project_root
        )
        if action == "create_folder":
            return create_folder(value)
        elif action == "create_file":
            return create_file(value)
        elif action == "write":
            return write_to_file(value, append=True)
        elif action == "open_folder":
            return open_current_folder_in_vscode()
        elif action == "open_file":
            return open_current_file_in_vscode()
        elif action == "set_root":
            return set_project_root(value)
        elif action == "go_into":
            from backend.services.vscode_automation import go_into_folder
            return go_into_folder(value)
        elif action == "go_back":
            from backend.services.vscode_automation import go_back
            return go_back()
        elif action == "switch_to":
            from backend.services.vscode_automation import switch_to_folder
            return switch_to_folder(value)
        elif action == "current_path":
            from backend.services.vscode_automation import get_current_path
            return get_current_path()
    elif intent == "code":
        if action == "write":
            description, filename = value
            from backend.services.vscode_automation import write_code_from_description
            return write_code_from_description(description, filename)
    return None

def is_summary_request(text):
    text = text.lower()
    keywords = ["summary", "summarize", "what we discussed", "what did we talk", "recap", "अब तक क्या बात हुई", "सारांश"]
    return any(k in text for k in keywords)

def ask_groq(conversation_id, user_text, detected_lang=None):
    t0 = time.time()

    # Fast keyword command detection
    command = detect_command_by_keyword(user_text)
    if command:
        intent, action, value = command
        reply = execute_command(intent, action, value)
        if reply:
            reply = localize_response(reply, detected_lang or "en")
            save_message(conversation_id, "user", user_text)
            save_message(conversation_id, "assistant", reply)
            return reply

    # Summary request
    if is_summary_request(user_text):
        full_chat = get_full_conversation(conversation_id)
        messages = [{"role": "system", "content": "Summarize this conversation clearly and briefly."}, *full_chat]
        summary = call_llm(messages)
        save_message(conversation_id, "user", user_text)
        save_message(conversation_id, "assistant", summary)
        return summary

    # Normal conversation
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