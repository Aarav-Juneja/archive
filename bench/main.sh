#!/bin/bash

set -e

# Compile binaries
echo "Compiling Go..."
go build -o analyze_passwd_go analyze_passwd.go

echo "Compiling Rust..."
rustc -o analyze_passwd_rs analyze_passwd.rs

echo "Compiling C++..."
g++ -O2 -o analyze_passwd_cpp analyze_passwd.cpp

echo "Compiling Haskell..."
ghc -o analyze_passwd_hs analyze_passwd.hs

echo "Compiling Java..."
javac AnalyzePasswd.java

echo "Ready to benchmark"

hyperfine \
  --warmup 3 \
  -N \
  './analyze_passwd_go' \
  './analyze_passwd_rs' \
  './analyze_passwd_cpp' \
  './analyze_passwd_hs' \
  'java AnalyzePasswd' \
  'python3 analyze_passwd.py' \
  'ruby analyze_passwd.rb' \
  'perl analyze_passwd.pl' \
  'node analyze_passwd.js' \
  'bun analyze_passwd.js' \
  'lua analyze_passwd.lua' \
  'elixir analyze_passwd.exs' \
  'awk -F: -f analyze_passwd.awk /etc/passwd'
