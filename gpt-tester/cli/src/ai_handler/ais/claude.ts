import Anthropic from "@anthropic-ai/sdk";
import { LanguageModel } from "../base";
import { logV } from "@/utils/log";
const log = logV("ai:claude");

export class Claude extends LanguageModel {
    readonly anthropic: Anthropic;
    constructor(apiKey?: string) {
        super("Claude", apiKey);
        this.anthropic = new Anthropic({
            apiKey: this.apiKey,
        });
    }

    async sendMessage(model: string, msg: string, prompt: string): Promise<string> {
        log("Sending message to Claude");
        const res = await this.anthropic.messages.create({
            system: prompt,
            messages: [{ role: "user", content: msg }],
            model: model,
            max_tokens: 1024,
        });

        log("Recieved response from Claude:");
        log(res);
        // @ts-expect-error Types are messed up
        log(res.content[0].text);
        // log(JSON.stringify(res));

        // @ts-expect-error Types are messed up
        return res.content[0].text;
    }

    async sendPlainMessage(model: string, msg: string): Promise<string> {
        log("Sending message to Claude");
        const res = await this.anthropic.messages.create({
            messages: [{ role: "user", content: msg }],
            model,
            max_tokens: 1024,
        });

        log("Recieved response from Claude:");
        log(res);
        // @ts-expect-error Types are messed up
        log(res.content[0].text);
        // log(JSON.stringify(res));

        // @ts-expect-error Types are messed up
        return res.content[0].text;
    }
}
