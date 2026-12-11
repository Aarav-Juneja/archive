import { AIHandler } from "@/libs/ai_handler/ai";
import { dbInstance } from "@/db";

export class DAO {
    private db;
    constructor() {
        this.db = dbInstance();
    }

    create(
        data: {
            gpts: number[];
            id: number;
        },
        id: number
    ) {
        return this.db.testRun.create({
            data: {
                test: { connect: { id: data.id } },
                AIModelsTested: { connect: data.gpts.map(gpt => ({ id: gpt })) },
                user: { connect: { id } },
                date: new Date(),
            },
            include: { AIModelsTested: true, test: { include: { questions: { include: { answers: true } } } } },
        });
    }

    getParsedData(resData: Awaited<ReturnType<typeof this.create>>["test"]): [string, number[]] {
        // preData is prob better
        // const resData = await this.db.test.findUnique({
        //     where: { id },
        //     include: { questions: { include: { answers: true } } },
        // });

        if (!resData) {
            throw new Error("Test not found");
        }
        // An extra map statement, for a double reduce is cleaner and prob faster
        const q2 = AIHandler.parseRawQuestions(
            resData.questions.map(q => ({ question: q.question, answers: q.answers.map(a => a.answer) }))
        );
        const answers = resData.questions.map(q => q.answers.findIndex(ans => ans.id == q.correctAnswerId));
        return [q2, answers];
    }

    insertResponses(id: number, qNumbers: number[], aiRes: number[]) {
        return this.db.testRun.update({
            where: { id },
            data: {
                Responses: {
                    create: aiRes.map((v, i) => ({
                        question: { connect: { id: qNumbers[i] } },
                        selectedAnswer: { connect: { id: v } },
                    })),
                },
            },
        });
    }

    view(id: number) {
        return this.db.testRun.findMany({
            where: { id },
            include: {
                AIModelsTested: true,
                Responses: {
                    include: {
                        selectedAnswer: true,
                        question: {
                            include: {
                                answers: true,
                            },
                        },
                    },
                },
                test: true,
            },
        });
    }
}
