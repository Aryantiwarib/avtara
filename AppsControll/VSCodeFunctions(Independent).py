STATE = {
    "folder": None,
    "file": None
}

import os
import subprocess
import time
import pyautogui

BASE_PATH = r"D:\NEW AVTARA\projects"

def create_folder(name):
    path = os.path.join(BASE_PATH, name)
    os.makedirs(path, exist_ok=True)
    STATE["folder"] = path
    print("Folder created:", path)

def create_file(name):
    if not STATE["folder"]:
        print("No folder selected")
        return
    
    file_path = os.path.join(STATE["folder"], name)
    open(file_path, "w").close()
    STATE["file"] = file_path
    print("File created:", file_path)

def open_vscode():
    if not STATE["folder"]:
        print("No folder selected")
        return
    
    subprocess.Popen(f'code "{STATE["folder"]}"')

def write_code():
    if not STATE["file"]:
        print("No file selected")
        return
    
    time.sleep(3)
    
    pyautogui.write("Hello from Avatara", interval=0.02)