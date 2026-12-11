import { dbInstance } from "@/db";
import UserError from "@/utils/error";

export default class AdminSocketDao {
    private static instance: AdminSocketDao | null = null;
    private db;

    private constructor() {
        this.db = dbInstance();
    }

    public static getInstance() {
        if (!this.instance) {
            this.instance = new AdminSocketDao();
        }
        return this.instance;
    }

    reset(code: number) {
        return this.db.updateOne("games", { code }, { $set: { buzzed: false, buzzList: [] } });
    }

    getGame(code: number) {
        return this.db.findOne("games", { code });
    }
}
