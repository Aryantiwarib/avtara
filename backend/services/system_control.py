import screen_brightness_control as sbc
from pycaw.pycaw import AudioUtilities, IAudioEndpointVolume
from ctypes import cast, POINTER
from comtypes import CLSCTX_ALL
import subprocess
import os
import ctypes
import re

# ------------------------ Volume ------------------------
def get_volume_obj():
    devices = AudioUtilities.GetSpeakers()
    interface = devices.Activate(IAudioEndpointVolume._iid_, CLSCTX_ALL, None)
    return cast(interface, POINTER(IAudioEndpointVolume))

def increase_volume(step=0.1):
    vol = get_volume_obj()
    current = vol.GetMasterVolumeLevelScalar()
    new_val = min(current + step, 1.0)
    vol.SetMasterVolumeLevelScalar(new_val, None)
    return f"Volume increased to {int(new_val * 100)}%"

def decrease_volume(step=0.1):
    vol = get_volume_obj()
    current = vol.GetMasterVolumeLevelScalar()
    new_val = max(current - step, 0.0)
    vol.SetMasterVolumeLevelScalar(new_val, None)
    return f"Volume decreased to {int(new_val * 100)}%"

def set_volume(percent):
    percent = max(0, min(100, percent))
    vol = get_volume_obj()
    vol.SetMasterVolumeLevelScalar(percent / 100.0, None)
    return f"Volume set to {percent}%"

def mute():
    vol = get_volume_obj()
    vol.SetMute(1, None)
    return "Volume muted"

def unmute():
    vol = get_volume_obj()
    vol.SetMute(0, None)
    return "Volume unmuted"

# ------------------------ Brightness ------------------------
def increase_brightness(step=10):
    current = sbc.get_brightness()[0]
    new_val = min(current + step, 100)
    sbc.set_brightness(new_val)
    return f"Brightness increased to {new_val}%"

def decrease_brightness(step=10):
    current = sbc.get_brightness()[0]
    new_val = max(current - step, 0)
    sbc.set_brightness(new_val)
    return f"Brightness decreased to {new_val}%"

def set_brightness(percent):
    percent = max(0, min(100, percent))
    sbc.set_brightness(percent)
    return f"Brightness set to {percent}%"

# ------------------------ Wi‑Fi ------------------------
def is_admin():
    try:
        return ctypes.windll.shell32.IsUserAnAdmin()
    except:
        return False

def get_wifi_state():
    try:
        result = subprocess.check_output("netsh interface show interface", shell=True, stderr=subprocess.DEVNULL).decode()
        for line in result.split("\n"):
            if "Wi-Fi" in line or "WLAN" in line:
                if "Enabled" in line:
                    return "on"
                elif "Disabled" in line:
                    return "off"
        return "unknown"
    except Exception:
        return "unknown"

def open_wifi_settings():
    os.system("start ms-settings:network")
    return "Opening Wi‑Fi settings"

def turn_wifi_on():
    if not is_admin():
        return "Wi‑Fi cannot be turned on without administrator privileges. Opening Wi‑Fi settings instead. " + open_wifi_settings()
    try:
        subprocess.run("netsh interface set interface Wi-Fi enabled", shell=True, check=True)
        return "Wi‑Fi turned on"
    except Exception as e:
        return f"Failed to turn on Wi‑Fi: {str(e)}"

def turn_wifi_off():
    if not is_admin():
        return "Wi‑Fi cannot be turned off without administrator privileges. Opening Wi‑Fi settings instead. " + open_wifi_settings()
    try:
        subprocess.run("netsh interface set interface Wi-Fi disabled", shell=True, check=True)
        return "Wi‑Fi turned off"
    except Exception as e:
        return f"Failed to turn off Wi‑Fi: {str(e)}"

def toggle_wifi():
    state = get_wifi_state()
    if state == "on":
        return turn_wifi_off()
    elif state == "off":
        return turn_wifi_on()
    else:
        return open_wifi_settings()

# ------------------------ Bluetooth ------------------------
def turn_bluetooth_on():
    try:
        subprocess.run("powershell -Command \"Enable-PnpDevice -InstanceId (Get-PnpDevice -Class Bluetooth | Where-Object {$_.FriendlyName -like '*Bluetooth*' -and $_.FriendlyName -notlike '*Radio*'} | Select-Object -First 1).InstanceId -Confirm:$false\"", shell=True, check=True)
        return "Bluetooth turned on"
    except Exception as e:
        return f"Failed to turn on Bluetooth: {str(e)}"

def turn_bluetooth_off():
    try:
        subprocess.run("powershell -Command \"Disable-PnpDevice -InstanceId (Get-PnpDevice -Class Bluetooth | Where-Object {$_.FriendlyName -like '*Bluetooth*' -and $_.FriendlyName -notlike '*Radio*'} | Select-Object -First 1).InstanceId -Confirm:$false\"", shell=True, check=True)
        return "Bluetooth turned off"
    except Exception as e:
        return f"Failed to turn off Bluetooth: {str(e)}"

def toggle_bluetooth():
    try:
        result = subprocess.check_output("powershell -Command \"(Get-PnpDevice -Class Bluetooth | Where-Object {$_.FriendlyName -like '*Bluetooth*' -and $_.FriendlyName -notlike '*Radio*'} | Select-Object -First 1).Status\"", shell=True).decode().strip()
        if result == "OK":
            return turn_bluetooth_off()
        else:
            return turn_bluetooth_on()
    except Exception as e:
        return f"Failed to toggle Bluetooth: {str(e)}"

def open_bluetooth_settings():
    os.system("start ms-settings:bluetooth")
    return "Opening Bluetooth settings"

# ------------------------ Localization Helper ------------------------
def localize_response(english_msg, lang):
    if lang != "hi":
        return english_msg

    mapping = {
        "Volume increased to {percent}%": "वॉल्यूम बढ़ाकर {percent}% किया गया",
        "Volume decreased to {percent}%": "वॉल्यूम घटाकर {percent}% किया गया",
        "Volume set to {percent}%": "वॉल्यूम {percent}% पर सेट किया गया",
        "Volume muted": "वॉल्यूम म्यूट कर दिया गया",
        "Volume unmuted": "वॉल्यूम अनम्यूट कर दिया गया",
        "Brightness increased to {percent}%": "चमक बढ़ाकर {percent}% की गई",
        "Brightness decreased to {percent}%": "चमक घटाकर {percent}% की गई",
        "Brightness set to {percent}%": "चमक {percent}% पर सेट की गई",
        "Wi‑Fi turned on": "वाई-फाई चालू किया गया",
        "Wi‑Fi turned off": "वाई-फाई बंद किया गया",
        "Opening Wi‑Fi settings": "वाई-फाई सेटिंग्स खोली जा रही हैं",
        "Wi‑Fi cannot be turned on without administrator privileges. Opening Wi‑Fi settings instead. Opening Wi‑Fi settings": "वाई-फाई चालू करने के लिए व्यवस्थापक विशेषाधिकार की आवश्यकता है। वाई-फाई सेटिंग्स खोली जा रही हैं।",
        "Wi‑Fi cannot be turned off without administrator privileges. Opening Wi‑Fi settings instead. Opening Wi‑Fi settings": "वाई-फाई बंद करने के लिए व्यवस्थापक विशेषाधिकार की आवश्यकता है। वाई-फाई सेटिंग्स खोली जा रही हैं।",
        "Bluetooth turned on": "ब्लूटूथ चालू किया गया",
        "Bluetooth turned off": "ब्लूटूथ बंद किया गया",
        "Opening Bluetooth settings": "ब्लूटूथ सेटिंग्स खोली जा रही हैं",
    }

    for eng_pattern, hin in mapping.items():
        if eng_pattern in english_msg:
            if "{percent}" in eng_pattern:
                match = re.search(r'\d+', english_msg)
                if match:
                    return hin.replace("{percent}", match.group())
            return hin
    return english_msg