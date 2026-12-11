import { PrismaClient } from "@prisma/client";
import { logE, logV, logD } from "./utils/log";

const [error, verbose, debug] = [logE, logV, logD].map(fn => fn("db"));

export const prisma = new PrismaClient();

/**
 * Used in `runs` to fetch database output based on CLI testId
 * @param testId The test Id
 * @returns Database output
 */
export const getQuestions = async (testId: number) => {
    // Get the questions
    const dbData = await prisma.test.findUnique({
        where: {
            id: testId,
        },
        include: {
            questions: {
                include: {
                    answers: true,
                },
            },
        },
    });

    if (!dbData) {
        error(`Test ${testId} not found`);
        throw new Error("Test not found");
    }
    return dbData;
};