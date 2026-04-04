from pathlib import Path
from typing import Optional

class FileService:
    @staticmethod
    def create_folder(path: Path) -> None:
        path.mkdir(parents=True, exist_ok=True)

    @staticmethod
    def create_file(file_path: Path, content: str = "") -> None:
        """Create a new file, optionally with initial content."""
        file_path.write_text(content, encoding="utf-8")

    @staticmethod
    def write_to_file(file_path: Path, content: str, append: bool = True) -> None:
        """Write or append text to a file."""
        mode = "a" if append else "w"
        with open(file_path, mode, encoding="utf-8") as f:
            f.write(content)
            if not content.endswith('\n'):
                f.write('\n')