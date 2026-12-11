import unittest
from aes import mix_columns, shift_rows

switch_row_col = lambda state: [[state[j][i] for j in range(len(state))] for i in range(len(state[0]))]

class TestMixColumns(unittest.TestCase):
    def test_mix_columns(self):
        # Test case 3: test arrays
        state = [[219, 19, 83, 69], [242, 10, 34, 92], [1, 1, 1, 1], [198, 198, 198, 198]]
        expected = [[142, 77, 161, 188], [159, 220, 88, 157], [1, 1, 1, 1], [198, 198, 198, 198]]
        self.assertEqual(mix_columns(state), expected)

    def test_shift_rows(self):
        # Test case 1: shift rows of a 4x4 matrix
        state = [[0, 1, 2, 3], [4, 5, 6, 7], [8, 9, 10, 11], [12, 13, 14, 15]]
        expected = [[0, 1, 2, 3], [5, 6, 7, 4], [10, 11, 8, 9], [15, 12, 13, 14]]
        self.assertEqual(shift_rows(switch_row_col(state)), switch_row_col(expected))

        # Test case 2: shift rows of a 4x4 matrix with repeated values
        state = [[1, 2, 3, 4], [1, 2, 3, 4], [1, 2, 3, 4], [1, 2, 3, 4]]
        expected = [[1, 2, 3, 4], [2, 3, 4, 1], [3, 4, 1, 2], [4, 1, 2, 3]]
        self.assertEqual(shift_rows(switch_row_col(state)), switch_row_col(expected))

if __name__ == '__main__':
    unittest.main()
