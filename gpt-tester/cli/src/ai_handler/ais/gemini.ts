import { GoogleGenerativeAI } from "@google/generative-ai";
import type { GenerativeModel } from "@google/generative-ai";
import { LanguageModel } from "../base";
import { logV } from "@/utils/log";

const log = logV("ai:gemini");

type GeminiModel = "gemini-1.5-flash" | "gemini-1.5-regular";

export class Gemini extends LanguageModel {
    genAI: GoogleGenerativeAI;
    constructor(apiKey?: string) {
        super("Gemini", apiKey);
        this.genAI = new GoogleGenerativeAI(this.apiKey);
    }

    async sendMessage(model: GenerativeModel, msg: string, prompt: string): Promise<string> {
        const res = await model.generateContent(prompt + " " + msg);
        return res.response.text();
    }

    async getModel(gpt: GeminiModel) {
        return this.genAI.getGenerativeModel({ model: gpt });
    }

    async sendPlainMessage(model: GenerativeModel, msg: string): Promise<string> {
        log("Sending to Gemini");
        const res = await model.generateContent(msg);
        log("Recieved from Gemini");
        log(res.response.text());
        return res.response.text();
    }
}
