import { prisma } from "@/db";
import { checkAIResponse, cleanAIResponse } from "@/utils/text";
import type { IRun, StaticIRun } from "./base";

interface IStaticQuestionRun extends StaticIRun<IQuestion> {
    createDBJob(AIs: FullAI[], testId: number): Promise<number[]>;
}

export const StaticQuestionRun: IStaticQuestionRun = {
    async fetchDBData(testID: number) {
        const questions = await prisma.test.findUnique({
            where: {
                id: testID,
            },
            include: {
                questions: {
                    include: {
                        answers: true,
                    },
                },
            },
        });
        if (!questions) {
            throw new Error("Test not found");
        }
        return questions.questions.map(question => ({
            question: question.question,
            options: question.answers.map(answer => answer.answer),
            answer: question.answers.find(answer => answer.id === question.correctAnswerId)?.answer || "",
            questionID: question.id,
        }));
    },
    async initRun(AIs: FullAI[], testId): Promise<IQuestionJob["extraData"]> {
        return { testIds: await this.createDBJob(AIs, testId) };
    },
    async createDBJob(AIs, testId): Promise<number[]> {
        const testRuns = await Promise.all(
            AIs.map(b =>
                prisma.testRun.create({
                    data: {
                        AIModelsTested: {
                            connect: [
                                {
                                    name: Array.isArray(b) ? b[0] : b,
                                },
                            ],
                        },
                        test: {
                            connect: {
                                id: testId,
                            },
                        },
                        date: new Date(),
                    },
                })
            )
        );
        return testRuns.map(tr => tr.id);
    },
    divideData(data: IQuestion[], size: number): IQuestion[][] {
        return data.reduce(
            (fullArr, it) => {
                // If the array is full then push a new container
                if (fullArr[fullArr.length - 1]?.length === size) {
                    fullArr.push([]);
                }
                // Add question to last container
                fullArr[fullArr.length - 1].push(it);
                return fullArr;
            },
            [[]] as IQuestion[][]
        );
    },
};

export class QuestionRun implements IRun<IQuestion, string[]> {
    AIs: FullAI[];
    testIds: number[];
    questions?: IQuestion[];
    testId?: number;

    constructor(jobData: IQuestionJob) {
        this.AIs = jobData.AIs;

        this.testIds = jobData.extraData.testIds;
        this.questions = jobData.questions;
    }

    stringifyData(): string {
        return (
            this.questions?.reduce(
                (final, q) =>
                    final + q.options.reduce((acc: string, option: string) => acc + `${option}\n`, q.question + "\n"),
                ""
            ) || this.validateError("Questions not found")
        );
    }

    async parseJobResults(output: string[]) {
        const cleanResults = this.cleanJobResults(output);
        await this.saveJobResults(cleanResults);
    }

    cleanJobResults(output: string[]) {
        return output
            .map(cleanAIResponse)
            .map(res => JSON.parse(res) as string[])
            .map(b => {
                if (!this.questions) {
                    this.validateError("Questions not found");
                }
                if (b.length > this.questions.length) {
                    b = b.slice(0, this.questions.length);
                }
                return b.map((v, i) => checkAIResponse(v, this.questions?.[i].answer || this.validateError()));
            });
    }

    async saveJobResults(results: boolean[][]) {
        // TODO: Make this a bit more intuitive
        // Each AI
        return await Promise.all(
            this.AIs.map(async (b, i) =>
                prisma.testRun.update({
                    where: {
                        id: this.testIds[i] || this.validateError("Test ID not found"),
                    },
                    data: {
                        Responses: {
                            createMany: {
                                data: results[i].map((v, q_i) => ({
                                    questionId:
                                        this.questions?.[q_i].questionID || this.validateError("Question ID not found"),
                                    isCorrect: v,
                                })),
                            },
                        },
                    },
                })
            )
        );
    }

    validateError(message?: string): never {
        throw new Error(message || "Error in QuestionRun");
    }
}

export const RunType = {
    util: StaticQuestionRun,
    job: QuestionRun,
};
