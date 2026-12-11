import { LanguageModel } from "../base";
import OpenAI from "openai";
import { logV } from "@/utils/log";
const log = logV("ai:grok");

export class Grok extends LanguageModel {
    xai: OpenAI;
    name: AIName = "Grok";
    constructor(apiKey?: string) {
        super("Grok", apiKey);
        this.xai = new OpenAI({
            apiKey: this.apiKey,
            baseURL: "https://api.x.ai/v1",
        });
    }

    async sendMessage(model: string, msg: string, prompt: string): Promise<string> {
        log("Sending message");
        const res = await this.xai.chat.completions.create({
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
        log("Sending message");
        const res = await this.xai.chat.completions.create({
            messages: [{ role: "system", content: msg }],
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
