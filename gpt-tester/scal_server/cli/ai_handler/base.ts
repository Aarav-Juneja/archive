export interface ILanguageModel {
    apiKey: string;
    name: string;
    sendMessage(msg: string): Promise<string>;
    getModel(gpt: string): Promise<any>;
}

const defaultModel = {
    ChatGPT: "gpt-4o-mini",
    Claude: "claude-3-opus-20240229",
    Gemini: "gemini-1.5-flash",
};

const defaultMessages = {
    generateQuestions: "Generate five questions relating to the following subject: ",
    analyzeResponses: "Return the exact answer as given in the question, while avoiding any explanation",
    // "Answer the following questions giving only the answers and no other information with a \n separating each answer. If it's multiple choice ONLY return the number of the answer choice and not the actual choice itself. Do NOT label question numbers, and make sure to only have the option number without any additional information:",
    general: "",
};

export type AIName = keyof typeof defaultModel;
export type EInteractions = keyof typeof defaultMessages;

export class LanguageModel implements ILanguageModel {
    apiKey: string;

    constructor(public readonly name: AIName, apiKey?: string) {
        if (!apiKey) throw new Error(this.name + " API Key is required");
        this.apiKey = apiKey;
    }

    async sendMessage(msg: string): Promise<string> {
        throw new Error("Method not implemented.");
    }

    async generateQuestions(msg: string): Promise<string> {
        throw new Error("Method not implemented.");
    }

    async analyzeResponses(msg: string): Promise<string> {
        throw new Error("Method not implemented.");
    }

    async getModel(model: string): Promise<any> {
        return model;
    }

    async sendNewMessage(model: any, msg: string): Promise<string> {
        throw new Error("Method not implemented.");
    }

    async sendMessageToModel(interaction: EInteractions, msg: string): Promise<string> {
        return this.sendNewMessage(await this.getModel(defaultModel[this.name]), defaultMessages[interaction] + msg);
    }
}
