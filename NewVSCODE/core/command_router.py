import shlex
from typing import Dict, Callable, List, Tuple

class CommandRouter:
    def __init__(self):
        self._commands: Dict[str, Callable] = {}

    def register(self, name: str, handler: Callable) -> None:
        """Register a command handler."""
        self._commands[name.lower()] = handler

    def handle(self, raw_command: str) -> None:
        """Parse and execute a command."""
        if not raw_command.strip():
            return

        # Handle "and" composition
        if " and " in raw_command:
            parts = raw_command.split(" and ")
            for part in parts:
                self.handle(part.strip())
            return

        # Parse command name and arguments
        try:
            tokens = shlex.split(raw_command)  # handles quotes and escapes
        except ValueError as e:
            print(f"Error parsing command: {e}")
            return

        if not tokens:
            return

        cmd_name = tokens[0].lower()
        args = tokens[1:]

        if cmd_name not in self._commands:
            print(f"Unknown command: {cmd_name}")
            return

        try:
            self._commands[cmd_name](*args)
        except TypeError as e:
            print(f"Wrong arguments for '{cmd_name}': {e}")
        except Exception as e:
            print(f"Error executing '{cmd_name}': {e}")

# Global router instance
router = CommandRouter()