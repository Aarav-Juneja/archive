import { MESSAGES } from "@/constants/messaging/sets";
import { dbInstance } from "@/db";
import type { ReadableStream } from "stream/web";

export default class SetDao {
    private static instance: SetDao | null = null;
    private db;

    private constructor() {
        this.db = dbInstance();
    }

    public static getInstance() {
        if (!this.instance) {
            this.instance = new SetDao();
        }
        return this.instance;
    }

    async getSets() {
        return (await this.db.list("sets")).map((doc) => ({ id: doc.title, description: doc.description }))
    }

    async getSet(set: any) {
        const doc = await this.db.findOne("sets", { title: set });
        if (!doc) {
            return { error: MESSAGES.FAIL.SET_NOT_FOUND };
        }
        return doc.questions;
    }

    async createSet(set: any, questions: any) {
        return await this.db.updateOne("sets", { title: set }, { questions });
    }
}