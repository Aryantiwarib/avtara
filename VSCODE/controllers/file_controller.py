import os
import subprocess
from state.state import STATE
from utils.config import BASE_PATH

def create_folder(name):
    path = os.path.join(BASE_PATH, name)
    os.makedirs(path, exist_ok=True)

    STATE["folder"] = path
    print("Folder created:", path)

    # 🔥 Open folder in VS Code immediately
    subprocess.Popen(f'code "{path}"')

def create_file(filename):
    if not STATE["folder"]:
        print("No folder selected")
        return

    import os
    import subprocess

    file_path = os.path.join(STATE["folder"], filename)

    # create file
    open(file_path, "w").close()

    STATE["file"] = file_path
    print("File created:", file_path)

    # 🔥 open file in VS Code
    subprocess.Popen(f'code "{file_path}"')