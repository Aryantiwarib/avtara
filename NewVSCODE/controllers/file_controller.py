from pathlib import Path
from state.state import STATE
from services.file_service import FileService
from services.vscode_service import VSCodeService

fs = FileService()
vscode = VSCodeService()

def create_folder(folder_name: str) -> None:
    """Create a folder and set as current folder."""
    path = Path(folder_name).resolve()
    fs.create_folder(path)
    STATE.folder = path
    print(f"Folder created: {path}")
    # Optional: auto-open in VS Code
    vscode.open_folder(path)

def create_file(filename: str, initial_content: str = "") -> None:
    """Create a file inside the current folder."""
    if STATE.folder is None:
        print("No folder selected. Use 'create folder <name>' first.")
        return

    file_path = STATE.folder / filename
    fs.create_file(file_path, initial_content)
    STATE.file = file_path
    print(f"File created: {file_path}")
    # Optional: auto-open file in VS Code
    vscode.open_file(file_path)

def write_to_file(content: str, append: bool = True) -> None:
    """Write or append content to the currently selected file."""
    if STATE.file is None:
        print("No file selected. Use 'create file <name>' first.")
        return

    fs.write_to_file(STATE.file, content, append=append)
    print(f"Written to {STATE.file.name}: {content.strip()}")

def set_current_file(file_path: str) -> None:
    """Manually set the current file (must exist)."""
    path = Path(file_path).resolve()
    if not path.exists():
        print(f"File does not exist: {path}")
        return
    STATE.file = path
    print(f"Current file set to: {path}")