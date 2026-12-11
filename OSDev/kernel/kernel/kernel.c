#include <stdio.h>

#include <kernel/tty.h>

void kernel_main(void) {
    // What a buetiful OS
    terminal_initialize();
    printf("Hello, kernel World!\n Welcome OS Dev");
}