import pyttsx3
import threading
import pythoncom

def _speak_thread(text):
    pythoncom.CoInitialize()
    engine = pyttsx3.init()
    engine.setProperty("rate", 180)
    engine.say(text)
    engine.runAndWait()

def speak(text):
    t = threading.Thread(target=_speak_thread, args=(text,))
    t.daemon = True
    t.start()