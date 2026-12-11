import type express from "express";
import { DAO } from "./dao";

export default class Controller {
    private dao;
    constructor() {
        // Initialize the controller
        this.dao = new DAO();
    }

    async create(req: express.Request, res: express.Response) {
        // Create a new corpus
        const { name, description } = req.body;
        const corpus = await this.dao.create(name, description);
        res.json(corpus);
    }

    async addTest(req: express.Request, res: express.Response) {
        // Add a test to a corpus
        const { corpusId, testId } = req.body;
        const result = await this.dao.addTest(corpusId, testId);
        res.json(result);
    }

    async view(req: express.Request, res: express.Response) {
        // View a corpus
        const id = req.query.id as unknown as number;
        const corpus = await this.dao.view(id);
        res.json(corpus);
    }
}
