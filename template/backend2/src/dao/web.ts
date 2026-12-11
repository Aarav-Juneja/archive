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

    async sayHi(uncertain: boolean) {
        return "DB Value is " + this.db.get();
    }
}
