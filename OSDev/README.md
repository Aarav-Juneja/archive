Comp c
`i686-elf-gcc -c kernel.c -o kernel.o -std=gnu99 -ffreestanding -O2 -Wall -Wextra`

Comp C++
`i686-elf-gcc -c kernel.c -o kernel.o -ffreestanding -O2 -Wall -Wextra -fno-exceptions -fno-rtti`

use linker to get binary
`i686-elf-gcc -T linker.ld -o myos.bin -ffreestanding -O2 -nostdlib boot.o kernel.o -lgcc`
* freestanding and stdlib disable libraries
* gcc gives us gcc

Grub has a license, it sucks
You have to publish the bootloader

Running build:
From iso: `qemu-system-i386 -cdrom myos.iso`
From bin: `qemu-system-i386 -kernel myos.bin`

sysroot has final build
* Headers: /usr/include
* Libraries: /usr/lib
* Kernel: /boot

Compiler was configured without sysroot, so we use -isystem and pass /usr/include bc we're lazy
We can change layout, but too much work

### Headers
Headers.sh installs headers into sysroot/usr/include

### Makefile Design
```
# Default CFLAGS:
CFLAGS?=-O2 -g

# Add mandatory options to CFLAGS:
CFLAGS:=$(CFLAGS) -Wall -Wextra
```

### */arch/
Arch dependent files are seperated in the arch directoy each with their own makefile to seperate systems.

### Kernel
All kernel code is the kernel directory
Goes into /usr/include/kernel(headers)
__is_kernel macro lets us know if we're part of the kernel

We also have to call constructors before we start(Note _init)