import Anthropic from "@anthropic-ai/sdk";
import { LanguageModel } from "../base";
import debug from "debug";
const log = debug("app:ai:claude");

export class Claude extends LanguageModel {
    readonly anthropic: Anthropic;
    constructor(apiKey?: string) {
        super("Claude", apiKey);
        this.anthropic = new Anthropic({
            apiKey: this.apiKey,
        });
    }

    async sendMessage(msg: string): Promise<string> {
        log("Sending message to Claude");
        const res = await this.anthropic.messages.create({
            messages: [{ role: "user", content: "" + msg }],
            model: "claude-3-opus-20240229",
            max_tokens: 1024,
        });

        log("Recieved response from Claude:");
        log(res);
        // @ts-expect-error
        log(res.content[0].text);
        log(JSON.stringify(res));

        // @ts-expect-error
        return res.content[0].text;
    }

    async generateQuestions(msg: string): Promise<string> {
        log("Generating questions from Claude");
        const res = await this.anthropic.messages.create({
            messages: [
                {
                    role: "user",
                    content: "Generate five questions relating to the following subject: " + msg,
                },
            ],
            model: "claude-3-opus-20240229",
            max_tokens: 1024,
        });

        log("Recieved response from Claude:");
        log(res);
        // @ts-expect-error
        log(res.content[0].text);
        log(JSON.stringify(res));

        // @ts-expect-error
        return res.content[0].text;
    }

    async analyzeResponses(msg: string): Promise<string> {
        log("Sending message to Claude");
        const res = await this.anthropic.messages.create({
            messages: [
                {
                    role: "user",
                    content:
                        "Answer the following questions giving only the answers and no other information with a \n seperating each answer. If it's multiple choice ONLY return the letter of the answer.: " +
                        msg,
                },
            ],
            model: "claude-3-opus-20240229",
            max_tokens: 1024,
        });
        log("Recieved response from Claude:");
        log(res);
        // @ts-expect-error
        log(res.content[0].text);
        log(JSON.stringify(res));

        // @ts-expect-error
        return res.content[0].text;
    }

    async sendNewMessage(model: string, msg: string): Promise<string> {
        log("Sending message to Claude");
        const res = await this.anthropic.messages.create({
            messages: [{ role: "user", content: msg }],
            model,
            max_tokens: 1024,
        });

        log("Recieved response from Claude:");
        log(res);
        // @ts-expect-error
        log(res.content[0].text);
        log(JSON.stringify(res));

        // @ts-expect-error
        return res.content[0].text;
    }
}
