import WebController from "@/controllers/web";
import WebDao from "@/dao/web";
import debug from "debug";
import { Router } from "express";
import * as validate from "@/validate/web";
import multer from "multer";
import { apiWrapper } from "@/utils/error";
import * as visa from "@/libs/visa";

const dStorage = multer.diskStorage({
    destination: "uploads/",
    filename: function (req, file, cb) {
        cb(null, file.originalname);
    },
});

const memStorage = multer.memoryStorage();
const storage = memStorage;
// TODO: Decide whether or not your app requires Multer for file uploads.
const upload = multer({ storage });

const log = debug("app:web:routes");

const router = Router();

export class WebAPIs {
    static init() {
        // Depending on your use case, you may or may not need to use dao in the api dir directly.
        // I like to keep it, because it allows me to quickly draft quick APIs without extensive work.
        // const dao = WebDao.getInstance();
        const controller = new WebController();

        // FIX: Some times js sucks so we have to do this manually
        router.get("/hi", validate.sayHi, apiWrapper(controller.sayHi.bind(controller)));
        router.post("/login", validate.login, apiWrapper(controller.login.bind(controller)));
        router.post("/register", validate.register, apiWrapper(controller.register.bind(controller)));

        router.get("/home", visa.isAuthenticated);
        return router;
    }
}
