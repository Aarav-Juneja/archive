import type express from "express";
import { DAO } from "./dao";

export default class Controller {
    private dao;
    constructor() {
        // Initialize the controller
        this.dao = new DAO();
    }

    async sayHi(req: express.Request, res: express.Response) {
        res.send("Sample " + this.dao.getHiValue());
    }
}
