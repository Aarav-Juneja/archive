# analyze_passwd.exs
lines = File.stream!("/etc/passwd") |> Enum.map(&String.trim/1)
users = Enum.map(lines, &String.split(&1, ":"))
bash = Enum.count(users, fn u -> List.last(u) == "/bin/bash" end)
low = Enum.count(users, fn u -> String.to_integer(Enum.at(u, 2)) < 1000 end)

IO.puts "Total users: #{length users}"
IO.puts "Bash users: #{bash}"
IO.puts "UID < 1000: #{low}"
