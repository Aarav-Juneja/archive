import random
from numba import njit, cuda

# https://en.wikipedia.org/wiki/Primality_test
@njit
def is_prime(num):
    if num <= 3:
        return num > 1
    if num % 2 == 0 or num % 3 == 0:
        return False
    # Move up 5, so +5 -> 0, +1 -> +2
    for i in range(5, int(num ** 0.5) + 1, 6):
        if num % i == 0 or num % (i+2) == 0:
            return False
    return True

@njit
def generate_prime(digits = 8):
    prime = random.randint(10 ** digits, 10 ** (digits + 1) - 1)
    while not is_prime(prime):
        # print('x')
        prime = random.randint(10 ** digits, 10 ** (digits + 1) - 1)
    return prime

@njit
def gcd(a, b):
    a, b = max(a, b), min(a, b)
    while b:
        a, b = b, a % b
    return a

def lcm(a, b):
    return abs(a * b) // gcd(a, b)

def calc_d(e, totient):
    d = 1
    while (e * d) % totient != 1:
        d += 1
    return d

class RSA():
    def __init__(self, p, q, e):
        self.p = p
        self.q = q
        self.n = p * q
        self.totient = lcm(p - 1, q - 1)
        self.e = e
        self.d = calc_d(e, self.totient)
        if not self.check_key():
            print('Key is invalid. Exiting...')
    
    def check_key(self):
        return gcd(self.e, self.totient) == 1

    def encrypt(self, message):
        return message ** self.e % self.n

    def decrypt(self, message):
        return (message ** self.d) % self.n
    
    def public_key(self):
        return (self.e, self.n)
    
    def private_key(self):
        return (self.d, self.n)

# print(is_prime(289))
# print(is_prime(7))

# prime_1 = generate_prime()
# prime_2 = generate_prime()
# print(prime_1, prime_2)
# p = 850497997
# q = 850192813
p = 61
q = 53

e = 17

rsa = RSA(p, q, e)
print(rsa.public_key())
print(rsa.private_key())
message = 6500
encrypted = rsa.encrypt(message)
print(encrypted)
decrypted = rsa.decrypt(encrypted)
print(decrypted)