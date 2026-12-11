from base64 import b64decode, b64encode
from secrets import token_bytes
from Crypto.Cipher import AES
import pprint
import numpy as np

aes_sbox = [
    [int('63', 16), int('7c', 16), int('77', 16), int('7b', 16), int('f2', 16), int('6b', 16), int('6f', 16), int('c5', 16), int(
        '30', 16), int('01', 16), int('67', 16), int('2b', 16), int('fe', 16), int('d7', 16), int('ab', 16), int('76', 16)],
    [int('ca', 16), int('82', 16), int('c9', 16), int('7d', 16), int('fa', 16), int('59', 16), int('47', 16), int('f0', 16), int(
        'ad', 16), int('d4', 16), int('a2', 16), int('af', 16), int('9c', 16), int('a4', 16), int('72', 16), int('c0', 16)],
    [int('b7', 16), int('fd', 16), int('93', 16), int('26', 16), int('36', 16), int('3f', 16), int('f7', 16), int('cc', 16), int(
        '34', 16), int('a5', 16), int('e5', 16), int('f1', 16), int('71', 16), int('d8', 16), int('31', 16), int('15', 16)],
    [int('04', 16), int('c7', 16), int('23', 16), int('c3', 16), int('18', 16), int('96', 16), int('05', 16), int('9a', 16), int(
        '07', 16), int('12', 16), int('80', 16), int('e2', 16), int('eb', 16), int('27', 16), int('b2', 16), int('75', 16)],
    [int('09', 16), int('83', 16), int('2c', 16), int('1a', 16), int('1b', 16), int('6e', 16), int('5a', 16), int('a0', 16), int(
        '52', 16), int('3b', 16), int('d6', 16), int('b3', 16), int('29', 16), int('e3', 16), int('2f', 16), int('84', 16)],
    [int('53', 16), int('d1', 16), int('00', 16), int('ed', 16), int('20', 16), int('fc', 16), int('b1', 16), int('5b', 16), int(
        '6a', 16), int('cb', 16), int('be', 16), int('39', 16), int('4a', 16), int('4c', 16), int('58', 16), int('cf', 16)],
    [int('d0', 16), int('ef', 16), int('aa', 16), int('fb', 16), int('43', 16), int('4d', 16), int('33', 16), int('85', 16), int(
        '45', 16), int('f9', 16), int('02', 16), int('7f', 16), int('50', 16), int('3c', 16), int('9f', 16), int('a8', 16)],
    [int('51', 16), int('a3', 16), int('40', 16), int('8f', 16), int('92', 16), int('9d', 16), int('38', 16), int('f5', 16), int(
        'bc', 16), int('b6', 16), int('da', 16), int('21', 16), int('10', 16), int('ff', 16), int('f3', 16), int('d2', 16)],
    [int('cd', 16), int('0c', 16), int('13', 16), int('ec', 16), int('5f', 16), int('97', 16), int('44', 16), int('17', 16), int(
        'c4', 16), int('a7', 16), int('7e', 16), int('3d', 16), int('64', 16), int('5d', 16), int('19', 16), int('73', 16)],
    [int('60', 16), int('81', 16), int('4f', 16), int('dc', 16), int('22', 16), int('2a', 16), int('90', 16), int('88', 16), int(
        '46', 16), int('ee', 16), int('b8', 16), int('14', 16), int('de', 16), int('5e', 16), int('0b', 16), int('db', 16)],
    [int('e0', 16), int('32', 16), int('3a', 16), int('0a', 16), int('49', 16), int('06', 16), int('24', 16), int('5c', 16), int(
        'c2', 16), int('d3', 16), int('ac', 16), int('62', 16), int('91', 16), int('95', 16), int('e4', 16), int('79', 16)],
    [int('e7', 16), int('c8', 16), int('37', 16), int('6d', 16), int('8d', 16), int('d5', 16), int('4e', 16), int('a9', 16), int(
        '6c', 16), int('56', 16), int('f4', 16), int('ea', 16), int('65', 16), int('7a', 16), int('ae', 16), int('08', 16)],
    [int('ba', 16), int('78', 16), int('25', 16), int('2e', 16), int('1c', 16), int('a6', 16), int('b4', 16), int('c6', 16), int(
        'e8', 16), int('dd', 16), int('74', 16), int('1f', 16), int('4b', 16), int('bd', 16), int('8b', 16), int('8a', 16)],
    [int('70', 16), int('3e', 16), int('b5', 16), int('66', 16), int('48', 16), int('03', 16), int('f6', 16), int('0e', 16), int(
        '61', 16), int('35', 16), int('57', 16), int('b9', 16), int('86', 16), int('c1', 16), int('1d', 16), int('9e', 16)],
    [int('e1', 16), int('f8', 16), int('98', 16), int('11', 16), int('69', 16), int('d9', 16), int('8e', 16), int('94', 16), int(
        '9b', 16), int('1e', 16), int('87', 16), int('e9', 16), int('ce', 16), int('55', 16), int('28', 16), int('df', 16)],
    [int('8c', 16), int('a1', 16), int('89', 16), int('0d', 16), int('bf', 16), int('e6', 16), int('42', 16), int('68', 16), int(
        '41', 16), int('99', 16), int('2d', 16), int('0f', 16), int('b0', 16), int('54', 16), int('bb', 16), int('16', 16)]
]

reverse_aes_sbox = [
    [int('52', 16), int('09', 16), int('6a', 16), int('d5', 16), int('30', 16), int('36', 16), int('a5', 16), int('38', 16), int(
        'bf', 16), int('40', 16), int('a3', 16), int('9e', 16), int('81', 16), int('f3', 16), int('d7', 16), int('fb', 16)],
    [int('7c', 16), int('e3', 16), int('39', 16), int('82', 16), int('9b', 16), int('2f', 16), int('ff', 16), int('87', 16), int(
        '34', 16), int('8e', 16), int('43', 16), int('44', 16), int('c4', 16), int('de', 16), int('e9', 16), int('cb', 16)],
    [int('54', 16), int('7b', 16), int('94', 16), int('32', 16), int('a6', 16), int('c2', 16), int('23', 16), int('3d', 16), int(
        'ee', 16), int('4c', 16), int('95', 16), int('0b', 16), int('42', 16), int('fa', 16), int('c3', 16), int('4e', 16)],
    [int('08', 16), int('2e', 16), int('a1', 16), int('66', 16), int('28', 16), int('d9', 16), int('24', 16), int('b2', 16), int(
        '76', 16), int('5b', 16), int('a2', 16), int('49', 16), int('6d', 16), int('8b', 16), int('d1', 16), int('25', 16)],
    [int('72', 16), int('f8', 16), int('f6', 16), int('64', 16), int('86', 16), int('68', 16), int('98', 16), int('16', 16), int(
        'd4', 16), int('a4', 16), int('5c', 16), int('cc', 16), int('5d', 16), int('65', 16), int('b6', 16), int('92', 16)],
    [int('6c', 16), int('70', 16), int('48', 16), int('50', 16), int('fd', 16), int('ed', 16), int('b9', 16), int('da', 16), int(
        '5e', 16), int('15', 16), int('46', 16), int('57', 16), int('a7', 16), int('8d', 16), int('9d', 16), int('84', 16)],
    [int('90', 16), int('d8', 16), int('ab', 16), int('00', 16), int('8c', 16), int('bc', 16), int('d3', 16), int('0a', 16), int(
        'f7', 16), int('e4', 16), int('58', 16), int('05', 16), int('b8', 16), int('b3', 16), int('45', 16), int('06', 16)],
    [int('d0', 16), int('2c', 16), int('1e', 16), int('8f', 16), int('ca', 16), int('3f', 16), int('0f', 16), int('02', 16), int(
        'c1', 16), int('af', 16), int('bd', 16), int('03', 16), int('01', 16), int('13', 16), int('8a', 16), int('6b', 16)],
    [int('3a', 16), int('91', 16), int('11', 16), int('41', 16), int('4f', 16), int('67', 16), int('dc', 16), int('ea', 16), int(
        '97', 16), int('f2', 16), int('cf', 16), int('ce', 16), int('f0', 16), int('b4', 16), int('e6', 16), int('73', 16)],
    [int('96', 16), int('ac', 16), int('74', 16), int('22', 16), int('e7', 16), int('ad', 16), int('35', 16), int('85', 16), int(
        'e2', 16), int('f9', 16), int('37', 16), int('e8', 16), int('1c', 16), int('75', 16), int('df', 16), int('6e', 16)],
    [int('47', 16), int('f1', 16), int('1a', 16), int('71', 16), int('1d', 16), int('29', 16), int('c5', 16), int('89', 16), int(
        '6f', 16), int('b7', 16), int('62', 16), int('0e', 16), int('aa', 16), int('18', 16), int('be', 16), int('1b', 16)],
    [int('fc', 16), int('56', 16), int('3e', 16), int('4b', 16), int('c6', 16), int('d2', 16), int('79', 16), int('20', 16), int(
        '9a', 16), int('db', 16), int('c0', 16), int('fe', 16), int('78', 16), int('cd', 16), int('5a', 16), int('f4', 16)],
    [int('1f', 16), int('dd', 16), int('a8', 16), int('33', 16), int('88', 16), int('07', 16), int('c7', 16), int('31', 16), int(
        'b1', 16), int('12', 16), int('10', 16), int('59', 16), int('27', 16), int('80', 16), int('ec', 16), int('5f', 16)],
    [int('60', 16), int('51', 16), int('7f', 16), int('a9', 16), int('19', 16), int('b5', 16), int('4a', 16), int('0d', 16), int(
        '2d', 16), int('e5', 16), int('7a', 16), int('9f', 16), int('93', 16), int('c9', 16), int('9c', 16), int('ef', 16)],
    [int('a0', 16), int('e0', 16), int('3b', 16), int('4d', 16), int('ae', 16), int('2a', 16), int('f5', 16), int('b0', 16), int(
        'c8', 16), int('eb', 16), int('bb', 16), int('3c', 16), int('83', 16), int('53', 16), int('99', 16), int('61', 16)],
    [int('17', 16), int('2b', 16), int('04', 16), int('7e', 16), int('ba', 16), int('77', 16), int('d6', 16), int('26', 16), int(
        'e1', 16), int('69', 16), int('14', 16), int('63', 16), int('55', 16), int('21', 16), int('0c', 16), int('7d', 16)]
]

matrix = [
    [2, 3, 1, 1],
    [1, 2, 3, 1],
    [1, 1, 2, 3],
    [3, 1, 1, 2]
]

def lookup(byte, reverse = False):
    s_box = aes_sbox if not reverse else reverse_aes_sbox
    # X is the first 4 digits, while y is the last 4 digits
    x = byte >> 4
    y = byte & 0b1111
    return s_box[x][y]

def __pad(plain_text):
    bytes_to_pad = 16 - len(plain_text) % 16
    ascii_string = chr(bytes_to_pad)
    padding_str = bytes_to_pad * ascii_string
    padded_plain_text = plain_text + padding_str
    return padded_plain_text

def __pad_byte(plain_text):
    bytes_to_pad = 16 - len(plain_text) % 16
    ascii_string = bytes(chr(bytes_to_pad), "utf-8")
    padding_str = bytes_to_pad * ascii_string
    print(len(ascii_string))
    print(len(padding_str))
    padded_plain_text = plain_text + padding_str
    return padded_plain_text
    
def __unpad(plain_text):
    last_character = plain_text[-1]
    bytes_to_remove = ord(last_character)
    return plain_text[:-bytes_to_remove]

def pkcs_7_pad(plain_text, size = 16):
    byte_remaining = size - (len(plain_text) % size)
    padding = [str(byte_remaining) for _ in range(byte_remaining)]
    padded_text = plain_text + ''.join(padding)
    return padded_text

def pkcs_7_pad_byte(plain_text, size = 16):
    byte_remaining = size - (len(plain_text) % size)
    padding = [bytes(byte_remaining) for _ in range(byte_remaining)]
    padded_text = plain_text + b''.join(padding)
    return padded_text

def pkcs_7_unpad(plain_text):
    byte_to_remove = plain_text[-1]
    return plain_text[:byte_to_remove]


def break_in_grids(s, width=4, height=4):
    num_chunks = len(s) // (width * height)
    print(num_chunks)

    # Convert the input list to a numpy array
    s = np.array(s)
    s2 = np.frombuffer(s, dtype=np.uint8).reshape(num_chunks, width, height)
    # Calculate the number of chunks
    # Reshape the array to the desired grid shape
    # s = s[:num_chunks * width * height].reshape(num_chunks, width, height)
    # Convert the numpy array back to a list of lists for compatibility with the rest of the code
    final = s.tolist()
    final2 = s2.tolist()
    return final2

break_in_grids_mini = lambda s, width=4, height=4: [[[s[i*width * height: width * height*(i+1)][j*width+k] for k in range(height)] for j in range(width)] for i in range(len(s)//(width * height))]

def grid_to_bytes(grids, width=4, height=4):
    final = b''
    # Split into 16 bit chunks
    for grid in grids:
        for j in range(height):
            for k in range(width):
                final += grid[j][k].to_bytes(1, 'big')
        # final.append(grid)
    return final

def rot_word_left(arr, n=1):
    return arr[n:] + arr[:n]

def break_in_grids_column(s, width=4, height=4):
    chunk = width * height
    final = []
    # Split into 16 bit chunks
    for i in range(len(s)//chunk):
        # Get each chunk
        b = s[i*chunk: chunk*(i+1)]
        grid = [[] for _ in range(width)]
        # Add the appropiate byte to the grid
        for j in range(width):
            for k in range(height):
                # On row j, add element b, so that we account for previous rows(j*width), and the current one, k
                grid[j].append(b[j+k*height])
        final.append(grid)
    return final

def expand_key(key, rounds):
    rcon = [[1, 0, 0, 0]]
    for _ in range(1, rounds):
        rcon.append([rcon[-1][0]*2, 0, 0, 0])
        if rcon[-1][0] > 0x80:
            rcon[-1][0] ^= 0x11B
    
    N = int(len(key)*8 / 32)
    word_size = int(32/8)
    # Unintuitive here:
    # W is represented in a 90 degree turn:
    # The normal cordinate system doesn't make such sense
    # Just follow these:
    # [0,0   1,0   2,0   3,0]
    # [0,1   1,1   2,1   3,1]
    # [0,2   1,2   2,2   3,2]
    # [0,3   1,3   2,3   3,3]
    W = break_in_grids(key, N, word_size)[:1]
    # W represents the final answer

    for round in range(rounds):
        last_column = W[-1][-1]
        rot_word_step = rot_word_left(last_column)
        sub_word_step = [lookup(byte) for byte in rot_word_step]
        # We got #1
        rcon_step = [sub_word_step[i] ^ rcon[round][i] for i in range(len(sub_word_step))]
        # To the answer sheet, start a new segment
        W.append([[byte ^ W[-1][0][i] for i, byte in enumerate(rcon_step)]])
        # Generate the rest
        for i in range(1, N):
            # if N > 6 and i == 4:
            #     # Get the previous rounds data and xor it with the sbox of the (previous word)
            #     xor_with = [lookup(byte) for byte in W[-1][i-1]]
            # else:
            #     # Get the previous rounds data and xor it with the previous word
            #     xor_with =  W[-1][i-1]
            # W[-1].append(W[-2][i] ^ xor_with)
            column = []
            for j in range(word_size):
                if N > 6 and i == 4:
                    # Get the previous rounds data and xor it with the sbox of the (previous word)
                    xor_with = lookup(W[-1][i-1][j])
                else:
                    # Get the previous rounds data and xor it with the previous word
                    xor_with =  W[-1][i-1][j]
                column.append(xor_with ^ W[-2][i][j])
            W[-1].append(column)
    return W

def add_round_key(state, key):
    return [
        [state[i][j] ^ key[i][j] for j in range(4)]
        for i in range(4)
    ]

def sub_bytes(state):
    return [
        [lookup(byte) for byte in column]
        for column in state
    ]

def shift_rows(state):
    return [
        [state[0][0], state[1][1], state[2][2], state[3][3]],
        [state[1][0], state[2][1], state[3][2], state[0][3]],
        [state[2][0], state[3][1], state[0][2], state[1][3]],
        [state[3][0], state[0][1], state[1][2], state[2][3]]
    ]

def mix_columns(state):
    new_state = []
    for column in state:
        one_x = column
        # Shift left - x2
        # If the high bit is one (byte >> 7) = 1, then multiply by 0x1B
        two_x = [(byte << 1 & 0b11111111) ^ ((byte >> 7) * 0x1B) for byte in column]
        # 001 xor 010 = 011 
        # 001  +  002 = 003
        three_x = [byte ^ two_x[i] for i, byte in enumerate(one_x)]
        new_column = [0 for _ in range(4)]
        for i, row in enumerate(matrix):
            # Identity XOR = 0
            total = 0
            # For each item in the row, "add" it to the total
            for j, item in enumerate(row):
                if item == 1:
                    total ^= one_x[j]
                elif item == 2:
                    total ^= two_x[j]
                elif item == 3:
                    total ^= three_x[j]
            new_column[i] = total
        new_state.append(new_column)
    return new_state

def encrypt_state(keys, state, rounds):
    state = add_round_key(state, keys[0])
    for i in range(rounds - 1):
        state = sub_bytes(state)
        state = shift_rows(state)
        state = mix_columns(state)
        state = add_round_key(state, keys[i+1])
    state = sub_bytes(state)
    state = shift_rows(state)
    state = add_round_key(state, keys[-1])
    return state

def ecb_encryption(keys, plaintext, rounds):
    grids = break_in_grids(plaintext)
    encrypted_grids = [encrypt_state(keys,state,rounds) for state in grids]
    return grid_to_bytes(encrypted_grids)


# Security notice: CBC in general offers limited security
# Attacks like Explicit initialization vectors can completely bypass the IV
def cbc_encryption(keys, plaintext, rounds, iv=token_bytes(16)):
    grids = break_in_grids(plaintext)
    last_state = break_in_grids(iv)
    encrypted_grids = []
    for state in grids:
        encrypted_grids.append(encrypt_state(keys, add_round_key(state, last_state),rounds))
        last_state = encrypted_grids[-1]
    return grid_to_bytes(encrypted_grids), iv

def aes_encryption(plaintext, key, method='ecb'):
    if method == 'ecb':
        func = ecb_encryption
    elif method == 'cbc':
        func = cbc_encryption
    else: 
        return

    if len(key) == 128:
        rounds = 10
    elif len(key) == 192:
        rounds = 12
    elif len(key) == 256:
        rounds = 14
    else: 
        return

    keys = expand_key(key, rounds)
    return func(keys, plaintext, rounds)

# key = token_bytes(128)
key = b'1234567890098765'
keys = expand_key(key, 10)

plaintext = __pad('1234567887654321')
print(plaintext.encode())
print(len(plaintext.encode()))
print(len(plaintext))
bytes_plaintext = bytes(plaintext, 'utf-8')
hex_plaintext = bytes_plaintext.hex()
str_plaintext = str(bytes_plaintext)
# Cyberchef uses ISO padding (__pad)
ciphertext = ecb_encryption(keys, (bytes_plaintext), 10)
print(ciphertext)
print(len(ciphertext))
print(ciphertext.hex())
print(b64encode(ciphertext))
print(key)
# print(pprint.pformat(keys))
print(len(keys))
