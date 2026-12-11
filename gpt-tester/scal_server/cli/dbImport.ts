// import { prisma } from "./data";

const file = Bun.file("../logs/copy/claude.txt");
const outfile = Bun.file("../logs/copy/1_out.txt");
if (!(await file.exists())) {
    throw new Error("File does not exist");
}

const txt = await file.text();
const lines = txt.replaceAll(/2024-09.* app:filewrite /g, "").split("\n");

let totArr: any[] = [];

// Apply special operation for first 200 lines
// const x = lines[0].replaceAll(/(\d)*\. /g, "").split(" ");
// totArr = totArr.concat(x, lines[1].split(" "));
// // 2 means line 3 and 800 means line 800
// totArr = totArr.concat(lines.slice(2, 800).map(x => x.replaceAll(/(\d)*\. /g, "").trim()));
// console.log(totArr);
// // 800 means line 801
// totArr = totArr.concat(lines[800].split(" "));
// totArr = totArr.concat(lines.slice(801, 980).map(x => x.replaceAll(/([a-z]|[A-Z]|\.|-|,|'|&)*/g, "").trim()));

// Claude work
// totArr = lines
//     .slice(1616)
//     .map(line =>
//         line.replaceAll(/[Aa]/g, "0").replaceAll(/[Bb]/g, "1").replaceAll(/[Cc]/g, "2").replaceAll(/[Dd]/g, "3")
//     );

// Gemini work
// totArr = totArr.concat(
//     lines.slice(0, 200).map(x =>
//         x
//             .replaceAll(/(\d)*\. /g, "")
//             .replaceAll(/[Aa]/g, "0")
//             .replaceAll(/[Bb]/g, "1")
//             .replaceAll(/[Cc]/g, "2")
//             .replaceAll(/[Dd]/g, "3")
//             .trim()
//     ),
//     lines.slice(200, 4290),
//     lines.slice(4291, 4491).map(x =>
//         x
//             .replaceAll(/(\d)*\. /g, "")
//             .replaceAll(/[Aa]/g, "0")
//             .replaceAll(/[Bb]/g, "1")
//             .replaceAll(/[Cc]/g, "2")
//             .replaceAll(/[Dd]/g, "3")
//             .trim()
//     ),
//     lines.slice(4492, 8588),
//     lines.slice(8589, 8789).map(x =>
//         x
//             .replaceAll(/(\d)*\. /g, "")
//             .replaceAll(/[Aa]/g, "0")
//             .replaceAll(/[Bb]/g, "1")
//             .replaceAll(/[Cc]/g, "2")
//             .replaceAll(/[Dd]/g, "3")
//             .trim()
//     ),
//     lines.slice(8790, 12885),
//     lines.slice(12886, 14934).map(x => x.replaceAll(/\./g, "").trim()),
//     lines.slice(14935, 19031),
//     lines.slice(19032, 19047).map(x => x.replaceAll(/\./g, "").trim())
// );

// ChatGPT 2
// totArr = totArr.concat(
//     lines.slice(1004, 1269).map(x => x.replaceAll(/\. [A-Z]\. .*/g, "").trim()),
//     lines.slice(1269, 1668).map(x => x.replaceAll(/(\d)*\. /g, "").trim()),
//     lines.slice(1668, 1747).map(x => x.replaceAll(/\. [A-Z]\. .*/g, "").trim()),
//     lines.slice(1747, 1946).map(x => x.replaceAll(/(\d)*\. /g, "").trim()),
//     lines.slice(1946, 1950).map(x => x.replaceAll(/\. [A-Z]\. .*/g, "").trim())
// );

// Claude 2
// totArr = lines.slice(1004).map(x =>
//     x
//         .replaceAll(/(\d)*\. /g, "")
//         .replaceAll(/[Aa]/g, "0")
//         .replaceAll(/[Bb]/g, "1")
//         .replaceAll(/[Cc]/g, "2")
//         .replaceAll(/[Dd]/g, "3")
//         .trim()
// );

// Gemini 2
// totArr = totArr.concat(
//     lines.slice(1004, 1204).map(x =>
//         x
//             .replaceAll(/(\d)*\. /g, "")
//             .replaceAll(/[Aa]/g, "0")
//             .replaceAll(/[Bb]/g, "1")
//             .replaceAll(/[Cc]/g, "2")
//             .replaceAll(/[Dd]/g, "3")
//             .trim()
//     ),
//     lines.slice(1204, 5300),
//     lines.slice(5301, 5502).map(x =>
//         x
//             .replaceAll(/(\d)*\. /g, "")
//             .replaceAll(/[Aa]/g, "0")
//             .replaceAll(/[Bb]/g, "1")
//             .replaceAll(/[Cc]/g, "2")
//             .replaceAll(/[Dd]/g, "3")
//             .trim()
//     ),
//     lines.slice(5502, 9598),
//     lines.slice(9600, 11647).map(x =>
//         x
//             .replaceAll(/(\d)*\. /g, "")
//             .replaceAll(/[Aa]/g, "0")
//             .replaceAll(/[Bb]/g, "1")
//             .replaceAll(/[Cc]/g, "2")
//             .replaceAll(/[Dd]/g, "3")
//             .trim()
//     ),
//     lines.slice(11648, 11652).map(x => x.replaceAll(/\./g, "").trim())
// );

// GPT 3
// totArr = totArr.concat(
//     lines.slice(491, 552).map(x => x.replaceAll(/\. [A-Z]\. .*/g, "").trim()),
//     lines[552].split("|"),
//     lines[553].split(". ")
// );

// Claude 3
// totArr = lines.slice(491).map(line =>
//     line
//         .replaceAll(/(\d)*\. /g, "")
//         .replaceAll(/[Aa]/g, "0")
//         .replaceAll(/[Bb]/g, "1")
//         .replaceAll(/[Cc]/g, "2")
//         .replaceAll(/[Dd]/g, "3")
// );

// Gemini 3/4 491/511
// totArr = lines.slice(511);

// ChatGPT 4
// totArr = totArr.concat(
//     lines[511].split("|"),
//     lines.slice(512, 711).map(x => x.replaceAll(/(\d)*\. /g, "")),
//     lines[711].split(". ")
// );

// Claude 4
// totArr = lines
//     .slice(511)
//     .map(line =>
//         line.replaceAll(/[Aa]/g, "0").replaceAll(/[Bb]/g, "1").replaceAll(/[Cc]/g, "2").replaceAll(/[Dd]/g, "3").trim()
//     );

// IDs
totArr = lines.slice(0, 1616);

totArr = totArr.map(x => x.trim()).filter(x => x != "");

const writer = outfile.writer();
totArr.forEach(line => {
    writer.write(line + "\n");
});

console.log(totArr);
