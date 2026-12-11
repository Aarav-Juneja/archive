import { LanguageModel } from "../base";
import OpenAI from "openai";
import { logV } from "@/utils/log";
const log = logV("ai:perplexity");

export class Perplexity extends LanguageModel {
    openai: OpenAI;
    name: AIName = "Perplexity";
    constructor(apiKey?: string) {
        super("Perplexity", apiKey);
        this.openai = new OpenAI({
            apiKey: this.apiKey,
            baseURL: "https://api.perplexity.ai",
        });
    }

    async sendMessage(model: string, msg: string, prompt: string): Promise<string> {
        log("Sending message to Perplexity");
        const res = await this.openai.chat.completions.create({
            messages: [
                { role: "system", content: prompt },
                { role: "user", content: msg },
            ],
            model: model,
        });
        log(res.choices[0].message.content);
        if (res.choices[0].message.content) {
            return res.choices[0].message.content;
        } else {
            throw new Error("No response found");
        }
    }

    async sendPlainMessage(model: string, msg: string): Promise<string> {
        log("Sending message to Perplexity");
        const res = await this.openai.chat.completions.create({
            // Note: system makes more sense especially for prompt splitting, but some models don't support it
            messages: [{ role: "user", content: msg }],
            model,
        });
        log(res.choices[0].message.content);
        if (res.choices[0].message.content) {
            return res.choices[0].message.content;
        } else {
            throw new Error("No response found");
        }
    }
}
