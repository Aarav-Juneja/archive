import type { LanguageModel } from "./base";
import { ChatGPT } from "./ais/chatgpt";
import { Claude } from "./ais/claude";
import { Gemini } from "./ais/gemini";
import { Grok } from "./ais/grok";
import { Perplexity } from "./ais/perplexity";

const { CLAUDE_KEY, GEMINI_KEY, CHATGPT_KEY, GROK_KEY, PERPLEXITY_KEY } = process.env;

const aiMap: { [key in AIName]: LanguageModel } = {
    ChatGPT: new ChatGPT(CHATGPT_KEY),
    Claude: new Claude(CLAUDE_KEY),
    Gemini: new Gemini(GEMINI_KEY),
    Grok: new Grok(GROK_KEY),
    Perplexity: new Perplexity(PERPLEXITY_KEY),
};

export default aiMap;

export class AIHandler {
    static async askQuestion(ai: FullAI, questions: string) {
        const { name, version } = ai;
        const response = await aiMap[name].sendMessageToModel("singleQuestion", questions, version);
        return response;
    }

    /**
     * Ask a batch of questions to the AI
     *
     * @param ai
     * @param questions Must be preparsed into a single text string; we're using the csv format
     * @returns
     */
    static async batchQuestions(ai: AIName, questions: string) {
        const response = await aiMap[ai].sendMessageToModel("bulkQuestions", questions);
        return response;
    }

    /**
     * Speaclized function to ask questions - closely aligned with the run function
     * Uses JSON format
     *
     * @param ai
     * @param questions Must be preparsed into a single text string; we're using the csv format
     * @returns
     */
    static async runQuestions(ai: FullAI, questions: string) {
        const { name, version, prompt } = ai;
        const response = await aiMap[name].sendMessageToModel(prompt || "bulkQuestionsJSON", questions, version);
        return response;
    }
}
