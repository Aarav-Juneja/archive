import WebDao from "@/dao/web";
import debug from "debug";
import type express from "express";

const log = debug("app:web:controller");

export default class WebController {
    private db;

    constructor() {
        this.db = WebDao.getInstance();
    }

    async sayHi(req: express.Request, res: express.Response) {
        const { uncertain }: any = req.query;

        res.send("Hello World. You are very " + (uncertain ? "certain" : "uncertain") + ";");
    }

    async login(req: express.Request, res: express.Response) {
        const { email, password }: any = req.body;
        const user = await this.db.login(email, password);
        req.login(user);
        res.status(200).send("Success");
    }

    async register(req: express.Request, res: express.Response) {
        const { email, password, name }: any = req.body;
        const user = await this.db.register(email, password, name);
        req.login(user);
        res.status(200).send("Success");
    }
}
