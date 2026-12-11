import { describe, it, expect } from "bun:test";
import { AIHandler } from "./ai";

describe("parseRawQuestions", () => {
    it("should parse raw questions correctly", async () => {
        const data = [
            {
                question: "What is the capital of France?",
                answers: ["Paris", "London", "Berlin"],
            },
            {
                question: "Who is the author of Harry Potter?",
                answers: ["J.K. Rowling", "Stephen King", "George R.R. Martin"],
            },
        ];

        const expectedQuestions = [
            "Q0. What is the capital of France?\n 0. Paris\n 1. London\n 2. Berlin",
            "Q1. Who is the author of Harry Potter?\n 0. J.K. Rowling\n 1. Stephen King\n 2. George R.R. Martin",
        ].join("\n");

        const result = AIHandler.parseRawQuestions(data);
        expect(result).toEqual(expectedQuestions);
    });

    it("should increment", async () => {
        const data = [
            {
                question: "What is the capital of France?",
                answers: [],
            },
            {
                question: "Who is the author of Harry Potter?",
                answers: [],
            },
            {
                question: "What is the capital of France?",
                answers: [],
            },
            {
                question: "Who is the author of Harry Potter?",
                answers: [],
            },
        ];

        const expectedQuestions = [
            "Q0. What is the capital of France?",
            "Q1. Who is the author of Harry Potter?",
            "Q2. What is the capital of France?",
            "Q3. Who is the author of Harry Potter?",
        ].join("\n");

        const result = AIHandler.parseRawQuestions(data);
        expect(result).toEqual(expectedQuestions);
    });
});
