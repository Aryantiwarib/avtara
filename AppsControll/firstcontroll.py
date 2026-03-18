
import subprocess

APPS = {
    "chrome": r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    "notepad": "notepad",
    "calculator": "calc"
}

def open_app(app_name):
    app = APPS.get(app_name)

    if app:
        subprocess.Popen(app)
        print(f"{app_name} opened")
    else:
        print("App not found")

# Test
open_app("chrome")