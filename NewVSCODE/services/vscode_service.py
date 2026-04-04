import subprocess
from pathlib import Path

class VSCodeService:
    @staticmethod
    def open_folder(folder_path: Path) -> None:
        """Open a folder in VS Code."""
        subprocess.Popen(['code', str(folder_path)])

    @staticmethod
    def open_file(file_path: Path) -> None:
        """Open a file in VS Code."""
        subprocess.Popen(['code', str(file_path)])

    @staticmethod
    def open_file_at_line(file_path: Path, line: int = 1) -> None:
        """Open a file and jump to a specific line."""
        subprocess.Popen(['code', '--goto', f'{file_path}:{line}'])