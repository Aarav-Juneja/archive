# analyze_passwd.awk
BEGIN { total=0; bash=0; low=0 }
{ total++; if ($7 == "/bin/bash") bash++; if ($3 < 1000) low++ }
END { print "Total users:", total; print "Bash users:", bash; print "UID < 1000:", low }
