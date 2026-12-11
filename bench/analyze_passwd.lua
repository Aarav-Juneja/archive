local total_users = 0
local bash_users = 0
local uid_below_1000 = 0

for line in io.lines("/etc/passwd") do
  local fields = {}
  for field in string.gmatch(line, "([^:]+)") do
    table.insert(fields, field)
  end

  -- Make sure it's a valid line with exactly 7 fields (POSIX /etc/passwd format)
    local uid = tonumber(fields[3])
    local shell = fields[7]

    if uid then
      total_users = total_users + 1

      if uid < 1000 then
        uid_below_1000 = uid_below_1000 + 1
      end

      if shell == "/bin/bash" then
        bash_users = bash_users + 1
      end
    end
end

print("Total users: " .. total_users)
print("Bash users: " .. bash_users)
print("UID < 1000: " .. uid_below_1000)
