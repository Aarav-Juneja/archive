import { describe, it, expect, spyOn, mock } from "bun:test";
import parseFile, { readFile } from "./parseFile";
import type { BunFile } from "bun";

const spy = spyOn(Bun, "file");

const defaultMock = {
    exists: mock().mockResolvedValue(true),
    type: "application/json",
    json: mock().mockResolvedValue([
        {
            question: "What is the capital of France?",
            choices: ["Paris", "London", "Berlin"],
            cor_choice: ["Paris"],
        },
    ]),
} as unknown as BunFile;

describe("parseFile", () => {
    it("should parse and format questions correctly with format 0", () => {
        const filePath = "path/to/file.json";
        const format = 0;
        const expectedOutput = [
            {
                question: "What is the capital of France?",
                options: ["Paris", "London", "Berlin"],
                answer: "Paris",
            },
        ];

        spy.mockReturnValue(defaultMock);

        const result = parseFile(filePath, format);
        expect(result).resolves.toEqual(expectedOutput);
    });

    it("should exit process for unsupported format", () => {
        const filePath = "path/to/file.json";
        const format = 1;

        spy.mockReturnValue(defaultMock);

        expect(parseFile(filePath, format)).rejects.toThrow("Unsupported format");
    });
});

describe("readFile", () => {
    it("should read and parse JSON file correctly", () => {
        const filePath = "path/to/file.json";
        const expectedOutput = [
            {
                question: "What is the capital of France?",
                choices: ["Paris", "London", "Berlin"],
                cor_choice: ["Paris"],
            },
        ];
        spy.mockReturnValue(defaultMock);

        const result = readFile(filePath);

        expect(result).resolves.toEqual(expectedOutput);
    });

    it("should exit process if file does not exist", () => {
        const filePath = "path/to/nonexistent.json";
        spy.mockReturnValue({
            ...defaultMock,
            exists: mock().mockResolvedValue(false),
        } as any);

        expect(readFile(filePath)).rejects.toThrow("File does not exist");
    });

    it("should exit process for unsupported file format", () => {
        const filePath = "path/to/file.bwd";
        const format = 0;

        spy.mockReturnValue({ ...defaultMock, type: "application/bwd" } as any);

        expect(parseFile(filePath, format)).rejects.toThrow("Unsupported file type");
    });
});
