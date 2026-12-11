#include <unistd.h>
#include <fcntl.h>
#include <stdio.h>
#include <stdlib.h>
#include <memory.h>
#include <string.h>
#include <inttypes.h>
#include <cstdlib>

enum token_types {
    Int,
    Char,
    String,
    Id
};

int poolsize;
int c_sym; // current symbol
intptr_t token_val;
char *first_id;
enum token_types token_type;
char *src, *old_src;
char *data;
int* text, *old_text, *stack;

// VM codes
int *pc, // Next process to exec
    *bp, 
    *sp, 
    ax, 
    cycle;

/*
+------------------+
|    stack   |     |      high address
|    ...     v     |
|                  |
|                  |
|    ...     ^     |
|    heap    |     |
+------------------+
| bss  segment     |
+------------------+
| data segment     |
+------------------+
| text segment     |      low address
+------------------+*/

/*
code -> Lexer -> Tokens -> Parser -> ASM -> VM
*/

enum {EXIT};

typedef struct  {
    token_types Token;
    int Hash;
    char *Name;
} identifer;

const int IdSize = sizeof(identifer);

identifer *current_id, *symbols;

void next() {
    int hash;

    while (token_val = *src) {
        ++src;
        c_sym = token_val;
        if (c_sym >= '0' && c_sym <= '9') {
            // number
            int num = c_sym - '0';
            if (num > 0) {
                // dec
                while (*src >= '0' && *src <= '9') {
                    num = num * 10 + *src - '0';
                    ++src;
                }
            } else {
                // hex
                if (*src == 'x' || *src == 'X') {
                    ++src;
                    while (*src >= '0' && *src <= '9' || *src >= 'a' && *src <= 'f' || *src >= 'A' && *src <= 'F') {
                        // A check fixes offset by 0xF
                        num = num * 16 + (*src & 15) + (*src >= 'A' ? 9 : 0);
                        ++src;
                    }
                } else {
                    // oct
                    while (*src >= '0' && *src <= '7') {
                        num = num * 8 + *src - '0';
                        ++src;
                    }
                }
            }
            token_type = Int;
            token_val = num;
            break;
        } else if (c_sym > 'a' && c_sym < 'z' || c_sym > 'A' && c_sym < 'Z') {
            // identifier
            token_type = Id;
            hash = c_sym;
            first_id = src - 1;

            while (c_sym > 'a' && c_sym < 'z' || c_sym > 'A' && c_sym < 'Z') {
                src++;
                c_sym = *src;
                hash = hash * 147 + c_sym;
            }

            current_id = symbols;
            while (current_id->Token) {
                if (current_id->Hash == hash && !memcmp((char *)current_id->Name, first_id, src - first_id)) {
                    //found one, return
                    token_val = (intptr_t) current_id;
                    break;
                }
                current_id = current_id + IdSize;
            }

            current_id->Hash = hash;
            current_id->Name = first_id;
            token_val = (intptr_t) current_id;
            token_type = current_id->Token = Id;

            break;
        } else if (c_sym == '"' || c_sym == '\'') {
            // string literal
            first_id = data;
            char original_sym = c_sym;
            while (*src != original_sym) {
                c_sym = *src++;
                if (c_sym == '\\') {
                    c_sym = *src++;
                    if (c_sym == 'n') {
                        c_sym = '\n';
                    }
                }
                if (c_sym == '\0') {
                    printf("Error: unterminated string literal\n");
                    exit(-1);
                }
                *data++ = c_sym;
            }
            *data++ = 0;
            src++;
            token_type = String;
            token_val = (intptr_t )first_id;
            break;
        } else if (c_sym != ' ') {
            token_type = Char;
            token_val = c_sym;
            break;
        }
    }
    return;
}


void func_call() {
    if (token_type == Id) {
        identifer *func_name = (identifer *)token_val;
        next();
        if (token_val == '(') {
            next();
            if (token_val == ')') {
                next();
            } else {
                
                while (token_val > 0) {
                    printf("token is: %c\n", token_val);
                    if (token_val == ')') {
                        break;
                    } else if (token_val == ',') {
                        next();
                    } else if (token_type == String) {
                      printf("arg is: %s\n", (char *) token_val); 
                      next();
                    } else {
                        printf("Error: unexpected token %s in function call\n", token_val);
                        exit(-1);
                    }
                }
            }
        } else {
            printf("Error: expected '(' in function call but instead got %c\n", token_val);
            exit(-1);
        }
    }
}

void program() {
    next();
    while (token_val > 0) {
        if (token_type == Int) {
            printf("token is: %i\n", token_val);
        } else if (token_type == Char) {
            printf("token is: %c\n", token_val);
        } else if (token_type == String) {
            printf("token is: %s\n", (char *) token_val);
        } else if (token_type == Id) {
            printf("token is : %s\n", (char *)((identifer *)token_val)-> Name);
        }
        else {}

        func_call();
        
        next();
    }
}

int eval() {
    int op, *tmp;
    while (1) {
        op = *pc++;

        switch (op)
        {
            case EXIT:
                printf("exit\n");
                return 0;
                break;
            
            default:
                printf("unknown instruction:%d\n", op);
                return -1;
        }

    }
    return 0;
}

int main (int argc, char *argv[]) {
    if (argc != 2) {
        printf("Usage: %s <filename>\n", argv[0]);
        return 1;
    }

    int fptr, text_size;

    fptr = open(argv[1], O_RDONLY);

    if (fptr < 0) {
        printf("Cannot open file %s\n", argv[1]);
        return 1;
    }

    const int poolsize = 256*1024;

    if (!(src = old_src = (char *)malloc(poolsize))) {
        printf("Cannot allocate memory\n");
        return 1;
    }

    if (!(data = (char *)malloc(poolsize))) {
        printf("Cannot allocate memory\n");
        return 1;
    }

    if (!(stack = (int *)malloc(poolsize))) {
        printf("Cannot allocate memory\n");
        return 1;
    }

    if (!(text = old_text = (int *)malloc(poolsize))) {
        printf("Cannot allocate memory\n");
        return 1;
    }

    if (!(symbols = (identifer *)malloc(poolsize))) {
        printf("Cannot allocate memory\n");
        return 1;
    }

    memset(src, 0, poolsize);
    memset(stack, 0, poolsize);
    memset(data, 0, poolsize);
    memset(text, 0, poolsize);
    memset(symbols, 0, poolsize);

    if ((text_size = read(fptr, src, poolsize - 1)) <= 0) {
        printf("Cannot read file %s\n", argv[1]);
        return 1;
    }

    src[text_size] = 0; // EOF
    // src = "console.log(\"Hello, world2021!\");";

    pc = text;

    program();

    int i = 0;
    text[i++] = EXIT;

    int const return_value = eval();

    close(fptr);

    free(old_src);
    free(data);
    free(stack);
    free(text);
    free(symbols);

    return return_value;
}