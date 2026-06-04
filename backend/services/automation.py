# backend/services/automation.py

import os
import subprocess
import shutil

def open_folder(path: str) -> str:
    try:
        subprocess.Popen(f'explorer "{path}"')
        return f"Opened folder: {path}"
    except Exception as e:
        return f"Failed to open folder: {e}"

def open_special_folder(folder_name: str) -> str:
    special = {
        "desktop": os.path.join(os.path.expanduser("~"), "Desktop"),
        "downloads": os.path.join(os.path.expanduser("~"), "Downloads"),
        "documents": os.path.join(os.path.expanduser("~"), "Documents"),
        "pictures": os.path.join(os.path.expanduser("~"), "Pictures"),
        "music": os.path.join(os.path.expanduser("~"), "Music"),
        "videos": os.path.join(os.path.expanduser("~"), "Videos")
    }
    folder = special.get(folder_name.lower())
    if folder and os.path.exists(folder):
        subprocess.Popen(f'explorer "{folder}"')
        return f"Opened {folder_name} folder"
    return f"Folder {folder_name} not found"

def go_back_in_explorer() -> str:
    try:
        import pyautogui
        pyautogui.hotkey('alt', 'up')
        return "Went back to parent folder"
    except:
        return "Could not navigate back (pyautogui not installed)"

def search_files(query: str, location: str = None) -> str:
    if location:
        search_path = f'search-ms:query={query}&crumb=location:{location}'
    else:
        search_path = f'search-ms:query={query}'
    subprocess.Popen(f'explorer "{search_path}"')
    return f"Searching for {query}"

def move_file(source: str, dest_dir: str) -> str:
    try:
        shutil.move(source, dest_dir)
        return f"Moved {source} to {dest_dir}"
    except Exception as e:
        return f"Move failed: {e}"

def copy_file(source: str, dest_dir: str) -> str:
    try:
        shutil.copy2(source, dest_dir)
        return f"Copied {source} to {dest_dir}"
    except Exception as e:
        return f"Copy failed: {e}"

def rename_file(path: str, new_name: str) -> str:
    try:
        dirname = os.path.dirname(path)
        new_path = os.path.join(dirname, new_name)
        os.rename(path, new_path)
        return f"Renamed to {new_name}"
    except Exception as e:
        return f"Rename failed: {e}"

def delete_file(path: str, safe: bool = True) -> str:
    try:
        if safe:
            from send2trash import send2trash
            send2trash(path)
            return f"Moved {path} to recycle bin"
        else:
            os.remove(path)
            return f"Deleted {path}"
    except ImportError:
        os.remove(path)
        return f"Deleted {path} (permanently)"
    except Exception as e:
        return f"Delete failed: {e}"

def clean_temp_files() -> str:
    temp_paths = [
        os.environ.get('TEMP', ''),
        os.environ.get('TMP', ''),
        os.path.join(os.environ.get('USERPROFILE', ''), 'AppData\\Local\\Temp')
    ]
    deleted = 0
    for temp in temp_paths:
        if temp and os.path.exists(temp):
            for root, dirs, files in os.walk(temp):
                for file in files:
                    try:
                        os.remove(os.path.join(root, file))
                        deleted += 1
                    except:
                        pass
    return f"Cleaned {deleted} temporary files"

def take_screenshot() -> str:
    try:
        from PIL import ImageGrab
        import base64
        import io
        screenshot = ImageGrab.grab()
        buffered = io.BytesIO()
        screenshot.save(buffered, format="JPEG")
        img_str = base64.b64encode(buffered.getvalue()).decode()
        return f"Screenshot taken. Here is the context in base64: {img_str[:50]}... (omitted for size)"
    except Exception as e:
        return f"Failed to take screenshot: {e}"

def control_media(action: str) -> str:
    """Control media playback (play/pause/next/prev)."""
    import pyautogui
    actions = {
        "play": "playpause",
        "pause": "playpause",
        "next": "nexttrack",
        "previous": "prevtrack",
        "prev": "prevtrack"
    }
    key = actions.get(action.lower())
    if key:
        pyautogui.press(key)
        return f"Executed media command: {action}"
    return f"Unknown media action: {action}"

def get_system_health() -> str:
    """Return CPU, RAM, and Battery status."""
    import psutil
    cpu = psutil.cpu_percent(interval=0.5)
    ram = psutil.virtual_memory().percent
    battery = psutil.sensors_battery()
    bat_str = f"Battery is at {battery.percent}% {'(Charging)' if battery.power_plugged else '(Not plugged in)'}." if battery else "No battery detected."
    return f"CPU: {cpu}%, RAM: {ram}%. {bat_str}"

def open_application(app_name: str) -> str:
    """Open common applications."""
    import subprocess
    apps = {
        "chrome": "start chrome",
        "notepad": "notepad",
        "calculator": "calc",
        "explorer": "explorer",
        "spotify": "start spotify"
    }
    cmd = apps.get(app_name.lower())
    if cmd:
        subprocess.Popen(cmd, shell=True)
        return f"Opened {app_name}"
    return f"Application {app_name} not found in shortcuts."