import { prisma } from "./data";

const data = (await import("../questions/database_4.json")).default;

const res = await prisma.test.create({
    data: {
        name: "Test 4",
        description: "Test 4 description",
        questions: {
            create: data.map(question => ({
                question: question.question,
                answers: {
                    create: question.choices.map(choice => ({
                        answer: choice,
                    })),
                },
                correctAnswerId: 0,
            })),
        },
        createdById: 1,
    },
    include: {
        questions: {
            include: {
                answers: true,
            },
        },
    },
});

// await Promise.all(
//     res.questions.map((question, index) =>
//         prisma.question.update({
//             where: {
//                 id: question.id,
//             },
//             data: {
//                 correctAnswerId: question.answers.find(answer => answer.answer === data[index].cor_choice[0])?.id,
//             },
//         })
//     )
// );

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
                            question.answers.find(answer => answer.answer === data[index].cor_choice[0])?.id || 0,
                    },
                })
                .then(() => console.log(index))
    )
    .reduce(function (prev, cur) {
        return prev.then(() => cur());
    }, Promise.resolve())
    .then(() => console.log("done"));
console.log("x");
