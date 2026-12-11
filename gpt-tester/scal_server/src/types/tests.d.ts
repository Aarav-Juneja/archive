interface Question {
    question: string;
    options: string[];
    correct: number;
}

interface SetData {
    setData: Question[];
    setName: string;
}
