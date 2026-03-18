import subprocess
import time
import pyautogui
from state.state import STATE

def open_vscode():
    if not STATE["folder"]:
        print("No folder selected")
        return
    
    subprocess.Popen(f'code "{STATE["folder"]}"')

def write_text():
    if not STATE["file"]:
        print("No file selected")
        return
    
    import time
    import pyautogui

    time.sleep(3)

    # Focus editor
    pyautogui.hotkey("ctrl", "1")

    time.sleep(1)

    pyautogui.write("Hello from Avatara", interval=0.02)