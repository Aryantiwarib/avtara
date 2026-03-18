from controllers.file_controller import create_folder, create_file
from controllers.vscode_controller import open_vscode, write_text

def handle_command(command):
    command = command.lower()

    # continuous commands
    if "and" in command:
        parts = command.split("and")
        for part in parts:
            handle_command(part.strip())
        return

    if "create folder" in command:
        create_folder("my_project")

    elif "create file" in command:
        create_file("main.txt")

    elif "open vscode" in command:
        open_vscode()

    elif "write" in command:
        write_text()

    else:
        print("Command not recognized")

handle_command("create folder")
# handle_command("create file")
# handle_command("open vscode")
# handle_command("write")