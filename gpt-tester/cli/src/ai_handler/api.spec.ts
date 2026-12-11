import { describe, expect, it } from "bun:test";

import aiMap, { AIHandler } from "./ai";
import { checkAIResponse, cleanAIResponse } from "@/utils/text";

describe("AIHandler", () => {
    // TS fails here, aiMap is explicitly defined with keys of AIName, but ts still considers it a string
    for (const ai in aiMap) {
        it(`should work with ${ai}`, async () => {
            const response = await AIHandler.askQuestion({ name: ai as AIName }, "1+1=");
            expect(response).toContain(`2`);
        });
    }
});

describe("AIHandler with custom AIs", () => {
    const aiArr = [
        { name: "ChatGPT", version: "o1-mini" },
        { name: "Claude", version: "claude-3-7-sonnet-20250219" },
    ] as FullAI[];
    for (const ai of aiArr) {
        it(`should work with ${ai.name} ${ai.version}`, async () => {
            const response = await AIHandler.askQuestion(ai, "1+1=");
            expect(response).toContain(`2`);
        });
    }
});

describe("Input Parsing", () => {
    const iteration = 10;
    for (const ai in aiMap) {
        it(
            `should parse input for ${ai} ${iteration} times`,
            async () => {
                for (let i = 0; i < iteration; i++) {
                    const response = await AIHandler.runQuestions(
                        { name: ai as AIName },
                        `What is the value of 1+1?
                    A. 1
                    B. 2
                    C. 3
                    D. 4
                        What is 5^3?
                    A. 5
                    B. 25
                    C. 125
                    D. 625`
                    );
                    console.log(response);

                    const parsedRes = JSON.parse(cleanAIResponse(response)) as string[];
                    expect(checkAIResponse(parsedRes[0], "B. 2")).toBe(true);
                    expect(checkAIResponse(parsedRes[1], "C. 125")).toBe(true);
                    // Stall 200ms
                    await Bun.sleep(200);
                }
            },
            {
                timeout: 1000 * 60 * 4,
            }
        );
    }
});
