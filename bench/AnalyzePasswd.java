// AnalyzePasswd.java
import java.nio.file.*;
import java.util.*;

public class AnalyzePasswd {
    public static void main(String[] args) throws Exception {
        List<String> lines = Files.readAllLines(Paths.get("/etc/passwd"));
        int total = lines.size(), bash = 0, low = 0;

        for (String line : lines) {
            String[] parts = line.split(":");
            if (parts[6].equals("/bin/bash")) bash++;
            if (Integer.parseInt(parts[2]) < 1000) low++;
        }

        System.out.printf("Total users: %d\nBash users: %d\nUID < 1000: %d\n", total, bash, low);
    }
}
