import os
import subprocess
import re
from pathlib import Path
from typing import Optional

# Session state
_current_folder: Optional[Path] = None
_current_file: Optional[Path] = None
_project_root: Optional[Path] = None

def set_project_root(path: str) -> str:
    """Set the base directory for all operations."""
    global _project_root, _current_folder
    p = Path(path).resolve()
    if not p.exists():
        return f"Error: Path does not exist: {p}"
    if not p.is_dir():
        return f"Error: Path is not a directory: {p}"
    _project_root = p
    _current_folder = p
    return f"Project root set to {p}. Current folder is now {p}"

def get_current_folder() -> Path:
    """Return the current working folder. Defaults to C:\ if nothing set."""
    if _current_folder:
        return _current_folder
    if _project_root:
        return _project_root
    # Default to C:\ (or current working directory of the Python process)
    default = Path("D:/testingAVA").resolve()
    if default.exists():
        return default
    return Path.cwd()

def extract_name(text: str) -> str:
    """Extract clean folder/filename from natural language."""
    # Remove common prefixes
    prefixes = ["create folder", "make folder", "create file", "make file", 
                "folder with name", "file with name", "with name", "named",
                "go into", "enter folder", "inside", "switch to folder", "switch folder"]
    lower_text = text.lower()
    for p in prefixes:
        if lower_text.startswith(p):
            text = text[len(p):].strip()
    # Remove quotes
    text = text.strip().strip('"').strip("'")
    # Take first word only? No, keep all but remove stop words at the end
    stop_words = ["in", "inside", "under", "at", "to"]
    words = text.split()
    clean = []
    for w in words:
        if w.lower() in stop_words:
            break
        clean.append(w)
    return " ".join(clean) if clean else text

def create_folder(folder_name: str) -> str:
    """Create a folder inside the current folder."""
    base = get_current_folder()
    clean_name = extract_name(folder_name)
    folder_path = base / clean_name
    try:
        folder_path.mkdir(parents=True, exist_ok=False)
        return f"Folder created: {folder_path}"
    except FileExistsError:
        return f"Folder already exists: {folder_path}"
    except Exception as e:
        return f"Failed to create folder: {e}"

def create_file(filename: str, initial_content: str = "") -> str:
    """Create a file inside the current folder."""
    current = get_current_folder()
    clean_name = extract_name(filename)
    file_path = current / clean_name
    try:
        # Ensure parent directory exists
        file_path.parent.mkdir(parents=True, exist_ok=True)
        file_path.write_text(initial_content, encoding="utf-8")
        global _current_file
        _current_file = file_path
        return f"File created: {file_path}"
    except Exception as e:
        return f"Failed to create file: {e}"

def write_to_file(content: str, append: bool = True) -> str:
    """Write or append content to the currently selected file."""
    if _current_file is None:
        return "No file selected. Use 'create file' or 'set file' first."
    try:
        mode = "a" if append else "w"
        with open(_current_file, mode, encoding="utf-8") as f:
            f.write(content)
            if not content.endswith('\n'):
                f.write('\n')
        return f"Written to {_current_file.name}"
    except Exception as e:
        return f"Failed to write: {e}"

def open_current_folder_in_vscode() -> str:
    folder = get_current_folder()
    try:
        subprocess.Popen(['code', str(folder)])
        return f"Opened {folder} in VS Code"
    except Exception as e:
        return f"Failed to open VS Code: {e}"

def open_current_file_in_vscode() -> str:
    if _current_file is None:
        return "No file selected."
    try:
        subprocess.Popen(['code', str(_current_file)])
        return f"Opened {_current_file} in VS Code"
    except Exception as e:
        return f"Failed to open VS Code: {e}"

def set_current_file(path: str) -> str:
    p = Path(path).resolve()
    if not p.is_file():
        return f"File does not exist: {p}"
    global _current_file
    _current_file = p
    return f"Current file set to {p}"

# Navigation commands
def go_into_folder(folder_name: str) -> str:
    current = get_current_folder()
    target = current / extract_name(folder_name)
    if not target.exists():
        return f"Folder does not exist: {target}"
    if not target.is_dir():
        return f"Path is not a folder: {target}"
    global _current_folder
    _current_folder = target
    return f"Now inside: {target}"

def go_back() -> str:
    current = get_current_folder()
    if _project_root and current == _project_root:
        return "Already at project root. Cannot go back further."
    parent = current.parent
    if _project_root and parent == _project_root.parent:
        parent = _project_root
    global _current_folder
    _current_folder = parent
    return f"Went back to: {parent}"

def switch_to_folder(folder_path: str) -> str:
    p = Path(folder_path).resolve()
    if not p.exists():
        return f"Folder does not exist: {p}"
    if not p.is_dir():
        return f"Path is not a folder: {p}"
    global _current_folder
    _current_folder = p
    return f"Switched to folder: {p}"

def get_current_path() -> str:
    return str(get_current_folder())

# Code generation (no speech for the code itself)
def generate_code(prompt: str, language: str = "python") -> str:
    """Generate code using Groq LLM."""
    from backend.services.llm import call_llm
    system_msg = f"You are a coding assistant. Output ONLY raw {language} code, no explanations, no markdown."
    user_msg = f"Write {language} code to: {prompt}"
    messages = [
        {"role": "system", "content": system_msg},
        {"role": "user", "content": user_msg}
    ]
    code = call_llm(messages, max_tokens=1000, temperature=0.2)
    # Remove markdown code fences
    code = re.sub(r'^```\w*\n?', '', code)
    code = re.sub(r'\n?```$', '', code)
    return code.strip()

def write_code_from_description(description: str, filename: str = None) -> str:
    """Generate code and write to file. If filename is None, use current file or create new."""
    current = get_current_folder()
    
    # If no filename provided, try to use the current file
    if not filename:
        global _current_file
        if _current_file and _current_file.parent == current:
            filename = _current_file.name
        else:
            # Create a new file with auto name
            lang = "python"
            if "javascript" in description.lower() or "js" in description.lower():
                lang = "javascript"
            elif "java" in description.lower():
                lang = "java"
            ext_map = {"python": ".py", "javascript": ".js", "java": ".java", "html": ".html"}
            ext = ext_map.get(lang, ".txt")
            filename = f"generated_code{ext}"
    
    # Generate code
    code = generate_code(description, lang)
    file_path = current / filename
    file_path.write_text(code, encoding="utf-8")
    _current_file = file_path
    return f"Done writing the {lang} code to {filename}"