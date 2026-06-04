from langchain_core.tools import tool
from backend.services import system_control, automation, vscode_automation

# System Control Tools
@tool
def increase_volume(step: float = 0.1) -> str:
    """Increase the system volume."""
    return system_control.increase_volume(step)

@tool
def decrease_volume(step: float = 0.1) -> str:
    """Decrease the system volume."""
    return system_control.decrease_volume(step)

@tool
def set_volume(percent: int) -> str:
    """Set the system volume to a specific percentage (0-100)."""
    return system_control.set_volume(percent)

@tool
def toggle_mute(mute: bool) -> str:
    """Mute or unmute the system volume. Set mute to True to mute, False to unmute."""
    if mute:
        return system_control.mute()
    return system_control.unmute()

@tool
def set_brightness(percent: int) -> str:
    """Set the screen brightness to a specific percentage (0-100)."""
    return system_control.set_brightness(percent)

@tool
def toggle_wifi(turn_on: bool) -> str:
    """Turn the system Wi-Fi on or off."""
    if turn_on:
        return system_control.turn_wifi_on()
    return system_control.turn_wifi_off()

@tool
def toggle_bluetooth(turn_on: bool) -> str:
    """Turn the system Bluetooth on or off."""
    if turn_on:
        return system_control.turn_bluetooth_on()
    return system_control.turn_bluetooth_off()

# Automation Tools
@tool
def control_media(action: str) -> str:
    """Control media playback. Allowed actions: play, pause, next, previous."""
    return automation.control_media(action)

@tool
def get_system_health() -> str:
    """Check the system health including CPU usage, RAM usage, and Battery status."""
    return automation.get_system_health()

@tool
def open_application(app_name: str) -> str:
    """Open a common application by name (e.g., chrome, notepad, spotify)."""
    return automation.open_application(app_name)

@tool
def take_screenshot() -> str:
    """Take a screenshot of the user's current screen and return context."""
    return automation.take_screenshot()

@tool
def search_files(query: str) -> str:
    """Search for files on the computer."""
    return automation.search_files(query)

# VSCode Automation Tools
@tool
def create_folder(folder_name: str) -> str:
    """Create a new folder in the current working directory."""
    return vscode_automation.create_folder(folder_name)

@tool
def create_file(filename: str, content: str = "") -> str:
    """Create a new file with optional initial content."""
    return vscode_automation.create_file(filename, content)

@tool
def open_folder_in_vscode() -> str:
    """Open the current folder in VS Code."""
    return vscode_automation.open_current_folder_in_vscode()

@tool
def generate_and_write_code(description: str, filename: str = None) -> str:
    """Generate code based on a description and write it to a file."""
    return vscode_automation.write_code_from_description(description, filename)

# List of all tools to bind to the agent
all_tools = [
    increase_volume, decrease_volume, set_volume, toggle_mute,
    set_brightness, toggle_wifi, toggle_bluetooth,
    control_media, get_system_health, open_application, take_screenshot, search_files,
    create_folder, create_file, open_folder_in_vscode, generate_and_write_code
]
