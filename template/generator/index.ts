import * as fs from "fs";
import { parseArgs } from "util";
import { $ } from "bun";

function printHelp() {
    console.log(`Usage: ${positionals[0]} ${positionals[2]} <folder-name>`);
}

function mkdir(folderName: string) {
    try {
        if (!fs.existsSync(folderName)) {
            fs.mkdirSync(folderName);
        }
    } catch (err) {
        console.error(err);
    }
}

const args = Bun.argv;

const { positionals, values } = parseArgs({
    args,
    options: {
        help: { type: "boolean", short: "h" },
        git: { type: "boolean" },
        clear: { type: "boolean" },
        frontend: { type: "string", short: "f", default: "react" },
    },
    strict: true,
    allowNegative: true,
    allowPositionals: true,
});

if (values.help) {
    printHelp();
    process.exit(1);
}

if (positionals.length < 3) {
    console.log("Invalid arg length");
    printHelp();
    process.exit(1);
}

const rootDir = positionals[2];

if (values.clear) {
    fs.existsSync(rootDir) && (await $`rm -rf ${rootDir}`);
}

mkdir(rootDir);
mkdir(rootDir + "/frontend");

if (values.git) {
    await $`git init ${rootDir}`;
}

await $`rsync -av --exclude 'node_modules' ../backend2/ ${rootDir}/server/`;
