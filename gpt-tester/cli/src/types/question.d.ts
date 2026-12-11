interface ParsedQuestion {
    question: string;
    options: string[];
    answer: string;
}

interface IQuestion extends ParsedQuestion {
    questionID: number;
}

interface IQuestionJob extends IRunJob {
    questions: IQuestion[];
    extraData: {
        testIds: number[];
    };
}
