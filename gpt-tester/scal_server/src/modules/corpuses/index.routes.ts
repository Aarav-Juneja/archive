import { Router } from "express";
import Controller from "./controller";
import { isAuthenticated } from "@/libs/visa";
import * as validate from "./validate";

export default class Routes {
    public path = "/api/corpus";

    public router = Router();

    constructor() {
        this.initializeRoutes();
    }

    private initializeRoutes() {
        const controller = new Controller();
        this.router.post("/create", isAuthenticated, validate.create, controller.create.bind(controller));
        this.router.post("/addTest", isAuthenticated, validate.addTest, controller.addTest.bind(controller));
        this.router.get("/view", validate.view, controller.view.bind(controller));
    }
}
