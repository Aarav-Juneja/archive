import mongoose, { Schema } from "mongoose";

enum QType {
    tossup = "tossup",
    bonus = "bonus",
    bossup = "bossup",
}

interface IGameSettings {
    singleBuzz: boolean;
    overreadTime: number;
    talkTime: number;
}

interface IGame {
    title: string;
    code: number;
    setName: string;
    score: Array<{
        user: string;
        score: number;
        qType: QType;
    }>;
    settings: IGameSettings;
    buzzed: boolean;
    buzzList: string[];
    users: string[];
}

const gameSchema = new Schema<IGame>({
    title: { type: String, required: true, default: "Untitled Game", unique: true },
    code: { type: Number, required: true, unique: true },
    setName: { type: String, required: true },
    score: [
        {
            user: { type: String, required: true },
            score: { type: Number, required: true },
            qType: { type: String, values: Object.values(QType), required: true },
        },
    ],
    settings: {
        singleBuzz: { type: Boolean, default: false },
        overreadTime: { type: Number, default: 0 },
        talkTime: { type: Number, default: 3000 },
    },
    buzzed: { type: Boolean, default: false },
    buzzList: { type: [String], required: true, default: [] },
    users: { type: [String], required: true, default: [] },
});

const gameModel = mongoose.model<IGame>("games", gameSchema);

export { type IGame, gameSchema, gameModel };
