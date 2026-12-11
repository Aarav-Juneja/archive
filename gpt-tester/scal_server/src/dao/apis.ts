import { MESSAGES } from "@/constants/messaging/apis";
import { dbInstance } from "@/db";
import UserError from "@/utils/error";

export default class APIDao {
    private static instance: APIDao | null = null;
    private db;

    private constructor() {
        this.db = dbInstance();
    }

    public static getInstance() {
        if (!this.instance) {
            this.instance = new APIDao();
        }
        return this.instance;
    }

    async listGPTs() {
        return await this.db.aIModel.findMany();
    }
}
