# analyze_passwd.pl
open(F, "/etc/passwd");
my ($total, $bash, $low) = (0, 0, 0);
while (<F>) {
    chomp;
    my @f = split /:/;
    $total++;
    $bash++ if $f[6] eq "/bin/bash";
    $low++ if $f[2] < 1000;
}
print "Total users: $total\nBash users: $bash\nUID < 1000: $low\n";
