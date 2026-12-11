# analyze_passwd.py
with open("/etc/passwd") as f:
    lines = f.readlines()

users = [line.strip().split(":") for line in lines]
bash_users = [u for u in users if u[-1] == "/bin/bash"]
low_uid_users = [u for u in users if int(u[2]) < 1000]

print(f"Total users: {len(users)}")
print(f"Bash users: {len(bash_users)}")
print(f"UID < 1000: {len(low_uid_users)}")
