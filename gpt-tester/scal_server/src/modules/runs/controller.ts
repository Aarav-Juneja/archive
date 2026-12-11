import type express from "express";
import { DAO } from "./dao";
import { AIHandler } from "@/libs/ai_handler/ai";
import debug from "debug";
import type { AIName } from "@/libs/ai_handler/base";
const log = debug("app:runs:controller");

export default class Controller {
    private dao;
    constructor() {
        // Initialize the controller
        this.dao = new DAO();
    }

    async createSplit(testId: number, gptId: number, uid: number) {
        const testRun = await this.dao.create(
            {
                gpts: [gptId],
                id: testId,
            },
            uid
        );
        testRun.test.questions.map(q => debug("app:filewrite")(q.id));

        let n = 1;
        for (let i = 0; i < Math.ceil(testRun.test.questions.length / n); i++) {
            log("------------");
            const [questions, answers] = this.dao.getParsedData({
                questions: testRun.test.questions.slice(i * n, (i + 1) * n),
            } as any);
            const aiRes = await AIHandler.optimizedAskQuestions(
                testRun.AIModelsTested[0].name as AIName,
                questions,
                answers.length
            );
            const wait = Bun.sleep(21 * 1000);

            // const matched = testRun.AIModelsTested.reduce(
            //     (v, i, ind) => ({
            //         ...v,
            //         [i.name]: aiRes[ind],
            //     }),
            //     {}
            // );
            // log(aiRes);
            // console.table(aiRes);
            // log(matched);
            // console.table(matched);
            log(questions);
            // log(answers);
            // const qNumbers = testRun.test.questions.map(i => i.id);
            // const ansId = aiRes.map((v, i) => testRun.test.questions[i].answers[v].id);
            // const x = await this.dao.insertResponses(testRun.id, qNumbers, ansId);
            // log(x);
            await wait;
        }
    }

    async create(testId: number, gptId: number, uid: number) {
        const testRun = await this.dao.create(
            {
                gpts: [gptId],
                id: testId,
            },
            uid
        );
        const [questions, answers] = this.dao.getParsedData(testRun.test);
        const aiRes = await AIHandler.optimizedAskQuestions(
            testRun.AIModelsTested[0].name as AIName,
            questions,
            answers.length
        );
        const matched = testRun.AIModelsTested.reduce(
            (v, i, ind) => ({
                ...v,
                [i.name]: aiRes[ind],
            }),
            {}
        );
        log(aiRes);
        // console.table(aiRes);
        log(matched);
        // console.table(matched);
        log("Finished AI processing");
        log(questions);
        log(answers);
        const qNumbers = testRun.test.questions.map(i => i.id);
        const ansId = aiRes.map((v, i) => testRun.test.questions[i].answers[v].id);
        const x = await this.dao.insertResponses(testRun.id, qNumbers, ansId);
        log(x);
    }

    async multiCreate(req: express.Request, res: express.Response) {
        const body = req.body as { gpts: number[]; id: number };
        res.sendStatus(200);
        this.createSplit(body.id, body.gpts[0], req.session.user.id);
        // await Promise.all(body.gpts.map(gptId => this.createSplit(body.id, gptId, req.session.user.id)));
    }

    async view(req: express.Request, res: express.Response) {
        const runs = await this.dao.view((req.query as unknown as { [key: string]: number }).id);
        res.json(runs);
    }
}
