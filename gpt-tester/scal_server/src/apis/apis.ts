import APIDao from "@/dao/apis";
import debug from "debug";
import { Router } from "express";

const log = debug("app:api:routes");

const router = Router();

export class APIs {
    static init() {
        const dao = APIDao.getInstance();
        router.get("/gpts", async (req, res) => {
            res.send(await dao.listGPTs());
        });
        router.post("/logout", (req, res) => {
            req.logout();
            res.status(200).send("Success");
        });
        return router;
    }
}
