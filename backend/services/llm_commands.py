# # backend/services/llm_commands.py

# import re
# from backend.services.system_control import (
#     increase_volume, decrease_volume, set_volume, mute, unmute,
#     increase_brightness, decrease_brightness, set_brightness,
#     toggle_wifi, turn_wifi_on, turn_wifi_off,
#     turn_bluetooth_on, turn_bluetooth_off, toggle_bluetooth, open_bluetooth_settings,
#     localize_response, open_wifi_settings
# )

# # ---------- Fast keyword command detection ----------
# def detect_command_by_keyword(text):
#     """Return (intent, action, value) or None if no match."""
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

#     # Brightness
#     if re.search(r'(increase|raise|up)\s+(the\s+)?brightness', lower) or "brightness up" in lower or "चमक बढ़ाओ" in lower:
#         return ("brightness", "increase", None)
#     if re.search(r'(decrease|lower|down)\s+(the\s+)?brightness', lower) or "brightness down" in lower or "चमक कम करो" in lower:
#         return ("brightness", "decrease", None)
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

#     # VS Code Automation commands (optional – if you still want keyword support)
#     if "create folder" in lower or "make folder" in lower or "नया फोल्डर बनाओ" in lower:
#         match = re.search(r'(?:create|make) folder (?:"|\')?(.+?)(?:"|\')?$', lower)
#         if match:
#             folder_name = match.group(1).strip()
#             return ("vscode", "create_folder", folder_name)
#         return None
#     if "create file" in lower or "make file" in lower or "फाइल बनाओ" in lower:
#         match = re.search(r'(?:create|make) file (?:"|\')?(.+?)(?:"|\')?$', lower)
#         if match:
#             filename = match.group(1).strip()
#             return ("vscode", "create_file", filename)
#         return None
#     if "write to file" in lower or "write in file" in lower or "फाइल में लिखो" in lower:
#         content = text[len("write to file"):].strip() if "write to file" in lower else text[len("write in file"):].strip()
#         if content:
#             return ("vscode", "write", content)
#         return None
#     if "open folder" in lower or "open in vscode" in lower or "फोल्डर खोलो" in lower:
#         return ("vscode", "open_folder", None)
#     if "open file" in lower or "open file in vscode" in lower or "फाइल खोलो" in lower:
#         return ("vscode", "open_file", None)
#     if "set project root" in lower or "set base folder" in lower:
#         match = re.search(r'(?:set project root|set base folder) (?:"|\')?(.+?)(?:"|\')?$', lower)
#         if match:
#             root_path = match.group(1).strip()
#             return ("vscode", "set_root", root_path)
#         return None

#     # Folder navigation
#     if "go into" in lower or "enter folder" in lower or "inside" in lower:
#         match = re.search(r'(?:go into|enter folder|inside) (?:"|\')?(.+?)(?:"|\')?$', lower)
#         if match:
#             folder = match.group(1).strip()
#             return ("vscode", "go_into", folder)
#         return None
#     if "go back" in lower or "back" in lower or "parent folder" in lower:
#         return ("vscode", "go_back", None)
#     if "switch to folder" in lower or "switch folder" in lower or "change folder" in lower:
#         match = re.search(r'(?:switch to folder|switch folder|change folder) (?:"|\')?(.+?)(?:"|\')?$', lower)
#         if match:
#             folder = match.group(1).strip()
#             return ("vscode", "switch_to", folder)
#         return None
#     if "current folder" in lower or "where am i" in lower:
#         return ("vscode", "current_path", None)

#     # Write code command
#     if "write code" in lower or "generate code" in lower or "write a python script" in lower or "create a script" in lower:
#         cmd_phrases = ["write code", "generate code", "write a python script", "create a script"]
#         description = text
#         for phrase in cmd_phrases:
#             if phrase in lower:
#                 description = text[len(phrase):].strip()
#                 break
#         if description:
#             filename_match = re.search(r'(?:to|in) (\S+\.\w+)', description)
#             filename = None
#             if filename_match:
#                 filename = filename_match.group(1)
#                 description = description.replace(filename_match.group(0), "").strip()
#             return ("code", "write", (description, filename))
#         return None
    
#     if "switch to boss mode" in lower or "go to boss mode" in lower or "boss mode" in lower:
#         return ("mode", "boss", None)
#     if "switch to friend mode" in lower or "go to friend mode" in lower or "friend mode" in lower:
#         return ("mode", "friend", None)

#     return None

# # ---------- Execute command ----------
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
#         # Import only when needed to avoid circular imports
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
#         elif action == "write":
#             return write_to_file(value, append=True)
#         elif action == "open_folder":
#             return open_current_folder_in_vscode()
#         elif action == "open_file":
#             return open_current_file_in_vscode()
#         elif action == "set_root":
#             return set_project_root(value)
#         elif action == "go_into":
#             return go_into_folder(value)
#         elif action == "go_back":
#             return go_back()
#         elif action == "switch_to":
#             return switch_to_folder(value)
#         elif action == "current_path":
#             return get_current_path()
#     elif intent == "code":
#         if action == "write":
#             description, filename = value
#             from backend.services.vscode_automation import write_code_from_description
#             return write_code_from_description(description, filename)
        
#     elif intent == "mode":
#         from backend.state.mode_state import set_mode
#         set_mode(conversation_id, action)  # action is "boss" or "friend"
#         return f"Switched to {action} mode"
#     return None

# # ---------- Summary detection ----------
# def is_summary_request(text):
#     if not isinstance(text, str):
#         return False
#     text = text.lower()
#     keywords = ["summary", "summarize", "what we discussed", "what did we talk", "recap", "अब तक क्या बात हुई", "सारांश"]
#     return any(k in text for k in keywords)











# backend/services/llm_commands.py
# backend/services/llm_commands.py

import re
import json
from backend.services.llm_client import call_llm
from backend.services.system_control import (
    increase_volume, decrease_volume, set_volume, mute, unmute,
    increase_brightness, decrease_brightness, set_brightness,
    toggle_wifi, turn_wifi_on, turn_wifi_off,
    turn_bluetooth_on, turn_bluetooth_off, toggle_bluetooth, open_bluetooth_settings,
    localize_response, open_wifi_settings
)

# ---------- Fast keyword command detection ----------
def detect_command_by_keyword(text):
    """Return (intent, action, value) or None if no match."""
    if not isinstance(text, str):
        return None
    lower = text.lower()

    # Mode switching (priority)
    if "switch to boss mode" in lower or "go to boss mode" in lower or "boss mode" in lower:
        return ("mode", "boss", None)
    if "switch to friend mode" in lower or "go to friend mode" in lower or "friend mode" in lower:
        return ("mode", "friend", None)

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
    if re.search(r'(increase|raise|up)\s+(the\s+)?brightness', lower) or "brightness up" in lower or "चमक बढ़ाओ" in lower:
        return ("brightness", "increase", None)
    if re.search(r'(decrease|lower|down)\s+(the\s+)?brightness', lower) or "brightness down" in lower or "चमक कम करो" in lower:
        return ("brightness", "decrease", None)
    set_match = re.search(r'(?:set|make)\s+(?:the\s+)?brightness\s+(?:to\s+)?(\d+|zero|full|half|minimum|maximum)', lower)
    if not set_match:
        set_match = re.search(r'brightness\s+(\d+|zero|full|half|minimum|maximum)', lower)
    if not set_match:
        set_match = re.search(r'^to\s+(\d+|zero)$', lower)
    if set_match:
        val_str = set_match.group(1)
        if val_str in ["zero", "minimum"]:
            return ("brightness", "set", 0)
        elif val_str in ["full", "maximum"]:
            return ("brightness", "set", 100)
        elif val_str == "half":
            return ("brightness", "set", 50)
        else:
            return ("brightness", "set", int(val_str))
    if "zero brightness" in lower or "brightness zero" in lower:
        return ("brightness", "set", 0)
    if "full brightness" in lower or "brightness full" in lower:
        return ("brightness", "set", 100)
    if "half brightness" in lower or "brightness half" in lower:
        return ("brightness", "set", 50)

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

    # VS Code Automation commands (keep your existing patterns)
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

# ---------- Execute command (with conversation_id for mode) ----------
def execute_command(intent, action, value=None, conversation_id=None):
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
            set_project_root, go_into_folder, go_back, switch_to_folder,
            get_current_path, write_code_from_description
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
            return go_into_folder(value)
        elif action == "go_back":
            return go_back()
        elif action == "switch_to":
            return switch_to_folder(value)
        elif action == "current_path":
            return get_current_path()
    elif intent == "code":
        if action == "write":
            description, filename = value
            from backend.services.vscode_automation import write_code_from_description
            return write_code_from_description(description, filename)
    elif intent == "mode":
        from backend.state.mode_state import set_mode
        set_mode(conversation_id, action)
        return f"Switched to {action} mode"
    return None

# ---------- Summary detection ----------
def is_summary_request(text):
    if not isinstance(text, str):
        return False
    text = text.lower()
    keywords = ["summary", "summarize", "what we discussed", "what did we talk", "recap", "अब तक क्या बात हुई", "सारांश"]
    return any(k in text for k in keywords)

# ---------- LLM-based command parser for natural language automation (boss mode) ----------
def parse_automation_intent(user_text: str) -> dict:
    prompt = f"""You are a PC automation assistant. Classify the user's request into an action and extract parameters. Output ONLY JSON.

Available actions:
- open_folder: params {{"path": "folder path or special name (desktop, downloads, documents, pictures, music, videos)"}}
- go_back: no params
- search_files: params {{"query": "search term", "location": optional folder}}
- move_file: params {{"source": "full path", "dest_dir": "destination folder"}}
- copy_file: params {{"source": "full path", "dest_dir": "destination folder"}}
- rename_file: params {{"path": "full path", "new_name": "new name"}}
- delete_file: params {{"path": "full path", "safe": true}}
- clean_temp: no params
- unknown: if not a valid command

Examples:
User: "open downloads folder"
Output: {{"action": "open_folder", "params": {{"path": "downloads"}}}}

User: "go back"
Output: {{"action": "go_back", "params": {{}}}}

User: "search for budget report"
Output: {{"action": "search_files", "params": {{"query": "budget report"}}}}

User: "move C:\file.txt to D:\backup"
Output: {{"action": "move_file", "params": {{"source": "C:\file.txt", "dest_dir": "D:\backup"}}}}

User: "delete temp files"
Output: {{"action": "clean_temp", "params": {{}}}}

Now parse:
{user_text}"""
    try:
        resp = call_llm([{"role": "user", "content": prompt}], max_tokens=150, temperature=0)
        start = resp.find('{')
        end = resp.rfind('}') + 1
        if start != -1 and end != -1:
            return json.loads(resp[start:end])
        return {"action": "unknown"}
    except:
        return {"action": "unknown"}

def execute_automation(action, params):
    from backend.services.automation import (
        open_folder, open_special_folder, go_back_in_explorer, search_files,
        move_file, copy_file, rename_file, delete_file, clean_temp_files
    )
    if action == "open_folder":
        path = params.get("path")
        if path in ["desktop", "downloads", "documents", "pictures", "music", "videos"]:
            return open_special_folder(path)
        else:
            return open_folder(path)
    elif action == "go_back":
        return go_back_in_explorer()
    elif action == "search_files":
        return search_files(params.get("query"), params.get("location"))
    elif action == "move_file":
        return move_file(params.get("source"), params.get("dest_dir"))
    elif action == "copy_file":
        return copy_file(params.get("source"), params.get("dest_dir"))
    elif action == "rename_file":
        return rename_file(params.get("path"), params.get("new_name"))
    elif action == "delete_file":
        return delete_file(params.get("path"), params.get("safe", True))
    elif action == "clean_temp":
        return clean_temp_files()
    else:
        return None