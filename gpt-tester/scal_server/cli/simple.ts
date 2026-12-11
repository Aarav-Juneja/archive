import { prisma } from "./data";

const id = 16194;

const question = await prisma.question.findUnique({
    where: {
        id: id,
    },
    include: {
        answers: true,
    },
});

console.log(question);
console.log(question?.question); // Log the question with its answers
// log answers
for (const answer of question?.answers || []) {
    console.log(answer.answer); // Log each answer
}
