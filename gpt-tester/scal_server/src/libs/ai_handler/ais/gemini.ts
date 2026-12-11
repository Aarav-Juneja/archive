import { GoogleGenerativeAI } from "@google/generative-ai";
import { LanguageModel } from "../base";
import debug from "debug";

const log = debug("app:ai:gemini");

type GeminiModel = "gemini-1.5-flash" | "gemini-1.5-regular";

export class Gemini extends LanguageModel {
    genAI: GoogleGenerativeAI;
    constructor(apiKey?: string) {
        super("Gemini", apiKey);
        this.genAI = new GoogleGenerativeAI(this.apiKey);
    }

    async sendMessage(msg: string): Promise<string> {
        const model = this.genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
        const res = await model.generateContent(msg);
        return res.response.text();
    }

    async generateQuestions(msg: string): Promise<string> {
        const model = this.genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
        const res = await model.generateContent(
            "Generate five questions relating to the following subject: " + msg
        );
        return res.response.text();
    }

    async analyzeResponses(msg: string): Promise<string> {
        log("Sending to Gemini");
        const model = this.genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
        const res = await model.generateContent(
            "Answer the following questions giving only the answers and no other information with a \n seperating each answer. If it's multiple choice ONLY return the letter of the answer without actually giving the answer itself.: " +
                msg
        );
        const ans = res.response.text();
        log(ans);
        return ans;
    }

    async getModel(gpt: GeminiModel) {
        return this.genAI.getGenerativeModel({ model: gpt });
    }

    async sendNewMessage(model: any, msg: string): Promise<string> {
        const res = await model.generateContent(msg);
        return res.response.text();
    }
}
