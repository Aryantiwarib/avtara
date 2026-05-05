# import pywhatkit

# pywhatkit.sendwhatmsg(
#     "+919389414662",  # phone number with country code
#     "ram ram 🤖",
#     19,2  # hour, minute (24hr format)
# )



# //// desktop app control 
import subprocess
import time
import pyautogui
import pyperclip
import pygetwindow as gw

pyautogui.FAILSAFE = True

def open_whatsapp():
    subprocess.Popen("start whatsapp", shell=True)


def wait_and_focus_whatsapp(timeout=15):
    start = time.time()

    while time.time() - start < timeout:
        windows = gw.getWindowsWithTitle("WhatsApp")
        if windows:
            win = windows[0]
            try:
                win.restore()
                win.activate()
                time.sleep(1)
                return True
            except:
                pass
        time.sleep(1)

    return False


def send_whatsapp_visible(name, message):
    open_whatsapp()

    if not wait_and_focus_whatsapp():
        print("❌ WhatsApp not found")
        return

    # 🔒 Double focus safety
    pyautogui.click(500, 500)  # click center of window
    time.sleep(1)

    # 🔍 Search contact
    pyautogui.hotkey('ctrl', 'k')
    time.sleep(1)

    pyautogui.write(name, interval=0.05)
    time.sleep(2)

    pyautogui.press('down')
    pyautogui.press('enter')

    time.sleep(1)

    # 📩 Send message (clipboard = stable)
    pyperclip.copy(message)
    pyautogui.hotkey('ctrl', 'v')
    pyautogui.press('enter')


# TEST
send_whatsapp_visible("Pavan (Honors)", "automation fixed 🚀")