// import { MESSAGES } from "@/constants/messaging/sets";
import { MESSAGES } from "@/constants/messaging/web";
import { dbInstance } from "@/db";
import UserError from "@/utils/error";

export default class WebDao {
    private static instance: WebDao | null = null;
    private db;

    private constructor() {
        this.db = dbInstance();
    }

    public static getInstance() {
        if (!this.instance) {
            this.instance = new WebDao();
        }
        return this.instance;
    }

    findGameByCode(code: string) {
        return this.db.findOne("games", { code });
    }

    findSet(name: string) {
        return this.db.findOne("sets", { title: name });
    }

    async createGame(game: any) {
        const defaults = {
            code: Math.floor(Math.random() * 10 ** 6),
            players: [],
            state: "waiting",
            ...game,
        };
        const set = await this.findSet(defaults.set);
        if (!set) {
            throw new UserError(MESSAGES.FAIL.SET_NOT_FOUND);
        }
        if (await this.findGameByCode(defaults.code)) {
            defaults.code = Math.floor((Math.random() * 10) ^ 6);
        }
        return this.db.create("games", {
            ...defaults,
            setId: set._id,
        });
    }

    endGame(code: number) {
        return this.db.deleteOne("games", { code });
    }

    upload(data: any) {
        return this.db.create("sets", data);
    }
}
