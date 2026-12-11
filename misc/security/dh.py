# Diffie Helman
import utils

class DH:
    def __init__(self):
        self.p = 0
        self.g = 0
        self.a = 0
        self.b = 0
        self.A = 0
        self.B = 0
        self.s = 0

    def set_public_key(self, p, g):
        self.p = p
        self.g = g

    def set_a(self, a):
        self.a = a
        self.A = pow(self.g, self.a, self.p)

    def set_b(self, b):
        self.b = b
        self.B = pow(self.g, self.b, self.p)

    def set_s(self, value):
        if (self.B):
            self.set_s_b(value)
        else:
            self.set_s_a(value)

    def set_s_b(self, A):
        self.s = pow(A, self.b, self.p)    

    def set_s_a(self, B):
        self.s = pow(B, self.a, self.p)

    def __str__(self):
        return f"p: {self.p}\ng: {self.g}\na: {self.a}\nA: {self.A}\ns: {self.s}"
    
test1 = DH()
test1.set_public_key(23, 5)
test1.set_a(4)
test1.set_s_a(10)
print(test1)

test2 = DH()
test2.set_public_key(23, 5)
test2.set_b(3)
test2.set_s(test1.A)
print(test2)