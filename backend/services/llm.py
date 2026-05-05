# import requests
# import time
# import json
# import re
# from backend.config import GROQ_API_KEY
# from ..agents.prompt import SYSTEM_PROMPT
# from ..agents.memory import (
#     get_recent_messages,
#     get_full_conversation,
#     save_message
# )
# from backend.db.mongo import chat_collection
# from backend.services.system_control import (
#     increase_volume, decrease_volume, set_volume, mute, unmute,
#     increase_brightness, decrease_brightness, set_brightness,
#     toggle_wifi, turn_wifi_on, turn_wifi_off,
#     turn_bluetooth_on, turn_bluetooth_off, toggle_bluetooth, open_bluetooth_settings,
#     localize_response, open_wifi_settings
# )

# URL = "https://api.groq.com/openai/v1/chat/completions"
# MODEL = "openai/gpt-oss-20b"
# MAX_MESSAGES = 100

# # ---------- Fast keyword command detection ----------
# def detect_command_by_keyword(text):
#     """Return (intent, action, value) or None if no match."""
#     # Safety: ensure text is a string
#     if not isinstance(text, str):
#         return None
#     lower = text.lower()

#     # Volume
#     if "unmute" in lower or "sound on" in lower or "अनम्यूट" in lower:
#         return ("volume", "unmute", None)
#     if "mute" in lower or "sound off" in lower or "म्यूट" in lower:
#         return ("volume", "mute", None)
#     if "increase volume" in lower or "volume up" in lower or "वॉल्यूम बढ़ाओ" in lower:
#         return ("volume", "increase", None)
#     if "decrease volume" in lower or "volume down" in lower or "वॉल्यूम कम करो" in lower:
#         return ("volume", "decrease", None)
#     vol_match = re.search(r'(?:set|change) volume (?:to\s)?(\d+)', lower) or re.search(r'volume (\d+)', lower)
#     if vol_match:
#         return ("volume", "set", int(vol_match.group(1)))

#     # Brightness – fixed pattern
#     # Increase
#     if re.search(r'(increase|raise|up)\s+(the\s+)?brightness', lower) or "brightness up" in lower or "चमक बढ़ाओ" in lower:
#         return ("brightness", "increase", None)
#     # Decrease
#     if re.search(r'(decrease|lower|down)\s+(the\s+)?brightness', lower) or "brightness down" in lower or "चमक कम करो" in lower:
#         return ("brightness", "decrease", None)
#     # Set to value
#     set_match = re.search(r'(?:set|make)\s+(?:the\s+)?brightness\s+(?:to\s+)?(\d+|zero|full|half|minimum|maximum)', lower)
#     if not set_match:
#         set_match = re.search(r'brightness\s+(\d+|zero|full|half|minimum|maximum)', lower)
#     if not set_match:
#         set_match = re.search(r'^to\s+(\d+|zero)$', lower)
#     if set_match:
#         val_str = set_match.group(1)
#         if val_str in ["zero", "minimum"]:
#             return ("brightness", "set", 0)
#         elif val_str in ["full", "maximum"]:
#             return ("brightness", "set", 100)
#         elif val_str == "half":
#             return ("brightness", "set", 50)
#         else:
#             return ("brightness", "set", int(val_str))
#     if "zero brightness" in lower or "brightness zero" in lower:
#         return ("brightness", "set", 0)
#     if "full brightness" in lower or "brightness full" in lower:
#         return ("brightness", "set", 100)
#     if "half brightness" in lower or "brightness half" in lower:
#         return ("brightness", "set", 50)

#     # Wi‑Fi
#     if "open wifi settings" in lower or "wifi settings" in lower:
#         return ("wifi", "settings", None)
#     if "turn on wifi" in lower or "enable wifi" in lower or "wifi on" in lower or "वाईफाई चालू करो" in lower:
#         return ("wifi", "on", None)
#     if "turn off wifi" in lower or "disable wifi" in lower or "wifi off" in lower or "वाईफाई बंद करो" in lower:
#         return ("wifi", "off", None)
#     if "toggle wifi" in lower or "switch wifi" in lower:
#         return ("wifi", "toggle", None)

#     # Bluetooth
#     if "open bluetooth settings" in lower or "bluetooth settings" in lower or "ब्लूटूथ सेटिंग्स" in lower:
#         return ("bluetooth", "open_settings", None)
#     if "turn on bluetooth" in lower or "enable bluetooth" in lower or "bluetooth on" in lower or "ब्लूटूथ चालू करो" in lower:
#         return ("bluetooth", "on", None)
#     if "turn off bluetooth" in lower or "disable bluetooth" in lower or "bluetooth off" in lower or "ब्लूटूथ बंद करो" in lower:
#         return ("bluetooth", "off", None)
#     if "toggle bluetooth" in lower or "switch bluetooth" in lower:
#         return ("bluetooth", "toggle", None)

#     return None

# # ---------- LLM command parser for VS Code automation ----------
# def parse_vscode_command(user_text):
#     """Use LLM to determine if the user wants to perform a file/folder operation."""
#     # Safety: ensure user_text is a string
#     if not isinstance(user_text, str):
#         return None
#     prompt = f"""You are a command parser. Determine if the user's message is a request to perform a file/folder operation (create, write, navigate, open, set root). If yes, output a JSON object. If not, output null.

# Available actions:
# - create_folder: params: {{"name": "folder_name"}}
# - create_file: params: {{"name": "file_name", "content": ""}} (content optional)
# - write_to_file: params: {{"content": "text to append"}} (appends to current file)
# - write_code: params: {{"description": "what to code", "filename": "optional.py"}} (writes generated code to current file or new file)
# - open_folder: no params
# - open_file: no params
# - go_into: params: {{"folder": "subfolder_name"}}
# - go_back: no params
# - switch_to: params: {{"path": "absolute_or_relative_path"}}
# - set_root: params: {{"path": "root_folder_path"}}

# Examples:
# User: "create a folder called projects"
# Output: {{"action": "create_folder", "params": {{"name": "projects"}}}}

# User: "make a new file main.py"
# Output: {{"action": "create_file", "params": {{"name": "main.py", "content": ""}}}}

# User: "write a function to add two numbers"
# Output: {{"action": "write_code", "params": {{"description": "a function to add two numbers", "filename": null}}}}

# User: "save this text to the file: print('hello')"
# Output: {{"action": "write_to_file", "params": {{"content": "print('hello')"}}}}

# User: "open the current folder in VS Code"
# Output: {{"action": "open_folder", "params": {{}}}}

# User: "go into src folder"
# Output: {{"action": "go_into", "params": {{"folder": "src"}}}}

# Now parse this user message:
# {user_text}
# Response:"""
#     try:
#         resp = call_llm([{"role": "user", "content": prompt}], max_tokens=150, temperature=0)
#         start = resp.find('{')
#         end = resp.rfind('}') + 1
#         if start != -1 and end != -1:
#             json_str = resp[start:end]
#             return json.loads(json_str)
#         return None
#     except Exception as e:
#         print("VSCode command parsing error:", e)
#         return None

# def call_llm(messages, max_tokens=500, temperature=0.7):
#     headers = {"Authorization": f"Bearer {GROQ_API_KEY}", "Content-Type": "application/json"}
#     payload = {
#         "model": MODEL,
#         "messages": messages,
#         "max_tokens": max_tokens,
#         "temperature": temperature
#     }
#     r = requests.post(URL, headers=headers, json=payload, timeout=15)
#     if r.status_code != 200:
#         raise Exception(f"Groq error: {r.text}")
#     return r.json()["choices"][0]["message"]["content"]

# def execute_command(intent, action, value=None):
#     if intent == "volume":
#         if action == "increase":
#             return increase_volume()
#         elif action == "decrease":
#             return decrease_volume()
#         elif action == "set" and value is not None:
#             return set_volume(value)
#         elif action == "mute":
#             return mute()
#         elif action == "unmute":
#             return unmute()
#     elif intent == "brightness":
#         if action == "increase":
#             return increase_brightness()
#         elif action == "decrease":
#             return decrease_brightness()
#         elif action == "set" and value is not None:
#             return set_brightness(value)
#     elif intent == "wifi":
#         if action == "on":
#             return turn_wifi_on()
#         elif action == "off":
#             return turn_wifi_off()
#         elif action == "toggle":
#             return toggle_wifi()
#         elif action == "settings":
#             return open_wifi_settings()
#     elif intent == "bluetooth":
#         if action == "on":
#             return turn_bluetooth_on()
#         elif action == "off":
#             return turn_bluetooth_off()
#         elif action == "toggle":
#             return toggle_bluetooth()
#         elif action == "open_settings":
#             return open_bluetooth_settings()
#     elif intent == "vscode":
#         from backend.services.vscode_automation import (
#             create_folder, create_file, write_to_file,
#             open_current_folder_in_vscode, open_current_file_in_vscode,
#             set_project_root, go_into_folder, go_back, switch_to_folder,
#             get_current_path, write_code_from_description
#         )
#         if action == "create_folder":
#             return create_folder(value)
#         elif action == "create_file":
#             return create_file(value)
#         elif action == "write_to_file":
#             return write_to_file(value, append=True)
#         elif action == "write_code":
#             # value is a dict with "description" and optionally "filename"
#             description = value.get("description") if isinstance(value, dict) else value
#             filename = value.get("filename") if isinstance(value, dict) else None
#             return write_code_from_description(description, filename)
#         elif action == "open_folder":
#             return open_current_folder_in_vscode()
#         elif action == "open_file":
#             return open_current_file_in_vscode()
#         elif action == "go_into":
#             return go_into_folder(value)
#         elif action == "go_back":
#             return go_back()
#         elif action == "switch_to":
#             return switch_to_folder(value)
#         elif action == "set_root":
#             return set_project_root(value)
#         elif action == "current_path":
#             return get_current_path()
#     return None

# def is_summary_request(text):
#     if not isinstance(text, str):
#         return False
#     text = text.lower()
#     keywords = ["summary", "summarize", "what we discussed", "what did we talk", "recap", "अब तक क्या बात हुई", "सारांश"]
#     return any(k in text for k in keywords)

# def ask_groq(conversation_id, user_text, detected_lang=None):
#     t0 = time.time()

#     # Safety: ensure user_text is string
#     if not isinstance(user_text, str):
#         user_text = str(user_text)

#     # 1. Fast keyword detection for system controls
#     command = detect_command_by_keyword(user_text)
#     if command:
#         intent, action, value = command
#         reply = execute_command(intent, action, value)
#         if reply:
#             reply = localize_response(reply, detected_lang or "en")
#             save_message(conversation_id, "user", user_text)
#             save_message(conversation_id, "assistant", reply)
#             return reply

#     # 2. VSCode commands via LLM
#     vscode_cmd = parse_vscode_command(user_text)
#     if vscode_cmd and "action" in vscode_cmd:
#         action = vscode_cmd["action"]
#         params = vscode_cmd.get("params", {})
#         reply = execute_command("vscode", action, params)
#         if reply:
#             reply = localize_response(reply, detected_lang or "en")
#             save_message(conversation_id, "user", user_text)
#             save_message(conversation_id, "assistant", reply)
#             return reply

#     # 3. Summary request
#     if is_summary_request(user_text):
#         full_chat = get_full_conversation(conversation_id)
#         messages = [{"role": "system", "content": "Summarize this conversation clearly and briefly."}, *full_chat]
#         summary = call_llm(messages)
#         save_message(conversation_id, "user", user_text)
#         save_message(conversation_id, "assistant", summary)
#         return summary

#     # 4. Normal conversation
#     count = chat_collection.count_documents({"conversation_id": conversation_id})
#     if count > MAX_MESSAGES:
#         return "This conversation has reached its limit. Please start a new chat."

#     history = get_recent_messages(conversation_id, limit=6)
#     messages = [{"role": "system", "content": SYSTEM_PROMPT}]
#     if detected_lang:
#         messages.append({
#             "role": "system",
#             "content": f"IMPORTANT: You MUST reply ONLY in the language '{detected_lang}'. Use correct grammar and natural phrasing. Do NOT switch to any other language."
#         })
#     messages.extend(history)
#     messages.append({"role": "user", "content": user_text})

#     reply = call_llm(messages)
#     save_message(conversation_id, "user", user_text)
#     save_message(conversation_id, "assistant", reply)

#     t1 = time.time()
#     print(f"LLM total time: {t1 - t0:.2f}s")
#     return reply






# backend/services/llm.py

# import time
# from backend.config import GROQ_API_KEY
# from ..agents.prompt import SYSTEM_PROMPT
# from ..agents.memory import save_message, get_recent_messages, archive_and_trim
# from backend.services.llm_client import call_llm
# from backend.services.memory_store import add_fact, get_relevant_facts
# from .llm_commands import detect_command_by_keyword, execute_command, is_summary_request


# def ask_groq(conversation_id, user_text, detected_lang=None):
#     t0 = time.time()

#     # 1. Fast keyword command detection (volume, brightness, wifi, bluetooth, vscode, code)
#     command = detect_command_by_keyword(user_text)
#     if command:
#         intent, action, value = command
#         reply = execute_command(intent, action, value)
#         if reply:
#             from backend.services.system_control import localize_response
#             reply = localize_response(reply, detected_lang or "en")
#             save_message(conversation_id, "user", user_text)
#             save_message(conversation_id, "assistant", reply)
#             return reply
    
    

#     # 2. Summary request (manual keyword)
#     if is_summary_request(user_text):
#         from ..agents.memory import get_full_conversation
#         full_chat = get_full_conversation(conversation_id)
#         messages = [
#             {"role": "system", "content": "Summarize this conversation briefly."},
#             *full_chat
#         ]
#         summary = call_llm(messages)
#         save_message(conversation_id, "user", user_text)
#         save_message(conversation_id, "assistant", summary)
#         return summary

#     # 3. Automatic conversation archiving (prevents token limit)
#     archive_and_trim(conversation_id, keep_recent=10, max_messages_before_archive=60)

#     # 4. Retrieve relevant long‑term facts from vector memory
#     facts = get_relevant_facts(conversation_id, user_text)
#     fact_context = "\n".join([f"- {fact}" for fact in facts]) if facts else ""

#     # 5. Build system prompt with language and facts
#     system_prompt = SYSTEM_PROMPT
#     if detected_lang:
#         system_prompt += f"\n\nIMPORTANT: Reply ONLY in the language '{detected_lang}'. Use correct grammar."
#     if fact_context:
#         system_prompt += f"\n\nRelevant past information:\n{fact_context}"

#     # 6. Get recent conversation history (last 10 messages)
#     history = get_recent_messages(conversation_id, limit=10)

#     # 7. Build messages for LLM
#     messages = [{"role": "system", "content": system_prompt}]
#     messages.extend(history)
#     messages.append({"role": "user", "content": user_text})

#     # 8. Call Groq LLM
#     reply = call_llm(messages)

#     # 9. Extract and store new facts (simple rule‑based; can be enhanced)
#     # Store the user message and assistant reply as facts for future retrieval
#     add_fact(conversation_id, f"User said: {user_text[:200]}")
#     add_fact(conversation_id, f"Assistant said: {reply[:200]}")

#     # Optional: use LLM to extract structured facts (uncomment if needed)
#     # try:
#     #     fact_prompt = f"Extract important facts (folder paths, file names, preferences) from:\nUser: {user_text}\nAssistant: {reply}\nFacts:"
#     #     facts_output = call_llm([{"role": "user", "content": fact_prompt}], max_tokens=150)
#     #     for fact in facts_output.split("\n"):
#     #         if fact.strip():
#     #             add_fact(conversation_id, fact.strip())
#     # except Exception as e:
#     #     print("Fact extraction error:", e)

#     # 10. Save messages to MongoDB
#     save_message(conversation_id, "user", user_text)
#     save_message(conversation_id, "assistant", reply)

#     t1 = time.time()
#     print(f"LLM total time: {t1 - t0:.2f}s")
#     return reply

# # / / Note: The call_llm function has been moved to llm_client.py for better separation of concerns. It handles both streaming and non-streaming calls to the Groq API.


# # backend/services/llm.py – add this at the end of the file

# # backend/services/llm.py – add this at the end of the file

# def ask_groq_stream(conversation_id, user_text, detected_lang=None):
#     """
#     Streaming version of ask_groq. Yields tokens as they arrive from Groq.
#     Handles commands, summaries, and normal conversation with memory.
#     """
#     # 1. Fast keyword command detection
#     command = detect_command_by_keyword(user_text)
#     if command:
#         intent, action, value = command
#         reply = execute_command(intent, action, value)
#         if reply:
#             from backend.services.system_control import localize_response
#             reply = localize_response(reply, detected_lang or "en")
#             save_message(conversation_id, "user", user_text)
#             save_message(conversation_id, "assistant", reply)
#             # Yield the full reply as tokens
#             for token in reply.split():
#                 yield token + " "
#             return

#     # 2. Summary request (non‑streaming, but we yield words)
#     if is_summary_request(user_text):
#         from ..agents.memory import get_full_conversation
#         full_chat = get_full_conversation(conversation_id)
#         messages = [{"role": "system", "content": "Summarize this conversation briefly."}, *full_chat]
#         summary = call_llm(messages)  # uses non‑streaming helper
#         save_message(conversation_id, "user", user_text)
#         save_message(conversation_id, "assistant", summary)
#         for token in summary.split():
#             yield token + " "
#         return

#     # 3. Auto‑archive if too many messages
#     from backend.agents.memory import archive_and_trim
#     archive_and_trim(conversation_id, keep_recent=10, max_messages_before_archive=60)

#     # 4. Retrieve relevant long‑term facts
#     from backend.services.memory_store import get_relevant_facts
#     facts = get_relevant_facts(conversation_id, user_text)
#     fact_context = "\n".join([f"- {fact}" for fact in facts]) if facts else ""

#     # 5. Build system prompt with language and facts
#     system_prompt = SYSTEM_PROMPT
#     if detected_lang:
#         system_prompt += f"\n\nIMPORTANT: Reply ONLY in the language '{detected_lang}'."
#     if fact_context:
#         system_prompt += f"\n\nRelevant past information:\n{fact_context}"

#     # 6. Get recent history
#     history = get_recent_messages(conversation_id, limit=10)

#     # 7. Build messages for streaming
#     messages = [{"role": "system", "content": system_prompt}]
#     messages.extend(history)
#     messages.append({"role": "user", "content": user_text})

#     # 8. Stream from Groq
#     from backend.services.llm_client import call_llm_stream
#     full_reply = ""
#     for token in call_llm_stream(messages):
#         full_reply += token
#         yield token

#     # 9. Save after streaming
#     save_message(conversation_id, "user", user_text)
#     save_message(conversation_id, "assistant", full_reply)

#     # 10. Store facts (non‑blocking)
#     from backend.services.memory_store import add_fact
#     add_fact(conversation_id, f"User said: {user_text[:200]}")
#     add_fact(conversation_id, f"Assistant said: {full_reply[:200]}")











# backend/services/llm.py (partial – only the changed functions)
# backend/services/llm.py

import time
from backend.config import GROQ_API_KEY
from ..agents.prompt import SYSTEM_PROMPT
from ..agents.memory import save_message, get_recent_messages, archive_and_trim
from backend.services.llm_client import call_llm, call_llm_stream
from backend.services.memory_store import add_fact, get_relevant_facts
from .llm_commands import (
    detect_command_by_keyword, execute_command, is_summary_request,
    parse_automation_intent, execute_automation
)
from backend.state.mode_state import get_mode
from backend.services.system_control import localize_response

def ask_groq(conversation_id, user_text, detected_lang=None):
    t0 = time.time()

    # 1. Fast keyword detection (includes mode switching)
    command = detect_command_by_keyword(user_text)
    if command:
        intent, action, value = command
        reply = execute_command(intent, action, value, conversation_id)
        if reply:
            reply = localize_response(reply, detected_lang or "en")
            save_message(conversation_id, "user", user_text)
            save_message(conversation_id, "assistant", reply)
            return reply

    # 2. Get current mode
    mode = get_mode(conversation_id)

    # 3. Boss mode: automation commands (via LLM intent parser)
    if mode == "boss":
        intent_json = parse_automation_intent(user_text)
        action = intent_json.get("action")
        if action != "unknown":
            reply = execute_automation(action, intent_json.get("params", {}))
            if reply:
                reply = localize_response(reply, detected_lang or "en")
                save_message(conversation_id, "user", user_text)
                save_message(conversation_id, "assistant", reply)
                return reply
        # If not understood, reply with a default message
        fallback = "Sorry boss, I didn't understand that command."
        save_message(conversation_id, "user", user_text)
        save_message(conversation_id, "assistant", fallback)
        return fallback

    # 4. Friend mode: normal conversation flow
    # Summary request
    if is_summary_request(user_text):
        from ..agents.memory import get_full_conversation
        full_chat = get_full_conversation(conversation_id)
        messages = [{"role": "system", "content": "Summarize this conversation briefly."}, *full_chat]
        summary = call_llm(messages)
        save_message(conversation_id, "user", user_text)
        save_message(conversation_id, "assistant", summary)
        return summary

    # Auto-archive if too many messages
    archive_and_trim(conversation_id, keep_recent=10, max_messages_before_archive=60)

    # Retrieve relevant long‑term facts
    facts = get_relevant_facts(conversation_id, user_text)
    fact_context = "\n".join([f"- {fact}" for fact in facts]) if facts else ""

    # Build system prompt with language and facts
    system_prompt = SYSTEM_PROMPT
    if detected_lang:
        system_prompt += f"\n\nIMPORTANT: Reply ONLY in the language '{detected_lang}'. Use correct grammar."
    if fact_context:
        system_prompt += f"\n\nRelevant past information:\n{fact_context}"

    # Get recent conversation history
    history = get_recent_messages(conversation_id, limit=10)

    # Build messages for LLM
    messages = [{"role": "system", "content": system_prompt}]
    messages.extend(history)
    messages.append({"role": "user", "content": user_text})

    # Call Groq LLM
    reply = call_llm(messages)

    # Store facts (simplified)
    add_fact(conversation_id, f"User said: {user_text[:200]}")
    add_fact(conversation_id, f"Assistant said: {reply[:200]}")

    # Save messages to MongoDB
    save_message(conversation_id, "user", user_text)
    save_message(conversation_id, "assistant", reply)

    t1 = time.time()
    print(f"LLM total time: {t1 - t0:.2f}s")
    return reply

# ---------- Streaming version ----------
def ask_groq_stream(conversation_id, user_text, detected_lang=None):
    """Streaming version – yields tokens."""
    # 1. Fast keyword detection (includes mode switching)
    command = detect_command_by_keyword(user_text)
    if command:
        intent, action, value = command
        reply = execute_command(intent, action, value, conversation_id)
        if reply:
            reply = localize_response(reply, detected_lang or "en")
            save_message(conversation_id, "user", user_text)
            save_message(conversation_id, "assistant", reply)
            for token in reply.split():
                yield token + " "
            return

    # 2. Get current mode
    mode = get_mode(conversation_id)

    # 3. Boss mode: automation commands (non‑streaming, but we yield)
    if mode == "boss":
        intent_json = parse_automation_intent(user_text)
        action = intent_json.get("action")
        if action != "unknown":
            reply = execute_automation(action, intent_json.get("params", {}))
            if reply:
                reply = localize_response(reply, detected_lang or "en")
                save_message(conversation_id, "user", user_text)
                save_message(conversation_id, "assistant", reply)
                for token in reply.split():
                    yield token + " "
                return
        fallback = "Sorry boss, I didn't understand that command."
        save_message(conversation_id, "user", user_text)
        save_message(conversation_id, "assistant", fallback)
        for token in fallback.split():
            yield token + " "
        return

    # 4. Friend mode: normal conversation streaming
    # Summary request (non‑streaming, but we yield words)
    if is_summary_request(user_text):
        from ..agents.memory import get_full_conversation
        full_chat = get_full_conversation(conversation_id)
        messages = [{"role": "system", "content": "Summarize this conversation briefly."}, *full_chat]
        summary = call_llm(messages)
        save_message(conversation_id, "user", user_text)
        save_message(conversation_id, "assistant", summary)
        for token in summary.split():
            yield token + " "
        return

    # Auto-archive
    archive_and_trim(conversation_id, keep_recent=10, max_messages_before_archive=60)

    # Retrieve facts
    facts = get_relevant_facts(conversation_id, user_text)
    fact_context = "\n".join([f"- {fact}" for fact in facts]) if facts else ""

    # System prompt
    system_prompt = SYSTEM_PROMPT
    if detected_lang:
        system_prompt += f"\n\nIMPORTANT: Reply ONLY in the language '{detected_lang}'."
    if fact_context:
        system_prompt += f"\n\nRelevant past information:\n{fact_context}"

    history = get_recent_messages(conversation_id, limit=10)
    messages = [{"role": "system", "content": system_prompt}]
    messages.extend(history)
    messages.append({"role": "user", "content": user_text})

    full_reply = ""
    for token in call_llm_stream(messages):
        full_reply += token
        yield token

    # Save after streaming
    save_message(conversation_id, "user", user_text)
    save_message(conversation_id, "assistant", full_reply)
    add_fact(conversation_id, f"User said: {user_text[:200]}")
    add_fact(conversation_id, f"Assistant said: {full_reply[:200]}")