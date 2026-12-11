# analyze_passwd.rb
lines = File.readlines("/etc/passwd")
users = lines.map { |l| l.strip.split(":") }
bash_users = users.select { |u| u[6] == "/bin/bash" }
low_uid_users = users.select { |u| u[2].to_i < 1000 }

puts "Total users: #{users.size}"
puts "Bash users: #{bash_users.size}"
puts "UID < 1000: #{low_uid_users.size}"
