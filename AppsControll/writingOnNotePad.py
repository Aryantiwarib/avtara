"""
🧠 How It Works
Python → opens app → waits → simulates keyboard typing

pywinauto  more better than pyautogui for controlling apps but pyautogui is more simple and easy to use for basic tasks like typing and clicking

"""

# import subprocess
# import time
# import pyautogui

# # Open Notepad
# subprocess.Popen("notepad")

# # Wait for Notepad to open
# time.sleep(2)

# # Type text
# pyautogui.write("Hello Aryan, Avatara is working!", interval=0.05)




# import subprocess
# import time
# import pyautogui

# def open_notepad_and_write():
#     subprocess.Popen("notepad")
#     time.sleep(2)

#     pyautogui.write("Hello, this is Avatara!", interval=0.05)
#     pyautogui.press("enter")
#     pyautogui.write("System automation is working perfectly 🚀")

# open_notepad_and_write()






# ////////////////// pywinauto version

import subprocess
import time
import pyautogui

# Open Notepad  
subprocess.Popen("notepad.exe")

# Wait for it to open
time.sleep(2)

# Type text (reliable)
pyautogui.write("Hello from Avatara!", interval=0.05)


"""
❗ When to use pywinauto?
👉 Only for:
Old apps (Win32)
System dialogs
Controlled environments
"""