# import os
# import subprocess
# import time
# import pyautogui


# def handle_command(command):
#     command = command.lower()

#     # MULTI COMMAND (continuous)
#     if "and" in command:
#         parts = command.split("and")
#         for part in parts:
#             handle_command(part.strip())
#         return

#     # SINGLE COMMAND
#     if "create folder" in command:
#         create_folder("my_project")

#     elif "create file" in command:
#         create_file("main.txt")

#     elif "open vscode" in command:
#         open_vscode()

#     elif "write" in command:
#         write_code()

#     else:
#         print("Command not recognized")