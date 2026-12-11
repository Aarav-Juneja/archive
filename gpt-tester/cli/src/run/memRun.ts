import parseFile from "@/utils/parseFile";
import { Command } from "commander";
import runQuestions from "./controller";

interface IOptions {
    format: number;
}

export default async function memRun(filePath: string, options: IOptions) {
    const questions = await parseFile(filePath, options.format);
    // await runQuestions(questions);
}

export const command = new Command("tmp")
    .description(
        `Run a test from a file without storing the result
        This command is currently disabled`
    )
    .alias("m")
    .argument("<filePath>", "Path to the file containing the test")
    .option("-f, --format <format>", "Format of the file", "0")
    .action(memRun);
