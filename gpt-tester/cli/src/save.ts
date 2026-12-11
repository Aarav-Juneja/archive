import { Command } from "commander";
import { prisma } from "@/db";
import parseFile from "./utils/parseFile";
import { logD, logE, logV } from "./utils/log";

interface IOptions {
    format: number;
}

const [error, verbose, debug] = [logE, logV, logD].map(fn => fn("save"));

async function saveInPrisma(questions: ParsedQuestion[], testName: string) {
    const res = await prisma.test.create({
        data: {
            name: testName,
            questions: {
                create: questions.map(question => ({
                    question: question.question,
                    answers: {
                        create: question.options.map(option => ({
                            answer: option,
                        })),
                    },
                    correctAnswerId: 0,
                })),
            },
        },
        include: {
            questions: {
                include: {
                    answers: true,
                },
            },
        },
    });

    res.questions
        .map(
            (question, index) => () =>
                prisma.question
                    .update({
                        where: {
                            id: question.id,
                        },
                        data: {
                            correctAnswerId:
                                question.answers.find(answer => answer.answer === questions[index].answer)?.id || 0,
                        },
                    })
                    .then(() => debug(index))
        )
        // Handling a promise chain
        // Like promise.all but its slow
        .reduce(function (prev, cur) {
            return prev.then(() => cur());
        }, Promise.resolve())
        .then(() => {
            debug("done");
            process.exit();
        });
    debug("x");
}

export default async function save(fileName: string, testName: string, options: IOptions) {
    const files = fileName.split(",").map(s => s.trim());
    debug(files);

    const questions = await Promise.all(files.map(fileName => parseFile(fileName, options.format)));

    await saveInPrisma(questions.flat(1), testName);
}

export const command = new Command("save")
    .description("Save new questions to the database")
    .alias("s")
    .argument(
        "<fileName>",
        "Path to the file containing the questions; it may be a comma seperated string of filenames"
    )
    .argument("[testName]", "Name of the test", "CLI Test")
    .option("-f, --format <format>", "The format of the file", "0")
    .action(save);
