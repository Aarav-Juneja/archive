#!/bin/bash

echo "Cleaning up compiled binaries and artifacts..."

rm -f analyze_passwd_go
rm -f analyze_passwd_rs
rm -f analyze_passwd_cpp
rm -f analyze_passwd_hs
rm -f AnalyzePasswd.class
rm -f analyze_passwd *.hi *.o

echo "Done."
