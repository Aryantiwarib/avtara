from pathlib import Path
from typing import Optional

class State:
    """Thread-safe state management for current folder and file."""
    def __init__(self):
        self._folder: Optional[Path] = None
        self._file: Optional[Path] = None

    @property
    def folder(self) -> Optional[Path]:
        return self._folder

    @folder.setter
    def folder(self, path: Path) -> None:
        if not path.exists():
            raise ValueError(f"Folder does not exist: {path}")
        self._folder = path

    @property
    def file(self) -> Optional[Path]:
        return self._file

    @file.setter
    def file(self, path: Path) -> None:
        if not path.exists():
            raise ValueError(f"File does not exist: {path}")
        self._file = path

    def clear_file(self) -> None:
        self._file = None

# Global singleton (can be replaced with DI later)
STATE = State()