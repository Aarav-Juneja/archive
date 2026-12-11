import type { LanguageModel, AIName as AIName } from "./base";
import { ChatGPT } from "./ais/chatgpt";
import { Claude } from "./ais/claude";
import { Gemini } from "./ais/gemini";
import debug from "debug";
import parseCSV, { parseCSVBuffer, parseCSVData } from "./parseCSV";
import type { Server } from "socket.io";

const log = debug("app:ai");

const { CLAUDE_KEY, GEMINI_KEY, CHATGPT_KEY } = process.env;

const aiMap: { [key in AIName]: LanguageModel } = {
    ChatGPT: new ChatGPT(CHATGPT_KEY),
    Claude: new Claude(CLAUDE_KEY),
    Gemini: new Gemini(GEMINI_KEY),
};

export default aiMap;

export class AIHandler {
    private io: Server;

    constructor(io: Server) {
        this.io = io;
    }
    async sendMessage(AIs: AIName[], msg: string, id: string) {
        log("Sending message to AIs");
        const responses = await Promise.all(
            AIs.map((gpt) => aiMap[gpt].sendMessageToModel("general", msg))
        );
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
        this.io.to(id).emit("api response", transformedResponses);
        log("Sent responses to client");
        return responses;
    }

    async generateQuestions(AIs: AIName, msg: string, id: string) {
        log("Generating questions");
        const response = await aiMap[AIs].sendMessageToModel("generateQuestions", msg);
        log("Recieved questions from AIs");
        log(response);
        this.io.to(id).emit("gen_questions", response);
        log("Sent questions to client");
        return response;
    }

    async analyzeResponsesMultiCaller(
        AIs: AIName | AIName[],
        msg: string | Buffer | string[][],
        id: string
    ): Promise<any> {
        let questions, answers, _numAns;
        if (msg instanceof Buffer) {
            [questions, answers, _numAns] = await parseCSVBuffer(msg);
        } else if (typeof msg === "string") {
            [questions, answers, _numAns] = await parseCSV(msg);
        } else {
            [questions, answers, _numAns] = parseCSVData(msg);
        }

        let resData;
        if (typeof AIs === "string") {
            resData = await this.analyzeResponsesMulti(AIs, questions, answers, _numAns);
        } else {
            resData = await Promise.all(
                AIs.map((ai) =>
                    this.analyzeResponsesMulti(
                        ai,
                        questions,
                        answers,
                        _numAns,
                        debug("app:ai:worker:" + ai)
                    )
                )
            );
        }
        log(resData);
        this.io.to(id).emit("res_data", resData);
        log("Sent questions to client");
        return resData;
    }
    async analyzeResponsesMulti(
        ai: AIName,
        questions: string[],
        answers: string[],
        _numAns: number,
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
            .map((v) =>
                v
                    .toLowerCase()
                    .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g, "")
                    .trim()
            )
            .flat()
            .filter((v) => v !== "");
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
            .filter((v) => v !== -1);
        const numCorrect = answers.filter((answer, i) => res[i] === answer).length;
        log(transformedResponses);
        log(numCorrect + "/" + answers.length + " correct");
        const resData = {
            numCorrect,
            len: answers.length,
            answers,
            transformedResponses,
            ai,
            correctOpts,
        };
        return resData;
    }
}
