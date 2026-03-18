from pycaw.pycaw import AudioUtilities, IAudioEndpointVolume
from ctypes import cast, POINTER
from comtypes import CLSCTX_ALL

def get_volume_obj():
    devices = AudioUtilities.GetSpeakers()
    interface = devices.Activate(
        IAudioEndpointVolume._iid_, CLSCTX_ALL, None
    )
    volume = cast(interface, POINTER(IAudioEndpointVolume))
    return volume

def increase_volume():
    vol = get_volume_obj()
    current = vol.GetMasterVolumeLevelScalar()
    vol.SetMasterVolumeLevelScalar(min(current + 0.1, 1.0), None)
    print("Volume Increased")

def decrease_volume():
    vol = get_volume_obj()
    current = vol.GetMasterVolumeLevelScalar()
    vol.SetMasterVolumeLevelScalar(max(current - 0.1, 0.0), None)
    print("Volume Decreased")

def mute():
    vol = get_volume_obj()
    vol.SetMute(1, None)
    print("Muted")

def unmute():
    vol = get_volume_obj()
    vol.SetMute(0, None)
    print("Unmuted")

# Test
# increase_volume()
# decrease_volume()
# mute()
# unmute()