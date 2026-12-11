// analyze_passwd.cpp
#include <iostream>
#include <fstream>
#include <sstream>
using namespace std;

int main()
{
    ifstream file("/etc/passwd");
    string line;
    int total = 0, bash = 0, low_uid = 0;

    while (getline(file, line))
    {
        total++;
        stringstream ss(line);
        string parts[7];
        for (int i = 0; i < 7; i++)
            getline(ss, parts[i], ':');
        if (parts[6] == "/bin/bash")
            bash++;
        if (stoi(parts[2]) < 1000)
            low_uid++;
    }

    cout << "Total users: " << total << "\nBash users: " << bash << "\nUID < 1000: " << low_uid << endl;
}
