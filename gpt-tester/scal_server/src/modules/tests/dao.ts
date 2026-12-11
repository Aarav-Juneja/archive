import { dbInstance } from "@/db";
import { parseCSVBuffer } from "@/libs/csv";
import debug from "debug";

const log = debug("app:tests:dao");

export class DAO {
    private db;
    constructor() {
        this.db = dbInstance();
    }

    async getDocData(id: number) {
        const data = await this.db.test.findFirst({
            where: {
                id,
            },
            include: {
                questions: {
                    include: {
                        answers: true,
                    },
                },
                tests: {
                    include: {
                        Responses: true,
                        AIModelsTested: true,
                    },
                },
            },
        });
        const chartTotals: { [key: string]: number } = {};
        const chartValues = data?.tests.reduce((acc, test) => {
            const aiName = test.AIModelsTested[0].name;
            if (!chartTotals[aiName]) {
                chartTotals[aiName] = 0;
            }
            chartTotals[aiName] += 1;
            test.Responses.forEach(res => {
                if (!acc[res.questionId]) {
                    acc[res.questionId] = {};
                }
                if (!acc[res.questionId][aiName]) {
                    acc[res.questionId][aiName] = 0;
                }
                if (res.selectedAnswerId === data.questions.find(q => q.id === res.questionId)?.correctAnswerId) {
                    acc[res.questionId][aiName]++;
                }
            });
            return acc;
        }, {} as { [key: number]: { [gpt: string]: number } });
        // REturn as an obj of questions, indexed by id, and total of various gpt performance on that
        return {
            data,
            chartValues,
            chartTotals,
        };
    }

    async create(setData: SetData, userId: number) {
        const createdTest = await this.db.test.create({
            data: {
                name: setData.setName,
                questions: {
                    create: setData.setData.map(question => ({
                        question: question.question,
                        answers: {
                            create: question.options.map(option => ({
                                answer: option,
                            })),
                        },
                        correctAnswerId: 0,
                    })),
                },
                createdBy: { connect: { id: userId } },
            },
            include: {
                questions: {
                    include: {
                        answers: true,
                    },
                },
            },
        });

        log(createdTest);
        log(setData);

        await Promise.all(
            createdTest.questions.map((question, index) =>
                this.db.question.update({
                    where: {
                        id: question.id,
                    },
                    data: {
                        correctAnswerId: question.answers.find(
                            answer => answer.answer === setData.setData[index].options[setData.setData[index].correct]
                        )?.id,
                    },
                })
            )
        );
    }

    async createFile(file: Express.Multer.File, uid: number) {
        const csv = await parseCSVBuffer(file.buffer);
        await this.create(
            {
                setName: file.originalname,
                setData: csv,
            },
            uid
        );
    }
}
