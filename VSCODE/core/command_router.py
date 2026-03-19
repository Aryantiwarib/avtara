from controllers.file_controller import create_folder, create_file
from controllers.vscode_controller import open_vscode, write_text

def handle_command(command):
    command = command.lower()

    if "and" in command:
        parts = command.split("and")
        for part in parts:
            handle_command(part.strip())
        return

    if "create folder" in command:
        create_folder("my_project")

    elif "create file" in command:
        # 🔥 extract filename
        parts = command.split("create file")
        filename = parts[1].strip() if len(parts) > 1 else "main.txt"

        create_file(filename)

    elif "write" in command:
        write_text()

# handle_command("create folder")
# handle_command("create file")
# handle_command("open vscode")
# handle_command("write")