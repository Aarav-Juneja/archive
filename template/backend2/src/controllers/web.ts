import WebDao from "@/dao/web";
import debug from "debug";
import type express from "express";

const log = debug("app:api:web:controller");

export default class WebController {
    private db;

    constructor() {
        this.db = WebDao.getInstance();
    }

    async sayHi(req: express.Request, res: express.Response) {
        const { uncertain }: any = req.query;

        res.send(
            "Hello World. You are very " +
                (uncertain ? "certain" : "uncertain") +
                ";" +
                (await this.db.sayHi(uncertain))
        );
    }
}
