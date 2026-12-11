/* Start at entry, duh */
ENTRY(_start)

/* Arrangement */
SECTIONS {
    /* There's a feature for a good memory spot, but 2M is usually fine */
    . = 2M;

    /* Multiboot header first followed by .text(the kernel) */
    .text BLOCK(4K) : ALIGN(4K)
    {
        *(.multiboot)
        *(.text)
    }

    /* Readonly */
    .rodata BLOCK(4K) : ALIGN(4K)
    {
        *(.rodata)
    }

    /* Read-write(initialized) */
    .data BLOCK(4K) : ALIGN(4K)
    {
        *(.data)
    }

    /* read-write unit data + stack */
    .bss BLOCK(4K) : ALIGN(4K)
    {
        *(COMMON)
        *(.bss)
    }
}