import type express from "express";
import { DAO } from "./dao";

export default class Controller {
    private dao;
    constructor() {
        // Initialize the controller
        this.dao = new DAO();
    }

    async get(req: express.Request, res: express.Response) {
        res.send(await this.dao.getDocData(Number(req.query.id)));
    }

    async create(req: express.Request, res: express.Response) {
        await this.dao.create(req.body, req.session.user.id);
        res.status(200).send("Success");
    }

    async createFile(req: express.Request, res: express.Response) {
        const file = req.file;
        if (!file) {
            res.status(400).send("No file uploaded");
            return;
        }
        res.send(await this.dao.createFile(file, req.session.user.id));
    }
}
