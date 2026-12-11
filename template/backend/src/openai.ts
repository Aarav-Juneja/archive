import OpenAI from "openai";
import fs from "fs";
import type { Uploadable } from "openai/core.mjs";
import debug from "debug";

const log = debug("app:openai")

const openai = new OpenAI({ apiKey: import.meta.env.OPENAI_API_KEY })

const skipRequest = true

export async function isCorrect(question: string, answer: string, correctAnswer: string): Promise<boolean> {
    if (skipRequest) {
        log("Skipping GPT request to OpenAI")
        return true
    }
    const prompt = `
    Respond with the word 'True' if the answer to the question provided by the user is correct, otherwise 'False'.
    QUESTION: ${question}
    USER ANSWER: ${answer}
    ACTUAL ANSWER: ${correctAnswer}
    `

    const response = await openai.completions.create({
        model: "gpt-3.5-turbo-instruct",
        prompt: prompt,
        max_tokens: 200,
        n: 1
    })

    return response.choices[0].text.trim().toLowerCase().includes("true")
}

export async function stt(audioPath: string | Uploadable): Promise<string> {
    if (skipRequest) {
        log("Skipping audio request to OpenAI")
        return "Hello, world!"
    }
    const response = await openai.audio.transcriptions.create({
        model: "whisper-1",
        file: typeof audioPath === "string" ? fs.createReadStream(audioPath) : audioPath,
    })
    log(response.text)
    return response.text
}
