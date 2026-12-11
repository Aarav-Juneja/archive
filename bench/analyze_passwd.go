// analyze_passwd.go
package main

import (
	"bufio"
	"fmt"
	"os"
	"strconv"
	"strings"
)

func main() {
	f, _ := os.Open("/etc/passwd")
	defer f.Close()

	total, bash, lowUID := 0, 0, 0
	scanner := bufio.NewScanner(f)
	for scanner.Scan() {
		total++
		parts := strings.Split(scanner.Text(), ":")
		if parts[len(parts)-1] == "/bin/bash" {
			bash++
		}
		uid, _ := strconv.Atoi(parts[2])
		if uid < 1000 {
			lowUID++
		}
	}
	fmt.Printf("Total users: %d\nBash users: %d\nUID < 1000: %d\n", total, bash, lowUID)
}
