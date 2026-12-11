import stopwords from "stopword";
import { getDocument } from "pdfjs-dist";
import debug from "debug";
const log = debug("app:pdf");
const log_b = debug("app:pdf:basic");
const log_v = debug("app:pdf:verbose");
const log_e = debug("app:error:pdf");
const parse = async (file: string | ArrayBuffer | ArrayBufferLike) => {
    // @ts-expect-error
    const doc = await getDocument(file).promise;
    let pageNum = 0;

    const rawPages = await Promise.all([...Array(doc.numPages)].map(async (_, i) => {
        const page = await doc.getPage(i + 1);
        const txt = await page.getTextContent();

        // @ts-expect-error
        return txt.items.map(i => i.str.toLowerCase().trim()).filter(t => t !== "");
    }));


    let txtArr = rawPages[0];

    // Can add ...stopwords.eng, if you want to remove English stopwords
    // The problem is that titles that include stop words could still be removed
    const expectedCommon = ["question", "answer", "toss", "bonus"];

    // Get all common elements from the pages
    async function getCommonElements() {
        const common = rawPages.reduce((acc, cur) => {
            return acc.filter(i => cur.includes(i));
        }, txtArr).filter(item => !expectedCommon.some(v => item.includes(v)));
        return common;
    }

    function startNextQuestion() {
        const qType = txtArr.find(i => i.includes("toss") || i.includes("bonus"));
        if (!qType) return false;
        log_v(qType);
        txtArr.splice(0, txtArr.indexOf(qType))
        log_v(txtArr);
        return qType.includes("toss") ? "toss" : "bonus";
    }

    function answerIndex() {
        const ansIndex = txtArr.findIndex(i => i.includes("answer") && !i.includes("short"));
        if (ansIndex === -1) return false;
        log_v(ansIndex);
        return ansIndex;
    }

    async function nextPage() {
        pageNum++;
        txtArr = pages[pageNum];
    }

    const common = await getCommonElements();
    const pages = rawPages.map(page => page.filter(i => !common.includes(i)));
    txtArr = pages[0];

    log(common)

    const final: any = [];
    for (let i = 0; i < (doc.numPages); i++) {
        let question = true;
        log_v(`Page ${i + 1}`);
        while (question) {
            const res = startNextQuestion();
            question = !!res;
            const ans = answerIndex();
            if (ans === false) { log_e("No answer found"); break; };
            const q = txtArr.slice(0, ans).join(" ");
            const a = txtArr[ans];
            log(q);
            log("<=====-=====>");
            log(a);
            log(res);
            final.push({ question: q, answer: a, qType: res });
            txtArr.shift();
        }
        await nextPage()
    }
    log("Done");
    return final;
}

export default parse;

// parse("uploads/Prometheus_RR1.pdf")