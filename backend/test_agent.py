import sys
import os

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from backend.services.agent import ask_jarvis
import uuid

cid = str(uuid.uuid4())
print("User: open notepad")
res = ask_jarvis(cid, "open notepad")
print("Jarvis:", res)

print("\nUser: mute the speaker")
res = ask_jarvis(cid, "mute the speaker")
print("Jarvis:", res)
