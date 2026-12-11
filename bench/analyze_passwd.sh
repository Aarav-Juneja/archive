# analyze_passwd.sh
total=$(wc -l < /etc/passwd)
bash_users=$(grep -c '/bin/bash$' /etc/passwd)
low_uid=$(awk -F: '$3 < 1000' /etc/passwd | wc -l)

echo "Total users: $total"
echo "Bash users: $bash_users"
echo "UID < 1000: $low_uid"
