from base64 import b64decode, b64encode
from secrets import token_bytes
from Crypto.Cipher import AES
import pprint
import numpy as np

aes_sbox = [
    [0x63, 0x7c, 0x77, 0x7b, 0xf2, 0x6b, 0x6f, 0xc5, 0x30, 0x01, 0x67, 0x2b, 0xfe, 0xd7, 0xab, 0x76],
    [0xca, 0x82, 0xc9, 0x7d, 0xfa, 0x59, 0x47, 0xf0, 0xad, 0xd4, 0xa2, 0xaf, 0x9c, 0xa4, 0x72, 0xc0],
    [0xb7, 0xfd, 0x93, 0x26, 0x36, 0x3f, 0xf7, 0xcc, 0x34, 0xa5, 0xe5, 0xf1, 0x71, 0xd8, 0x31, 0x15],
    [0x04, 0xc7, 0x23, 0xc3, 0x18, 0x96, 0x05, 0x9a, 0x07, 0x12, 0x80, 0xe2, 0xeb, 0x27, 0xb2, 0x75],
    [0x09, 0x83, 0x2c, 0x1a, 0x1b, 0x6e, 0x5a, 0xa0, 0x52, 0x3b, 0xd6, 0xb3, 0x29, 0xe3, 0x2f, 0x84],
    [0x53, 0xd1, 0x00, 0xed, 0x20, 0xfc, 0xb1, 0x5b, 0x6a, 0xcb, 0xbe, 0x39, 0x4a, 0x4c, 0x58, 0xcf],
    [0xd0, 0xef, 0xaa, 0xfb, 0x43, 0x4d, 0x33, 0x85, 0x45, 0xf9, 0x02, 0x7f, 0x50, 0x3c, 0x9f, 0xa8],
    [0x51, 0xa3, 0x40, 0x8f, 0x92, 0x9d, 0x38, 0xf5, 0xbc, 0xb6, 0xda, 0x21, 0x10, 0xff, 0xf3, 0xd2],
    [0xcd, 0x0c, 0x13, 0xec, 0x5f, 0x97, 0x44, 0x17, 0xc4, 0xa7, 0x7e, 0x3d, 0x64, 0x5d, 0x19, 0x73],
    [0x60, 0x81, 0x4f, 0xdc, 0x22, 0x2a, 0x90, 0x88, 0x46, 0xee, 0xb8, 0x14, 0xde, 0x5e, 0x0b, 0xdb],
    [0xe0, 0x32, 0x3a, 0x0a, 0x49, 0x06, 0x24, 0x5c, 0xc2, 0xd3, 0xac, 0x62, 0x91, 0x95, 0xe4, 0x79],
    [0xe7, 0xc8, 0x37, 0x6d, 0x8d, 0xd5, 0x4e, 0xa9, 0x6c, 0x56, 0xf4, 0xea, 0x65, 0x7a, 0xae, 0x08],
    [0xba, 0x78, 0x25, 0x2e, 0x1c, 0xa6, 0xb4, 0xc6, 0xe8, 0xdd, 0x74, 0x1f, 0x4b, 0xbd, 0x8b, 0x8a],
    [0x70, 0x3e, 0xb5, 0x66, 0x48, 0x03, 0xf6, 0x0e, 0x61, 0x35, 0x57, 0xb9, 0x86, 0xc1, 0x1d, 0x9e],
    [0xe1, 0xf8, 0x98, 0x11, 0x69, 0xd9, 0x8e, 0x94, 0x9b, 0x1e, 0x87, 0xe9, 0xce, 0x55, 0x28, 0xdf],
    [0x8c, 0xa1, 0x89, 0x0d, 0xbf, 0xe6, 0x42, 0x68, 0x41, 0x99, 0x2d, 0x0f, 0xb0, 0x54, 0xbb, 0x16]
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

mix_column_matrix = [
    [2, 3, 1, 1],
    [1, 2, 3, 1],
    [1, 1, 2, 3],
    [3, 1, 1, 2]
]

mix_column_inv = [
    [14, 11, 13, 9],
    [9, 14, 11, 13],
    [13, 9, 14, 11],
    [11, 13, 9, 14]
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
    
def __unpad(plain_text):
    last_character = plain_text[-1]
    bytes_to_remove = ord(last_character)
    return plain_text[:-bytes_to_remove]

def pkcs_7_pad(plain_text, size = 16):
    byte_remaining = size - (len(plain_text) % size)
    padding = [str(byte_remaining) for _ in range(byte_remaining)]
    padded_text = plain_text + ''.join(padding)
    return padded_text

def pkcs_7_unpad(plain_text):
    byte_to_remove = plain_text[-1]
    return plain_text[:byte_to_remove]

# Follows a row-first approach
# When working with AES, mix rows and columns
def break_in_grids(s, width=4, height=4):
    chunk = width * height
    final = []
    # Split into 16 bit chunks
    for i in range(len(s)//chunk):
        # Get each chunk
        b = s[i*chunk : chunk*(i+1)]
        grid = [[] for _ in range(width)]
        # Add the appropiate byte to the grid
        for j in range(width):
            for k in range(height):
                # On row j, add element b, so that we account for previous rows(j*width), and the current one, k
                grid[j].append(b[j*width+k])
        final.append(grid)
    return final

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

def sub_bytes(state, decrypt=False):
    return [
        [lookup(byte, decrypt) for byte in column]
        for column in state
    ]

def shift_rows(state):
    return [
        [state[0][0], state[1][1], state[2][2], state[3][3]],
        [state[1][0], state[2][1], state[3][2], state[0][3]],
        [state[2][0], state[3][1], state[0][2], state[1][3]],
        [state[3][0], state[0][1], state[1][2], state[2][3]]
    ]

def unshift_rows(state):
    return [
        [state[0][0], state[3][1], state[2][2], state[1][3]],
        [state[1][0], state[0][1], state[3][2], state[2][3]],
        [state[2][0], state[1][1], state[0][2], state[3][3]],
        [state[3][0], state[2][1], state[1][2], state[0][3]]
    ]

m2 = lambda x: (x << 1 & 0b11111111) ^ ((x >> 7) * 0x1B)

mult_ops = {
    0x01: lambda x: x,
    0x02: lambda x: (x << 1 & 0b11111111) ^ ((x >> 7) * 0x1B),
    0x03: lambda x: x ^ mult_ops[0x02](x),
    0x09: lambda x: m2(m2(m2(x))) ^ x,
    0x0B: lambda x: m2(m2(m2(x)) ^ x) ^ x,
    0x0D: lambda x: m2(m2(m2(x) ^ x)) ^ x,
    0x0E: lambda x: m2(m2(m2(x) ^ x) ^ x)
}

def mix_columns(state, inverse=False):
    new_state = []
    for column in state:
        new_column = []
        for row in (mix_column_inv if inverse else mix_column_matrix):
            # Identity XOR = 0
            total = 0
            # For each item in the row, "add" it to the total
            for j, item in enumerate(row):
                if mult_ops[int(item)]:
                    total ^= mult_ops[int(item)](column[j])
                else:
                    print('Error: mix columns failed')
                    print(j, item, column[j])
            new_column.append(total)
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
    last_state = break_in_grids(iv)[0]
    encrypted_grids = []
    for state in grids:
        encrypted_grids.append(encrypt_state(keys, add_round_key(state, last_state),rounds))
        last_state = encrypted_grids[-1]
    return grid_to_bytes(encrypted_grids), iv

def aes_encryption(plaintext, key, method='ecb', padding='iso', iv=token_bytes(16)):
    
    
    if padding == 'iso':
        plaintext = __pad(plaintext).encode()
    elif padding == 'pkcs7':
        plaintext = pkcs_7_pad(plaintext).encode()
    else:
        return


    if len(key) == 128/8:
        rounds = 10
    elif len(key) == 192/8:
        rounds = 12
    elif len(key) == 256/8:
        rounds = 14
    else: 
        return

    keys = expand_key(key, rounds)
    if method == 'ecb':
        return ecb_encryption(keys, plaintext, rounds)
    elif method == 'cbc':
        return cbc_encryption(keys, plaintext, rounds, iv)

def decrypt_state(keys, state, rounds):
    state = add_round_key(state, keys[-1])
    state = unshift_rows(state)
    state = sub_bytes(state, decrypt=True)
    for i in range(rounds - 2, -1, -1):
        state = add_round_key(state, keys[i+1])
        state = mix_columns(state, True)
        state = unshift_rows(state)
        state = sub_bytes(state, True)
    state = add_round_key(state, keys[0])
    return state

def ecb_decryption(keys, ciphertext, rounds):
    grids = break_in_grids(ciphertext)
    decrypted_grids = [decrypt_state(keys,state,rounds) for state in grids]
    return grid_to_bytes(decrypted_grids)

# key = token_bytes(128)
key = b'1234567890098765'
key = b'0000000000000000'
keys = expand_key(key, 10)
# v1 = [
#     [0xdb, 0x13, 0x53, 0x45],
#     [0x45, 0x53, 0x13, 0xdb],
#     [0x53, 0x45, 0xdb, 0x13],
#     [0x13, 0xdb, 0x45, 0x53]
# ]
# x= mix_columns(v1)
# print(x)
# print(mix_columns(x, True))
plaintext = "0000000000000000"
print(plaintext.encode())
print(len(plaintext.encode()) == len(plaintext) and len(plaintext) % 16 == 0, len(plaintext.encode()))
bytes_plaintext = bytes(plaintext, 'utf-8')
print(bytes_plaintext)
hex_plaintext = bytes_plaintext.hex()
str_plaintext = str(bytes_plaintext)
ciphertext = ecb_encryption(keys, bytes_plaintext, 10)
print("Decrypted", ecb_decryption(keys, ciphertext, 10))
# print(b64encode(aes_encryption(plaintext, key)))
iv = b'1234522434556665'
c2 = aes_encryption(plaintext, key, method='cbc', iv=iv)
# print(b64encode(c2[0]))
# print(c2[1])
print(ciphertext)
print(len(ciphertext))
print(ciphertext.hex())
print(b64encode(ciphertext))
