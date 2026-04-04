#!/usr/bin/env python3
"""
AI‑agent friendly CLI to create folders/files and write code directly to disk.
No mouse focus needed.
"""

from core.command_router import router
from controllers.file_controller import create_folder, create_file, write_to_file, set_current_file
from controllers.vscode_controller import open_current_folder, open_current_file

# Register all commands
router.register("create_folder", create_folder)   # alias: create folder
router.register("create_file", create_file)       # alias: create file
router.register("write", write_to_file)           # alias: write
router.register("set_file", set_current_file)     # manually change current file
router.register("open_folder", open_current_folder)
router.register("open_file", open_current_file)

# Also register with spaces (optional convenience)
router.register("create folder", create_folder)
router.register("create file", create_file)

def main():
    print("Agent-ready command interface. Type 'exit' to quit.")
    while True:
        try:
            cmd = input("> ").strip()
            if cmd.lower() in ("exit", "quit"):
                break
            router.handle(cmd)
        except KeyboardInterrupt:
            print("\nGoodbye.")
            break

if __name__ == "__main__":
    main()