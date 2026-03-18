from core.command_router import handle_command

while True:
    command = input("Enter command: ")
    handle_command(command)