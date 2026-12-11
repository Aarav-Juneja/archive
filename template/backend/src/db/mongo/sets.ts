import mongoose, { Schema } from "mongoose";

enum QuestionType {
    toss = "toss",
    bonus = "bonus"
}

interface ISet {
    title: string;
    description: string;
    questions: Array<{
        question: string;
        answer: string;
        description?: string;
        qType?: QuestionType;
    }>
}

const setSchema = new Schema<ISet>({
    title: { type: String, required: false, default: "Untitled" },
    description: { type: String, required: false, default: "None" },
    questions: [{
        question: { type: String, required: true },
        answer: { type: String, required: true },
        description: { type: String, required: false },
        qType: { type: String, required: false }
    }]
});

const setModel = mongoose.model<ISet>("set", setSchema);

export { type ISet, setSchema, setModel };
