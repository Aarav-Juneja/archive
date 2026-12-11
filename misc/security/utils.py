import random
from numba import njit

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
