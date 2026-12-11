export default async function parseFile(filePath: string, format: number) {
    const questions = await readFile(filePath);
    let formattedQuestions: ParsedQuestion[];
    if (format == 0) {
        formattedQuestions = questions.map(question => ({
            question: question.question,
            options: question.choices,
            answer: question.cor_choice[0],
        }));
    } else {
        throw new Error("Unsupported format");
    }
    return formattedQuestions;
}

export async function readFile(filePath: string) {
    const file = Bun.file(filePath);
    if (!(await file.exists())) {
        throw new Error("File does not exist");
    }
    let questions: any[] = [];
    if (file.type.includes("json")) {
        questions = await file.json();
    } else {
        throw new Error("Unsupported file type");
    }
    return questions;
}
