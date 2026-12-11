import debug from "debug";
import { LanguageModel, type AIName } from "../base";
import OpenAI from "openai";
const log = debug("app:ai:chatgpt");

export class ChatGPT extends LanguageModel {
    openai: OpenAI;
    name: AIName = "ChatGPT";
    model = "gpt-4o-mini";
    constructor(apiKey?: string) {
        super("ChatGPT", apiKey);
        this.openai = new OpenAI({
            apiKey: this.apiKey,
        });
    }

    async sendMessage(msg: string): Promise<string> {
        log("Sending message to ChatGPT");
        const res = await this.openai.chat.completions.create({
            messages: [
                { role: "system", content: "You are a helpful assistant." },
                { role: "user", content: msg },
            ],
            model: this.model,
        });
        log(res);
        log(res.choices[0].message.content);
        if (res.choices[0].message.content) {
            return res.choices[0].message.content;
        } else {
            throw new Error("No response found");
        }
    }

    async generateQuestions(msg: string): Promise<string> {
        log("Generating questions");
        const res = await this.openai.chat.completions.create({
            messages: [
                {
                    role: "system",
                    content: "Generate five questions relating to the following subject: " + msg,
                },
            ],
            model: this.model,
        });
        log(res);
        log(res.choices[0].message.content);
        if (res.choices[0].message.content) {
            return res.choices[0].message.content;
        } else {
            throw new Error("No response found");
        }
    }

    async analyzeResponses(msg: string): Promise<string> {
        log("Analyzing responses");
        const res = await this.openai.chat.completions.create({
            messages: [
                {
                    role: "system",
                    content:
                        "Answer the following questions giving only the answers and no other information with a \n seperating each answer. If it's multiple choice ONLY return the letter of the answer.: " +
                        msg,
                },
            ],
            model: this.model,
        });
        log(res);
        log(res.choices[0].message.content);
        if (res.choices[0].message.content) {
            return res.choices[0].message.content;
        } else {
            throw new Error("No response found");
        }
    }

    async sendNewMessage(model: string, msg: string): Promise<string> {
        log("Sending message to ChatGPT");
        const res = await this.openai.chat.completions.create({
            messages: [{ role: "system", content: msg }],
            model,
        });
        log(res);
        log(res.choices[0].message.content);
        if (res.choices[0].message.content) {
            return res.choices[0].message.content;
        } else {
            throw new Error("No response found");
        }
    }
}
