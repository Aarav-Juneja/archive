import { prisma } from "./data";

const file = Bun.file("../logs/copy/1_out.txt");
const outfile = Bun.file("../logs/copy/1_db.txt");

const writer = outfile.writer();

if (!(await file.exists())) {
    throw new Error("File does not exist");
}

const txt = await file.text();
const lines = txt.split("\n");

for (const i of lines) {
    await prisma.question
        .findUnique({
            where: {
                id: Number(i),
            },
        })
        .then(question =>
            prisma.answer.findFirst({
                where: {
                    questionId: question?.id,
                    id: question?.correctAnswerId,
                },
            })
        )
        .then(answer => {
            switch (answer?.answer[0]) {
                case "A":
                    writer.write("0\n");
                    break;
                case "B":
                    writer.write("1\n");
                    break;
                case "C":
                    writer.write("2\n");
                    break;
                case "D":
                    writer.write("3\n");
                    break;
                default:
                    writer.write("-1\n");
                    break;
            }
        })
        .catch(error => {
            console.error(`Error fetching question with ID ${i}:`, error);
        });
}

writer.end(); // Close the writer after writing all lines

console.log("Finished writing to the output file."); // Log completion message
