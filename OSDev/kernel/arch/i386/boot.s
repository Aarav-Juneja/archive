/* Declare constants for the multiboot header. */
.set ALIGN,    1<<0             /* align loaded modules on page boundaries */
.set MEMINFO,  1<<1             /* provide memory map */
.set FLAGS,    ALIGN | MEMINFO  /* this is the Multiboot 'flag' field */
.set MAGIC,    0x1BADB002       /* 'magic number' lets bootloader find the header */
.set CHECKSUM, -(MAGIC + FLAGS) /* checksum of above, to prove we are multiboot */

/*
Multiboot spec
*/
.section .multiboot
.align 4
.long MAGIC
.long FLAGS
.long CHECKSUM

/*
Manual 16 kib stack
*/
.section .bss
.align 16
stack_bottom:
.skip 16384 # 16 kib
stack_top:

/*
Kernel
*/
.section .text
.global _start
.type _start, @function
_start:
    /*
    Config:
    32-bit protected mode on x86 machine
    -interrupts, -paging
    Working from scratch(no libraries)
    No security, no debugging, we are at the root
    */

    /* Init stack pointer */
    mov $stack_top, %esp

    # Call the global constructors.
	call _init

    /*
    Init processor state before high-level kernel
    Processor isn't fully initialized
        No flating point instructions or extensions
    Init GDT, enable paging
    */

    /*
    Enter the kernel
    ABI requires 16 byte aligned stack and we haven't pushed anything so it is
    */
    call kernel_main

    /*
    Infinite loop! Yay!
    Disable interrupts with cli
    wait for next interrupt to arrive with hlt, since they're disabled this will lock computer
    jump to hlt if it ever wakes up due to non-maskable int or sys management mode
    */
	cli
1:	hlt
    jmp 1b

/*
Size of start, may be useful
*/
.size _start, . - _start
