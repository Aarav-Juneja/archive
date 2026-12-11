import os
import subprocess
import time

# Pre-compilation step for compiled languages
compiled_binaries = {
    "Go": {
        "source": "analyze_passwd.go",
        "binary": "analyze_passwd_go",
        "build_cmd": ["go", "build", "-o", "analyze_passwd_go", "analyze_passwd.go"]
    },
    "Rust": {
        "source": "analyze_passwd.rs",
        "binary": "analyze_passwd_rs",
        "build_cmd": ["rustc", "-o", "analyze_passwd_rs", "analyze_passwd.rs"]
    },
    "C++": {
        "source": "analyze_passwd.cpp",
        "binary": "analyze_passwd_cpp",
        "build_cmd": ["g++", "-O2", "-o", "analyze_passwd_cpp", "analyze_passwd.cpp"]
    },
    "Haskell": {
        "source": "analyze_passwd.hs",
        "binary": "analyze_passwd_hs",
        "build_cmd": ["ghc", "-o", "analyze_passwd_hs", "analyze_passwd.hs"]
    },
    "Java": {
        "source": "AnalyzePasswd.java",
        "binary": "AnalyzePasswd.class",
        "build_cmd": ["javac", "AnalyzePasswd.java"]
    }
}

# Compile step
for lang, data in compiled_binaries.items():
    print(f"Compiling {lang} source...")
    try:
        subprocess.run(data["build_cmd"], stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=True)
    except subprocess.CalledProcessError as e:
        print(f"Error compiling {lang}: {e}")

# Execution step
scripts = {
    "Python":    ("python3", "analyze_passwd.py"),
    "Ruby":      ("ruby", "analyze_passwd.rb"),
    "Go":        ("./analyze_passwd_go",),
    "Rust":      ("./analyze_passwd_rs",),
    "C++":       ("./analyze_passwd_cpp",),
    "Perl":      ("perl", "analyze_passwd.pl"),
    "Node.js":   ("node", "analyze_passwd.js"),
    "Bun (Node Exe)":       ("bun", "analyze_passwd.bun.js"),
    "Bun":       ("bun", "analyze_passwd.bun.js"),
    "Java":      ("java", "AnalyzePasswd"),
    "Haskell":   ("./analyze_passwd_hs",),
    "awk":       ("awk", "-F:", "-f", "analyze_passwd.awk", "/etc/passwd"),
    "Elixir":    ("elixir", "analyze_passwd.exs"),
    "Lua":       ("lua", "analyze_passwd.lua"),
    "Bash":      ("bash", "analyze_passwd.sh"),
}

results = []

for lang, cmd in scripts.items():
    print(f"Running {lang} script...")
    start = time.perf_counter()
    try:
        subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=3)
        duration = (time.perf_counter() - start) * 1000  # ms
        results.append((lang, duration))
    except Exception as e:
        results.append((lang, f"Error: {str(e)}"))

# Sort and display
results.sort(key=lambda x: x[1] if isinstance(x[1], float) else float('inf'))

print("\n--- Benchmark Results (Execution Time in ms) ---")
for lang, duration in results:
    print(f"{lang:10s}: {duration if isinstance(duration, float) else duration}")

