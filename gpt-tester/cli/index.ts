// #!/usr/bin/env bun

import program from "@/commander";
import debug from "debug";

debug.enable("app:*");

await program.parseAsync();

const options = program.opts();

console.log(options);
