# import os
# import subprocess

# def create_and_open_project(folder_name):
#     base_path = r"D:\NEW AVTARA\projects"
    
#     folder_path = os.path.join(base_path, folder_name)
    
#     # Create folder
#     os.makedirs(folder_path, exist_ok=True)
#     print("Folder created:", folder_path)
    
#     # Open in VS Code
#     subprocess.Popen(f'code "{folder_path}"')
#     print("Opened in VS Code")

# # Test
# create_and_open_project("my_java_project1")


























import os
import subprocess
import time
import pyautogui

def create_project(folder_name):
    base_path = r"D:\NEW AVTARA\projects"
    folder_path = os.path.join(base_path, folder_name)

    os.makedirs(folder_path, exist_ok=True)
    return folder_path

def create_file(folder_path, file_name):
    file_path = os.path.join(folder_path, file_name)
    
    with open(file_path, "w") as f:
        f.write("")
    
    return file_path

def open_in_vscode(folder_path):
    subprocess.Popen(f'code "{folder_path}"')

def write_code():
    time.sleep(3)

    code = [
        "public class Main {",
        "    public static void main(String[] args) {",
        '        System.out.println("Hello from Avatara");',
        "    }",
        "}"
    ]

    for line in code:
        pyautogui.write(line, interval=0.02)
        pyautogui.press("enter")

def run_command():
    folder = create_project("hello_project1")
    create_file(folder, "Main.java")
    open_in_vscode(folder)
    write_code()

run_command()