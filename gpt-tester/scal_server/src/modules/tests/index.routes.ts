import { isAuthenticated } from "./../../libs/visa";
import { Router } from "express";
import Controller from "./controller";
import * as validate from "./validate";
import multer from "multer";
import debug from "debug";

const upload = multer({ storage: multer.memoryStorage() });

const log = debug("app:tests:routes");

export default class Routes {
    public path = "/api/tests";

    public router = Router();

    constructor() {
        this.initializeRoutes();
    }

    private initializeRoutes() {
        const controller = new Controller();
        this.router.get(`/get`, validate.get, controller.get.bind(controller));
        this.router.post(
            "/create",
            isAuthenticated,
            (req, res, next) => {
                log(req.body);
                next();
            },
            validate.create,
            controller.create.bind(controller)
        );
        this.router.post(
            "/create/file",
            isAuthenticated,
            upload.single("file"),
            // validate.createFile,
            controller.createFile.bind(controller)
        );
    }
}
