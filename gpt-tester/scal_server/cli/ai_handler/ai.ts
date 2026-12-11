import type { LanguageModel, AIName } from "./base";
import { ChatGPT } from "./ais/chatgpt";
import { Claude } from "./ais/claude";
import { Gemini } from "./ais/gemini";

// const { Claude: CLAUDE_KEY, Gemini: GEMINI_KEY, ChatGPT: CHATGPT_KEY } = process.env;

const aiMap: { [key in AIName]: LanguageModel } = {
    ChatGPT: new ChatGPT("REDACTED"),
    Claude: new Claude(
        "REDACTED"
    ),
    Gemini: new Gemini("REDACTED"),
};

export default aiMap;

export class AIHandler {
    static async optimizedAskQuestions(ai: AIName, questions: string) {
        const response = await aiMap[ai].sendMessageToModel("analyzeResponses", questions);
        return response;
    }
}
