import subprocess
import time
import pyautogui

def open_terminal_and_run():
    # Open folder in VS Code
    subprocess.Popen('code "D:\\NEW AVTARA\\projects\\test_project"')

    time.sleep(3)

    # Open terminal
    pyautogui.hotkey("ctrl", "`")

    time.sleep(1)

    # Run command
    pyautogui.write("dir")
    pyautogui.press("enter")

open_terminal_and_run()