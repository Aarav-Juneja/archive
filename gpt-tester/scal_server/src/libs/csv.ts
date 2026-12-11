import { parse } from "csv-parse/sync";
import debug from "debug";

const log = debug("app:utils:csv");

export default async function parseCSV(fileName: string) {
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

export function parseCSVData(csvFile: string[][]): Array<{
    question: string;
    options: string[];
    correct: number;
}> {
    if (!validateCSV(csvFile)) {
        throw new Error("Invalid CSV");
    }

    log(csvFile);
    if (csvFile[0][0].toLowerCase().replace(/:/, "").trim() == "question") csvFile.shift();
    return csvFile.map(row => ({ question: row[0], options: row.slice(1, -1), correct: parseInt(row.at(-1) || "0") }));
}

export async function validateCSV(csv: string[][]): Promise<boolean> {
    return true;
}
