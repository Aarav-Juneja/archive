import { AIHandler } from "@/ai_handler/ai";
import { logD, logE, logV } from "@/utils/log";

const AIs = [
    { name: "ChatGPT" },
    { name: "Claude" },
    { name: "Gemini" },
    { name: "Grok" },
    { name: "Perplexity" },
] as FullAI[];

// Return: AI -> Q -> correct/incorrect; based on input order
export default async function runQuestions(
    questionText: string,
    aiNames: FullAI[] = AIs,
    workerName: string = "worker"
) {
    const [error, verbose, debug] = [logE, logV, logD].map(fn => fn("run:controller:" + workerName));

    debug(questionText);

    const responses = await Promise.all(
        aiNames.map(async model => {
            const r = await AIHandler.runQuestions(model, questionText);
            verbose("Model finished" + model);
            return r;
        })
    );
    verbose(responses);

    return responses;
}
