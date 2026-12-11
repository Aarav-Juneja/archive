import { LanguageModel } from "../base";
import OpenAI from "openai";
import { logV } from "@/utils/log";
const log = logV("ai:chatgpt");

export class ChatGPT extends LanguageModel {
    openai: OpenAI;
    name: AIName = "ChatGPT";
    constructor(apiKey?: string) {
        super("ChatGPT", apiKey);
        this.openai = new OpenAI({
            apiKey: this.apiKey,
        });
    }

    async sendMessage(model: string, msg: string, prompt: string): Promise<string> {
        log("Sending message to ChatGPT");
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

    async structuredOutput(model: string, msg: string, prompt: string, format: any): Promise<string> {
        log("Sending message to ChatGPT");
        const res = await this.openai.chat.completions.create({
            messages: [
                { role: "system", content: prompt },
                { role: "user", content: msg },
            ],
            model: model,
            response_format: format, // structured outputs https://platform.openai.com/docs/guides/structured-outputs?lang=node.js&context=ex1; json mode also exists, but worse
        });
        log(res.choices[0].message.content);
        if (res.choices[0].message.content) {
            return res.choices[0].message.content;
        } else {
            throw new Error("No response found");
        }
    }

    async sendPlainMessage(model: string, msg: string): Promise<string> {
        log("Sending message to ChatGPT");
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
