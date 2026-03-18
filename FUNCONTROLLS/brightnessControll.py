import screen_brightness_control as sbc

def increase_brightness():
    current = sbc.get_brightness()[0]
    sbc.set_brightness(min(current + 10, 100))
    print("Brightness Increased")

def decrease_brightness():
    current = sbc.get_brightness()[0]
    sbc.set_brightness(max(current - 10, 0))
    print("Brightness Decreased")

# Test
increase_brightness()
# decrease_brightness()