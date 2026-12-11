import { dbInstance } from "@/db";
import UserError from "@/utils/error";

export default class ClientSocketDao {
    private static instance: ClientSocketDao | null = null;
    private db;

    private constructor() {
        this.db = dbInstance();
    }

    public static getInstance() {
        if (!this.instance) {
            this.instance = new ClientSocketDao();
        }
        return this.instance;
    }

    async buzz(code: number, username: string) {
        const doc = await this.db.findOne("games", { code });
        const res = {
            buzzed: doc.buzzed,
            settings: doc.settings,
        };
        doc.buzzed = true;

        if (doc.buzzList.includes(username)) {
            throw new UserError("You have already buzzed");
        } else if (res.buzzed && doc.settings.singleBuzz) {
            throw new UserError("Buzzer is locked");
        } else {
            doc.buzzList.push(username);
        }
        doc.save();
        return res;
    }

    getGame(code: number) {
        return this.db.findOne("games", { code });
    }
}
