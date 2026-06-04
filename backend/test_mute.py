import sys
import os

# Add the parent directory to sys.path to allow imports from backend
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from backend.services.system_control import mute
try:
    print(mute())
except Exception as e:
    print(f"ERROR: {e}")
