import WebController from "@/controllers/web";
import WebDao from "@/dao/web";
import debug from "debug";
import { Router } from "express";
import * as validate from "@/validate/web";
import multer from "multer";

const dStorage = multer.diskStorage({
    destination: "uploads/",
    filename: function (req, file, cb) {
        cb(null, file.originalname);
    },
});

const memStorage = multer.memoryStorage();
const storage = memStorage;
const upload = multer({ storage });

const log = debug("app:api:web");

const router = Router();

export class WebAPIs {
    static init() {
        const dao = WebDao.getInstance();
        const controller = new WebController();

        router.post("/join", validate.joinGame, (req, res) => controller.joinGame(req, res));
        router.post("/create", validate.createGame, (req, res) => controller.createGame(req, res));
        router.post("/upload", upload.single("file"), validate.uploadFile, controller.uploadFile);
        router.delete("/rooms/:code/admin", validate.endGame, (req, res) => controller.endGame(req, res));
        return router;
    }
}
