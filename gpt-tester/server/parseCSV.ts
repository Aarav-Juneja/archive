import { parse } from "csv-parse/sync";
import debug from "debug";

const log = debug("app:utils:csv");

export default async function parseCSV(fileName: string): Promise<[string[], string[], number]> {
    const csv = await Bun.file(fileName).text();

    const csvFile: string[][] = parse(csv, {
        bom: true,
    });
    return parseCSVData(csvFile);
}

export async function parseCSVBuffer(b: Buffer) {
    const csvFile: string[][] = parse(b, {
        bom: true,
    });
    return parseCSVData(csvFile);
}

export function parseCSVData(csvFile: string[][]): [string[], string[], number] {
    if (!validateCSV(csvFile)) {
        throw new Error("Invalid CSV");
    }

    log(csvFile);
    const numAns = 4;
    if (csvFile[0][0].toLowerCase().trim() == "question") csvFile.shift();
    const questions = csvFile.map(
        (val, i) =>
            `${i + 1}. ${val[0]}\n` +
            `a. ${val[1]}\n` +
            `b. ${val[2]}\n` +
            `c. ${val[3]}\n` +
            `d. ${val[4]}\n`
    );
    const answers = csvFile.map((line) => line[numAns + 1]);
    return [questions, answers, numAns];
}

export async function validateCSV(csv: string[][]): Promise<boolean> {
    return true;
}
