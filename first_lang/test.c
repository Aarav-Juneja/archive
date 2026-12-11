#include <stdio.h>

int main() {
    char data[] = "abc";
    char* data_cpy = data;
    *data_cpy++ = 'x';

    printf("%s\n", data);
    
    return 0;
}
