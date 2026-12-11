#include <iostream>
#include <vector>
#include "utils.h"


Word rotArray(Word arr, int k) {
    Word newArr;
    for (int i = 0; i < arr.size(); i++) {
        newArr.push_back(arr[(i + k) % arr.size()]);
    }
    return newArr;
}