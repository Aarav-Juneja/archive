import { parse } from "csv-parse/sync";
import logging from "./log";

const verbose = logging.logV("utils:csv");
const error = logging.logE("utils:csv");

export default function parseCSV(csv: string) {
    try {
        return parseCSVData(
            parse(csv, {
                trim: true,
            })
        );
    } catch (e) {
        error(csv);
        error(parse(csv));
    }
}

export function parseCSVData(csvFile: string[][]) {
    const firstEl = csvFile[0][0].trim();
    if (firstEl.includes("question") || firstEl.includes("q num")) csvFile.shift();
    // TODO: Upgrade the parsing logic
    const parsed = csvFile.map(line => {
        const question = line[0];
        const answer = line[1];
        return {
            question,
            answer,
        };
    });
    return parsed;
}

export async function parseCSVOld(fileName: string): Promise<[string[], string[], number]> {
    const csv = await Bun.file(fileName).text();

    const csvFile: string[][] = parse(csv, {
        bom: true,
    });
    return parseCSVDataOld(csvFile);
}

export async function parseCSVBuffer(b: Buffer) {
    const csvFile: string[][] = parse(b, {
        bom: true,
    });
    return parseCSVDataOld(csvFile);
}

export function parseCSVDataOld(csvFile: string[][]): [string[], string[], number] {
    if (!validateCSV(csvFile)) {
        throw new Error("Invalid CSV");
    }

    verbose(csvFile);
    const numAns = 4;
    if (csvFile[0][0].toLowerCase().trim() == "question") csvFile.shift();
    const questions = csvFile.map(
        (val, i) => `${i + 1}. ${val[0]}\n` + `a. ${val[1]}\n` + `b. ${val[2]}\n` + `c. ${val[3]}\n` + `d. ${val[4]}\n`
    );
    const answers = csvFile.map(line => line[numAns + 1]);
    return [questions, answers, numAns];
}

export async function validateCSV(csv: string[][]): Promise<boolean> {
    return true;
}
