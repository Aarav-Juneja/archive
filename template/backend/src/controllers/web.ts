import WebDao from "@/dao/web";
import parse from "@/libs/pdf";
import debug from "debug";
import type express from "express";

const log = debug("app:api:web:controller");

export default class WebController {
    private db;

    constructor() {
        this.db = WebDao.getInstance();
    }

    async joinGame(req: express.Request, res: express.Response) {
        const { room: code, name } = req.body;
        const game = await this.db.findGameByCode(code);
        log(game);
        if (!game) {
            return res.status(404).send("Game not found");
        }
        res.redirect("/rooms/" + code + "?name=" + name);
    }

    async createGame(req: express.Request, res: express.Response) {
        const game = await this.db.createGame(req.body);
        res.redirect("/rooms/" + game.code + "/admin");
    }

    async uploadFile(req: express.Request, res: express.Response) {
        const { file, body } = req;
        const { title, description } = body;
        if (!file) {
            return res.status(400).send("No file uploaded");
        }
        const data = await parse(file.buffer.buffer);
        this.db.upload({ questions: data, title, description });
        res.send("File uploaded");
    }

    async endGame(req: express.Request, res: express.Response) {
        const { code } = req.params;
        await this.db.endGame(parseInt(code));
        res.send("Game ended");
    }
}
