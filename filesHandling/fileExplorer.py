#  opening the file explorer in windows

# import os
# os.startfile("explorer")


# #  other way
# import subprocess
# subprocess.Popen("explorer")

# #  opening a specific folder in windows
# import os
# os.startfile("C:\\Users\\Aryan\\Documents")


# /// select file

# import os

# def search_file(filename):
#     os.startfile(f"explorer /select, {filename}")

# search_file("C:\\Users\\Aryan\\Documents\\file.txt")






# ////////////// create or  delete folder //////////////////////


# import os
# import shutil

# def create_folder(path):
#     os.makedirs(path, exist_ok=True)

# def delete_folder(path):
#     shutil.rmtree(path)

# # create_folder("C:\\Users\\Aryan\\Documents\\NewFolder")
# delete_folder("C:\\Users\\Aryan\\Documents\\NewFolder")





#  open a file in windows

# import os

# def open_file(path):
#     if os.path.exists(path):
#         os.startfile(path)
#     else:
#         print("File not found")

# open_file("C:\\Users\\Aryan\\Documents\\file.txt")      



# navigation commands

# import os

# def go_to_desktop():
#     os.startfile("C:\\Users\\Aryan\\Desktop")

# def go_back():
#     import pyautogui
#     pyautogui.hotkey('alt', 'left')

# go_to_desktop()







#  select files in windows explorer

# import pyautogui

# def select_all():
#     pyautogui.hotkey('ctrl', 'a')



# def select_file_at(x, y):
#     pyautogui.click(x, y)

# # select_all()
# select_file_at(500, 500)









# /////////////////////////// movement of file 


# import shutil

# def move_item(src, dest):
#     try:
#         shutil.move(src, dest)
#         print("Moved successfully")
#     except Exception as e:
#         print("Error:", e)

# move_item(r"C:\Users\Aryan\Documents\test.txt", r"C:\Users\Aryan\testing")



# ///////////  copying files

# import shutil

# def copy_file(src, dest):
#     try:
#         shutil.copy(src, dest)
#         print("File copied")
#     except Exception as e:
#         print("Error:", e)


# copy_file(r"C:\Users\Aryan\testing\test.txt",r"C:\Users\Aryan\Documents", )




# ///// copy folder 


# import shutil

# def copy_folder(src, dest):
#     try:
#         shutil.copytree(src, dest)
#         print("Folder copied")
#     except Exception as e:
#         print("Error:", e)

# copy_folder(r"C:\Users\Aryan\testing\first",
#             r"C:\Users\Aryan\Documents\first")






# ////  copy + rename file

# import shutil

# def copy_with_rename(src, dest):
#     try:
#         shutil.copy(src, dest)
#         print("Copied with new name")
#     except Exception as e:
#         print("Error:", e)

# copy_with_rename(
#     "C:\\Users\\Aryan\\testing\\first.txt",
#     "C:\\Users\\Aryan\\Documents\\newfile.txt"
# )






# //////////////// Delete Temp files


# import os
# import shutil

# def clear_temp():
#     temp_path = os.environ.get('TEMP')
    
#     for filename in os.listdir(temp_path):
#         file_path = os.path.join(temp_path, filename)
#         try:
#             if os.path.isfile(file_path) or os.path.islink(file_path):
#                 os.remove(file_path)
#             elif os.path.isdir(file_path):
#                 shutil.rmtree(file_path)
#         except:
#             pass

#     print("Temp cleaned")

# clear_temp()




# Delete PREFETCH Files (Admin Required ⚠️)


# import os

# def clear_prefetch():
#     prefetch_path = "C:\\Windows\\Prefetch"

#     for file in os.listdir(prefetch_path):
#         file_path = os.path.join(prefetch_path, file)
#         try:
#             os.remove(file_path)
#         except:
#             pass

#     print("Prefetch cleaned")

# clear_prefetch()









