import { AIHandler } from "./ai_handler/ai";

const file = process.argv.at(2);
console.log(file);

enum EGPT {
    Claude = "Claude",
    ChatGPT = "ChatGPT",
    Gemini = "Gemini",
}
const gpt = (process.argv.at(3) || "Claude") as EGPT;

if (!file) {
    throw new Error("Please provide a file path as an argument.");
}

interface Question {
    question: string;
    choices: string[];
    cor_choice: string[];
}

const skip = 1063;

const contents: Question[] = (await import(file)).default.slice(skip);

const outFile = Bun.file(`../logs/newOut/${gpt.toLowerCase()}_answers_1_t6.txt`);
const writer = outFile.writer();

let i = 1 + skip;

const symReg = /[!.-_]/g;

for (const element of contents) {
    const e = element;
    const qText =
        e.choices.reduce((acc, val) => {
            return acc + `\n ${val}`;
        }, e.question) + "\n";

    console.log("Question Text " + i + ": ", qText);
    console.log("");

    let res;
    try {
        res = await AIHandler.optimizedAskQuestions(gpt, qText);
    } catch (error) {
        if (error?.message.includes("Candidate was blocked due to")) {
            console.log("Blocked candidate. Skipping...");
            writer.write("2\n");
            i++;
            continue;
        } else {
            console.error("Error: ", error);
            writer.write("3\n");
            i++;
            continue;
        }
    }
    console.log("Answer Text: ", res);

    // Symbols
    const parsedRes = res.replaceAll(symReg, "").trim();
    const corChoice = e.cor_choice[0]
        .replaceAll(/[A-D]\. /g, "")
        .replaceAll(symReg, "")
        .trim();

    if (parsedRes.includes(corChoice)) {
        writer.write("1\n");
    } else {
        writer.write("0\n");
    }
    i++;
    if (gpt == "Gemini") await Bun.sleep(6 * 1000);
    if (gpt == "Claude") await Bun.sleep(20 * 1000);
}

writer.end();
