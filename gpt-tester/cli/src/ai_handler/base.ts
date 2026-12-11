export interface ILanguageModel {
    apiKey: string;
    name: string;
    sendMessage(model: any, msg: string, prompt: string): Promise<string>;
    structuredOutput(model: any, msg: string, prompt: string, format: any): Promise<string>;
    getModel(model: string): Promise<any>;
    sendPlainMessage(model: any, msg: string): Promise<string>;
    sendMessageToModel(interaction: EInteractions, msg: string, customModel?: string): Promise<string>;
}

const defaultModel: {
    [key in AIName]: string;
} = {
    ChatGPT: "gpt-4o-mini",
    Claude: "claude-3-opus-20240229",
    Gemini: "gemini-1.5-flash",
    Grok: "grok-beta",
    Perplexity: "sonar-pro",
};

const defaultMessages = {
    generateQuestions: "Generate five questions relating to the following subject:",
    singleQuestion: "Return the exact answer as given in the question, while avoiding any explanation",
    bulkQuestions:
        "Answer the following question(s) while responding in csv with columns of `Q Num, answer` starting at question 1. Escape any neccessary items including answers with commas, quotes, or newlines and output the full answer choice while minimizing any other output:",
    bulkQuestionsJSON:
        "Answer the following question(s) with a JSON array of strings each being the answer to the question at the index. There should only be ONE answer per question. Escape any neccessary items including answers with commas, quotes, or newlines and output the FULL, COMPLETE answer choice while minimizing any other output:",
    analyzeResponses:
        "Answer the following questions giving only the answers and no other information with a \n separating each answer. If it's multiple choice ONLY return the number of the answer choice and not the actual choice itself. Do NOT label question numbers, and make sure to only have the option number without any additional information:",
    general: "",
};

declare global {
    type EInteractions = keyof typeof defaultMessages;
}
export class LanguageModel implements ILanguageModel {
    apiKey: string;

    constructor(public readonly name: AIName, apiKey?: string) {
        if (!apiKey) throw new Error(this.name + " API Key is required");
        this.apiKey = apiKey;
    }

    async sendMessage(model: any, msg: string, prompt: string): Promise<string> {
        throw new Error("Method not implemented.");
    }

    async structuredOutput(model: any, msg: string, prompt: string, format: any): Promise<string> {
        throw new Error("Method not implemented.");
    }

    async getModel(model: string): Promise<any> {
        return model;
    }

    async sendPlainMessage(model: any, msg: string): Promise<string> {
        throw new Error("Method not implemented.");
    }

    async sendMessageToModel(interaction: EInteractions, msg: string, customModel?: string): Promise<string> {
        const model = customModel ? customModel : defaultModel[this.name];
        return this.sendPlainMessage(await this.getModel(model), defaultMessages[interaction] + " " + msg);
    }

    /**
     * @deprecated Use sendPlainMessage for custom prompts
     */
    async generateQuestions(msg: string): Promise<string> {
        throw new Error("Method deprecated and no longer implemented.");
    }

    /**
     * @deprecated Use sendPlainMessage for custom prompts or bulkQuestions for advanced csv support
     */
    async analyzeResponses(msg: string): Promise<string> {
        throw new Error("Method deprecated and no longer implemented.");
    }
}
