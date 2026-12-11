-- analyze_passwd.hs
main = do
    content <- readFile "/etc/passwd"
    let users = lines content
        parsed = map (split ':') users
        bashUsers = filter ((== "/bin/bash") . last) parsed
        lowUIDs = filter ((< 1000) . read . (!! 2)) parsed
    putStrLn $ "Total users: " ++ show (length users)
    putStrLn $ "Bash users: " ++ show (length bashUsers)
    putStrLn $ "UID < 1000: " ++ show (length lowUIDs)
  where split c = foldr (\x (y:ys) -> if x == c then []:y:ys else (x:y):ys) [[]]
