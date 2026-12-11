import type { LanguageModel, AIName } from "./base";
import { ChatGPT } from "./ais/chatgpt";
import { Claude } from "./ais/claude";
import { Gemini } from "./ais/gemini";
import debug from "debug";
import type { Server } from "socket.io";
import { constants } from "@/constants";

const log = debug("app:ai");
const log2 = debug("app:filewrite");

const { Claude: CLAUDE_KEY, Gemini: GEMINI_KEY, ChatGPT: CHATGPT_KEY } = constants.AIs;

const aiMap: { [key in AIName]: LanguageModel } = {
    ChatGPT: new ChatGPT(CHATGPT_KEY),
    Claude: new Claude(CLAUDE_KEY),
    Gemini: new Gemini(GEMINI_KEY),
};

export default aiMap;

export class AIHandler {
    static async sendMessage(AIs: AIName[], msg: string, id: string) {
        log("Sending message to AIs");
        const responses = await Promise.all(AIs.map(gpt => aiMap[gpt].sendMessageToModel("general", msg)));
        log("Recieved responses from AIs");
        log(responses);
        const transformedResponses = responses
            .map((response, i) => {
                return {
                    [AIs[i]]: response,
                };
            })
            .reduce((acc: any, val: any): any => {
                return { ...acc, ...val };
            }, {});
        log("Sent responses to client");
        return responses;
    }

    static async generateQuestions(AIs: AIName, msg: string, id: string) {
        log("Generating questions");
        const response = await aiMap[AIs].sendMessageToModel("generateQuestions", msg);
        log("Recieved questions from AIs");
        log(response);
        log("Sent questions to client");
        return response;
    }

    static parseRawQuestions(
        data: Array<{
            question: string;
            answers: string[];
        }>
    ) {
        return data
            .reduce(
                (a, e, i) =>
                    a +
                    e.answers.reduce((acc, val, i) => {
                        return acc + `\n ${i}. ` + val;
                    }, `Q${i}. ${e.question}`) +
                    "\n",
                ""
            )
            .trim();
    }

    static async analyzeResponsesMulti(
        ai: AIName,
        questions: string[],
        answers: string[],
        log = debug("app:ai:worker")
    ) {
        const qStr = questions.reduce((acc, val) => acc + val, "");
        log(answers);
        log(questions);
        log("Generating questions");
        const response = await aiMap[ai].sendMessageToModel("analyzeResponses", qStr);
        log("Recieved questions from AIs");
        log(response);
        const res = response
            .split(/\n| |\\n/)
            .map(v =>
                v
                    .toLowerCase()
                    .replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, "")
                    .trim()
            )
            .flat()
            .filter(v => v !== "");
        log(res);
        if (res.length > answers.length) {
            res.splice(answers.length);
        }
        const transformedResponses = res.reduce((acc, val, i) => {
            return { ...acc, [questions[i].split("\n")[0]]: val };
        }, {});
        const correctOpts = answers
            .reduce<number[]>((acc, val, i) => {
                return [...acc, val === res[i] ? i : -1];
            }, [])
            .filter(v => v !== -1);
        const numCorrect = answers.filter((answer, i) => res[i] === answer).length;
        log(transformedResponses);
        log(numCorrect + "/" + answers.length + " correct");
        const resData = {
            numCorrect,
            len: answers.length,
            answers,
            transformedResponses,
            ai, // Intuitive
            correctOpts, // arr of all correct answers
        };
        return resData;
    }

    static async optimizedAskQuestions(ai: AIName, questions: string, numQ: number) {
        const log = debug("app:ai:worker:" + ai);
        // log(questions);
        // log("Generating questions");
        const response = await aiMap[ai].sendMessageToModel("analyzeResponses", questions);
        // log2(response);
        log("Recieved answer from AIs");
        log(response);
        const res = response
            .split(/\n| |\\n/)
            .map(v => v.toLowerCase().replace(/\D+/g, "").trim())
            .filter(v => v != "")
            .map(v => Number(v))
            .flat()
            .filter(v => !Number.isNaN(v));
        // log(res);
        if (res.length > numQ) {
            res.splice(numQ);
        }
        return res;
    }
}
