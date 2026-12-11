i686-elf-gcc -c kernel.c -o kernel.o -std=gnu99 -ffreestanding -O2 -Wall -Wextra
i686-elf-as boot.s -o boot.o

i686-elf-gcc -T linker.ld -o myos.bin -ffreestanding -O2 -nostdlib boot.o kernel.o -lgcc

if grub-file --is-x86-multiboot myos.bin; then
  echo multiboot confirmed
else
  echo the file is not multiboot
fi

# Create cd/rom image
mkdir -p sysroot/boot/grub
mkdir -p sysroot/usr/local
mkdir sysroot/usr/include
cp myos.bin sysroot/boot/myos.bin
cp grub.cfg sysroot/boot/grub/grub.cfg
grub-mkrescue -o myos.iso sysroot