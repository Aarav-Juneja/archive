from tkinter import messagebox, simpledialog, Tk
from random import choice
import string

def encrypt(message):
    encrypted_list = []
    for counter in range(len(message)):
        encrypted_list.append(message[counter])
        encrypted_list.append(choice(fake_letters))
    new_message = ''.join(encrypted_list)
    return new_message

def decrypt(message):
    even_letters = get_even_letters(message)
    new_message = ''.join(even_letters)
    return new_message

def is_even(number):
    return number % 2 == 0

def get_even_letters(message):
    even_letters = []
    for counter in range(len(message)):
        if is_even(counter):
            even_letters.append(message[counter])
    return even_letters

def get_odd_letters(message):
    odd_letters = []
    for counter in range(len(message)):
        if not is_even(counter):
            odd_letters.append(message[counter])
    return odd_letters

def swap_letters(message):
    letter_list = []
    if not is_even(len(message)):
        message = message+'x'
    even_letters = get_even_letters(message)
    odd_letters = get_odd_letters(message)
    for counter in range(int(len(message)/2)):
        letter_list.append(odd_letters[counter])
        letter_list.append(even_letters[counter])
    new_message = ''.join(letter_list)
    return new_message

def get_task():
    task = simpledialog.askstring('Task', "Do you want to encrypt or decrypt?")
    return task

def get_message():
    message = simpledialog.askstring('Message', 'Enter the secret message: ')
    return message

def get_salt():
    for i in range(0, 10):
        choice(fake_letters)
        result.append(choice(fake_letters))
    return ''.join(result)

def remove_salt(string):
    return string[0:10]

fake_letters = string.ascii_lowercase + string.ascii_uppercase
print(fake_letters)
result = []
root = Tk()
root.withdraw()
while True:
    task = get_task()
    task = task.casefold()
    if task == 'encrypt':
        message = get_message()
        encrypted = get_salt()
        encrypted = swap_letters(message)
        encrypted = encrypt(encrypted)
        encrypted = ''.join(reversed(encrypted))
        encrypted = encrypted.casefold()
        encrypted1 = list(encrypted)
        encrypted = ''
        for i in range(len(encrypted1)):
            currentencrypted = encrypted1[i]
            currentencrypted = ord(currentencrypted) - 14
            currentencrypted = chr(currentencrypted)
            encrypted += currentencrypted
        messagebox.showinfo('Ciphertext of the secret mesage is:', encrypted)
    
    elif task == 'decrypt':
        message = get_message()
        decrypted = message
        decrypted1 = list(decrypted)
        decrypted = ''
        for i in range(len(decrypted1)):
            currentdecrypted = decrypted1[i]
            currentdecrypted = ord(currentdecrypted) + 14
            currentdecrypted = chr(currentdecrypted)
            decrypted += currentdecrypted
        decrypted = decrypted.casefold()
        decrypted = ''.join(reversed(decrypted))
        decrypted = decrypt(decrypted)
        decrypted = swap_letters(decrypted)
        decrypted = remove_salt(decrypted)
        messagebox.showinfo('Plaintext of the secret mesage is:', decrypted)
    elif task == 'cancel':
        break
    else:
        messagebox.showerror("Error", task + " is not a valid option")
        break

root.mainloop()
'''
while True:
    task = get_task()
    message = get_message()
    result = swap_letters(message)
    if task == 'encrypt':
        messagebox.showinfo('Ciphertext of the secret mesage is:', result)
    elif task == 'decrypt':
        messagebox.showinfo('Plaintext of the secret mesage is:', result)
    else:
        break
'''
