from state.state import STATE
from services.vscode_service import VSCodeService

vscode = VSCodeService()

def open_current_folder() -> None:
    """Open the current folder in VS Code."""
    if STATE.folder is None:
        print("No folder selected.")
        return
    vscode.open_folder(STATE.folder)
    print(f"Opened folder: {STATE.folder}")

def open_current_file() -> None:
    """Open the current file in VS Code."""
    if STATE.file is None:
        print("No file selected.")
        return
    vscode.open_file(STATE.file)
    print(f"Opened file: {STATE.file}")