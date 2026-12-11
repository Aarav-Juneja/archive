// analyze_passwd.rs
use std::fs::File;
use std::io::{BufRead, BufReader};

fn main() {
    let file = File::open("/etc/passwd").unwrap();
    let reader = BufReader::new(file);

    let mut total = 0;
    let mut bash = 0;
    let mut low_uid = 0;

    for line in reader.lines() {
        let line = line.unwrap();
        let parts: Vec<&str> = line.split(':').collect();
        total += 1;
        if parts[6] == "/bin/bash" {
            bash += 1;
        }
        if parts[2].parse::<u32>().unwrap() < 1000 {
            low_uid += 1;
        }
    }

    println!("Total users: {}", total);
    println!("Bash users: {}", bash);
    println!("UID < 1000: {}", low_uid);
}
