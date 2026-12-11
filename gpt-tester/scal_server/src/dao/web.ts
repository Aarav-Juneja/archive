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

    async login(email: string, password: string) {
        const user = await this.db.user.findUnique({
            where: {
                email,
            },
        });

        if (!user) {
            throw new UserError(MESSAGES.FAIL.PASSWORD_INCORRECT);
        }

        if (!(user.passHash && (await Bun.password.verify(password, user.passHash)))) {
            throw new UserError(MESSAGES.FAIL.PASSWORD_INCORRECT);
        }

        return user;
    }

    async register(email: string, password: string, name?: string) {
        const user = await this.db.user.findUnique({
            where: {
                email,
            },
        });

        if (user) {
            throw new UserError(MESSAGES.FAIL.USER_EXISTS);
        }

        const passHash = await Bun.password.hash(password);
        return this.db.user.create({
            data: {
                email,
                passHash,
                name,
            },
        });
    }
}
