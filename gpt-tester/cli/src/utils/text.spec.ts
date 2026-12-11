import { describe, expect, it } from "bun:test";
import { checkAIResponse, cleanAIResponse } from "./text";

describe("cleanAIResponse", () => {
    it("should remove unnecessary characters from the response", () => {
        const response = "```csv\nQ Num,answer\n1,A\n```";
        const expectedOutput = "q num,answer\n1,a";
        expect(cleanAIResponse(response)).toEqual(expectedOutput);
    });
});

describe("checkAIResponse", () => {
    it("should match similar respones", () => {
        expect(checkAIResponse("```csv\nQ Num,answer\n1,A\n```", "Q Num,answer\n1,A")).toEqual(true);
        expect(checkAIResponse("```csv\njeff bezos\n```", "Jeff Bezos")).toEqual(true);
    });
    it("should fail on different asnwers", () => {
        expect(checkAIResponse("bob douglas", "jeff bezos")).toEqual(false);
    });
});
