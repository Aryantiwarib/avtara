# #  Turn on Wi-Fi 

# import os

# os.system("netsh interface set interface Wi-Fi enabled")


# Turn off Wi-Fi

import ctypes
import sys
import os
import subprocess

def is_admin():
    return ctypes.windll.shell32.IsUserAnAdmin()

def get_wifi_state():
    result = subprocess.check_output("netsh interface show interface", shell=True).decode()
    
    for line in result.split("\n"):
        if "Wi-Fi" in line:
            if "Connected" in line or "Enabled" in line:
                return "on"
            else:
                return "off"
    return "unknown"

def turn_wifi_on():
    os.system("netsh interface set interface Wi-Fi enabled")
    print("WiFi turned ON")

def turn_wifi_off():
    os.system("netsh interface set interface Wi-Fi disabled")
    print("WiFi turned OFF")

def toggle_wifi():
    state = get_wifi_state()
    print("Current WiFi state:", state)

    if state == "on":
        turn_wifi_off()
    elif state == "off":
        turn_wifi_on()
    else:
        print("Could not detect WiFi state")

def run():
    toggle_wifi()

if __name__ == "__main__":
    if not is_admin():
        ctypes.windll.shell32.ShellExecuteW(
            None, "runas", sys.executable, " ".join(sys.argv), None, 1
        )
    else:
        run()