// analyze_passwd.js
const fs = require('fs');
const lines = fs.readFileSync("/etc/passwd", "utf-8").split("\n").filter(Boolean);

let total = lines.length;
let bash = 0, low = 0;

lines.forEach(line => {
    let parts = line.split(":");
    if (parts[6] === "/bin/bash") bash++;
    if (parseInt(parts[2]) < 1000) low++;
});

console.log(`Total users: ${total}\nBash users: ${bash}\nUID < 1000: ${low}`);
